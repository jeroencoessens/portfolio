/** Mouse, touch and keyboard. Dragging anywhere is a joystick, a tap acts on a tile. */
import { h } from '../kit/dom.js';
import { pressKey } from './keys.js';
import { tap } from './tap.js';
import { turn } from '../../sim/planet/vector.js';

const STICK = 56; // pixels to full tilt
const TAP = 9; // pixels a finger may move during a tap
const SHORT = 500; // milliseconds a tap may take
const TURN = 1.8; // radians per second, with the keys
const TWIST = 0.2; // radians that two fingers may turn while they zoom
const MOVES = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const HELD = new Set([...Object.keys(MOVES), 'ShiftLeft', 'ShiftRight', 'KeyZ', 'KeyX']);
const TYPING = 'textarea, select, input:not([type="checkbox"], [type="range"])';

export class Input {
  constructor(app, canvas) {
    this.app = app;
    this.keys = new Set();
    this.pointers = new Map();
    this.vector = null; // { x, y, boost, slow } while the joystick is used
    this.twisting = false; // two fingers turn the camera
    this.knob = h('i');
    this.stick = h('div.stick', { hidden: true }, this.knob);
    app.root.append(this.stick);
    /** Lies over the planet and catches drags, taps and the wheel, also on the names and faces of the globe. */
    this.pad = h('div.pad', {}, app.pins.el);
    canvas.after(this.pad);
    this.#listenToPad();
    this.#listenToKeys();
  }

  /**
   * Keep the pad out from under a menu. With a wheel or touch listener underneath, a browser asks the game
   * before every step of scrolling, and all the game does in between shows up as a stutter.
   */
  keepClear({ right = 0, bottom = 0 }) {
    this.pad.style.right = `${right}px`;
    this.pad.style.bottom = `${bottom}px`;
  }

  /** Does the player hold the camera? */
  get turning() {
    return this.twisting || this.keys.has('KeyX') || this.keys.has('KeyZ') ||
      [...this.pointers.values()].some((p) => p.turn);
  }

  /** What the player wants right now. */
  read() {
    const { turning } = this;
    if (this.vector) return { ...this.vector, turning };
    let x = 0, y = 0;
    for (const key of this.keys) {
      x += MOVES[key]?.[0] ?? 0;
      y += MOVES[key]?.[1] ?? 0;
    }
    const size = Math.hypot(x, y) || 1;
    const boost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    return { x: x / size, y: y / size, boost, slow: false, turning };
  }

  update(dt) {
    const way = Number(this.keys.has('KeyX')) - Number(this.keys.has('KeyZ'));
    if (way) this.app.walker.turn(way * dt * TURN);
  }

  // ── Keyboard ──────────────────────────────────────────────────────────

  #listenToKeys() {
    window.addEventListener('keydown', (e) => this.#keyDown(e));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointers.clear();
      this.#release();
    });
  }

  #keyDown(e) {
    const { target, code } = e;
    if (target.matches?.(TYPING)) {
      if (code === 'Escape') target.blur();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (HELD.has(code) && !this.app.film.open) {
      const arrow = code.startsWith('Arrow');
      if (arrow && target.closest?.('.sheet, .start')) return; // arrows scroll a menu
      this.keys.add(code);
      if (arrow) e.preventDefault();
      return;
    }
    if (e.repeat) return;
    // Space and Enter belong to a focused button first.
    if ((code === 'Space' || code === 'Enter') && target.closest?.('button, a, summary, input')) return;
    // the question mark is in another place on every keyboard
    if (pressKey(this.app, e.key === '?' ? 'Help' : code)) e.preventDefault();
  }

  // ── Mouse and touch ───────────────────────────────────────────────────

  #listenToPad() {
    const { pad } = this;
    pad.addEventListener('pointerdown', (e) => this.#down(e));
    pad.addEventListener('pointermove', (e) => this.#move(e));
    pad.addEventListener('pointerup', (e) => this.#up(e));
    pad.addEventListener('pointercancel', (e) => this.#up(e));
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
    pad.addEventListener('wheel', (e) => {
      e.preventDefault();
      const lines = e.deltaMode ? 20 : 1;
      const way = Math.max(-60, Math.min(60, e.deltaY * lines)) * (e.ctrlKey ? 0.012 : 0.0028);
      this.app.globe.zoom(Math.exp(way), e.clientX, e.clientY);
    }, { passive: false });
  }

  #down(e) {
    const { panels } = this.app;
    document.activeElement?.blur?.();
    if (panels.content?.brief) panels.close({ keepFocus: true }); // playing on closes a pop-up
    try {
      this.pad.setPointerCapture(e.pointerId);
    } catch { /* the events of a test have nothing to capture */ }
    this.pointers.set(e.pointerId, {
      x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, at: e.timeStamp,
      on: e.target.closest('button'),
      turn: e.button === 2,
      moved: false,
    });
    if (this.pointers.size !== 2) return;
    this.pair = this.#pair();
    this.twist = 0;
    this.#release();
  }

  #up(e) {
    const p = this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (!p) return;
    this.#release();
    const still = !p.moved && !p.pinched && !p.turn && e.timeStamp - p.at < SHORT;
    if (e.type !== 'pointerup' || !still) return;
    if (p.on?.isConnected) p.on.click();
    this.#once();
    if (!p.on) tap(this.app, p.x, p.y);
  }

  /**
   * A tap on the planet can open a menu right under your finger. The browser then gives the click
   * of that same tap to the menu, and it would press a button there.
   */
  #once() {
    const stop = (e) => {
      if (e.target === this.pad) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', stop, true), 350);
  }

  /** Two fingers: their middle, how far they are apart, and at what angle. */
  #pair() {
    const [a, b] = [...this.pointers.values()], dx = b.x - a.x, dy = b.y - a.y;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
  }

  #release() {
    this.vector = null;
    this.twisting = false;
    this.stick.hidden = true;
  }

  #move(e) {
    const { globe, playing, view, walker } = this.app;
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (this.pointers.size >= 2) return this.#pinch();
    const x = p.x - p.x0, y = p.y - p.y0, far = Math.hypot(x, y);
    if (!p.moved && far < TAP) return;
    p.moved = true;
    if (p.pinched) return;
    if (globe.open) view.rig.drag(dx, dy);
    else if (p.turn) walker.turn(dx * 0.006);
    else if (playing) this.#steer(p, x, y, far);
  }

  /** Zoom, and turn the camera with the fingers. */
  #pinch() {
    for (const p of this.pointers.values()) p.pinched = true;
    const { globe, playing, walker } = this.app, before = this.pair, now = this.pair = this.#pair();
    if (before.apart > 0 && now.apart > 0) globe.zoom(before.apart / now.apart, now.x, now.y);
    const angle = turn(before.angle, now.angle);
    this.twist += angle;
    this.twisting ||= Math.abs(this.twist) > TWIST;
    if (this.twisting && playing && !globe.open) walker.turn(-angle);
  }

  #steer({ x0, y0 }, x, y, far) {
    const { stick, knob } = this;
    const tilt = far / STICK;
    this.vector = { x: x / far, y: -y / far, boost: tilt > 1.75, slow: tilt < 0.55 };
    stick.hidden = false;
    stick.classList.toggle('fast', this.vector.boost);
    stick.style.left = `${x0}px`;
    stick.style.top = `${y0}px`;
    const k = Math.min(1, tilt) * STICK / far;
    knob.style.transform = `translate(${x * k}px, ${y * k}px)`;
  }
}

/** Mouse, touch and keyboard. Dragging anywhere is a joystick, a tap acts on a tile. */
import { h } from './dom.js';

const STICK = 56; // pixels to full tilt
const TAP = 9; // pixels a finger may move during a tap
const MOVES = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

export class Input {
  constructor(app, canvas) {
    this.app = app;
    this.keys = new Set();
    this.pointers = new Map();
    this.vector = null; // { x, y, boost, slow } while the joystick is used
    this.knob = h('i');
    this.stick = h('div.stick', { hidden: true }, this.knob);
    app.root.append(this.stick);
    /** Lies over the planet and catches drags, taps and the wheel. The names and faces on the globe are in it, so you can also drag and zoom there. */
    const pad = this.pad = h('div.pad', {}, app.pins.el);
    canvas.after(pad);

    pad.addEventListener('pointerdown', (e) => {
      if (document.activeElement !== document.body) document.activeElement?.blur?.();
      if (app.panels.content?.brief) app.panels.close({ keepFocus: true }); // playing on closes a pop-up
      try {
        pad.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic events have no pointer to capture */
      }
      this.pointers.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, at: e.timeStamp, on: e.target.closest('button'), turn: e.button === 2, moved: false });
      if (this.pointers.size === 2) {
        this.pinch = this.#spread();
        this.#release();
      }
    });
    pad.addEventListener('pointermove', (e) => this.#move(e));
    const end = (e) => {
      const p = this.pointers.get(e.pointerId);
      this.pointers.delete(e.pointerId);
      if (!p) return;
      if (e.type === 'pointerup' && !p.moved && !p.pinched && !p.turn && e.timeStamp - p.at < 500) {
        if (p.on?.isConnected) p.on.click();
        this.#once();
        if (!p.on) app.tap(p.x, p.y);
      }
      this.#release();
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
    pad.addEventListener('wheel', (e) => {
      e.preventDefault();
      app.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * (e.ctrlKey ? 0.012 : 0.0028)), e.clientX, e.clientY);
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'checkbox' && e.target.type !== 'range') {
        if (e.code === 'Escape') e.target.blur();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code in MOVES || e.code.startsWith('Shift')) {
        if (e.code.startsWith('Arrow') && e.target.closest?.('.sheet, .start')) return; // arrows scroll the panel
        this.keys.add(e.code);
        if (e.code.startsWith('Arrow')) e.preventDefault();
        return;
      }
      if (e.code === 'KeyZ' || e.code === 'KeyX') this.keys.add(e.code);
      if (e.repeat) return;
      // Space and Enter belong to a focused button first.
      if ((e.code === 'Space' || e.code === 'Enter') && e.target.closest?.('button, a, summary, input')) return;
      if (app.key(e.key === '?' ? 'Help' : e.code)) e.preventDefault(); // this sign is in another place on every keyboard
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointers.clear();
      this.#release();
    });
  }

  /**
   * Keep the pad out from under a menu. A browser scrolls a menu by itself, but
   * with a wheel or touch listener underneath it asks the game first, at every
   * step. Then all the game does in between shows up as a stutter.
   */
  keepClear({ right = 0, bottom = 0 }) {
    this.pad.style.right = `${right}px`;
    this.pad.style.bottom = `${bottom}px`;
  }

  #spread() {
    const [a, b] = [...this.pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  /**
   * A tap on the planet can open a menu right under your finger. The browser then
   * gives the click of that same tap to the menu, and it would press a button there.
   * A name on the globe got its click already.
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

  #release() {
    this.vector = null;
    this.stick.hidden = true;
  }

  #move(e) {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (this.pointers.size >= 2) {
      for (const q of this.pointers.values()) q.pinched = true;
      const now = this.#spread();
      const [a, b] = [...this.pointers.values()];
      if (this.pinch > 0 && now > 0) this.app.zoom(this.pinch / now, (a.x + b.x) / 2, (a.y + b.y) / 2);
      this.pinch = now;
      return;
    }
    const x = p.x - p.x0, y = p.y - p.y0, far = Math.hypot(x, y);
    if (!p.moved && far < TAP) return;
    p.moved = true;
    if (p.pinched) return;
    if (this.app.view.rig.globe) this.app.view.rig.drag(dx, dy);
    else if (p.turn) this.app.walker?.turn(dx * 0.006);
    else if (this.app.playing) {
      const tilt = far / STICK;
      this.vector = { x: x / far, y: -y / far, boost: tilt > 1.75, slow: tilt < 0.55 };
      this.stick.hidden = false;
      this.stick.classList.toggle('fast', this.vector.boost);
      this.stick.style.left = `${p.x0}px`;
      this.stick.style.top = `${p.y0}px`;
      const k = Math.min(1, tilt) * STICK / far;
      this.knob.style.transform = `translate(${x * k}px, ${y * k}px)`;
    }
  }

  /** What the player wants right now. */
  read() {
    if (this.vector) return this.vector;
    let x = 0, y = 0;
    for (const k of this.keys) {
      x += MOVES[k]?.[0] ?? 0;
      y += MOVES[k]?.[1] ?? 0;
    }
    const size = Math.hypot(x, y) || 1;
    return { x: x / size, y: y / size, boost: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'), slow: false };
  }

  update(dt) {
    const turn = (this.keys.has('KeyX') ? 1 : 0) - (this.keys.has('KeyZ') ? 1 : 0);
    if (turn) this.app.walker?.turn(turn * dt * 1.8);
  }
}

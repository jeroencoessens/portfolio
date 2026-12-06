// The place card: tap a stop (or a captive place) on the map and it opens full screen, like a
// Pokéstop. Claiming is physical:
//   • stops: spin the disc. Drag it round, or swipe across it: it follows your finger like a
//     turntable and keeps spinning after a flick. One full turn claims the stop.
//   • captive places: press and hold the disc to open the gate (Liberate / Bear witness).
// Out of reach or cooling down, the disc only wobbles and the card says why.
// The bottom "quick" button on the HUD still claims stops in reach without opening this.

import { svgIcon } from '../data/icons.js';
import { buzz } from './rewards.js';
import { esc } from './format.js';

const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const SPIN_TO_CLAIM = TAU * 0.9; // about one full turn
const SPIN_FRICTION = 2.6; // per second, after you let go
const HOLD_MS = 1100;

export class PlaceCard {
  constructor() {
    this.el = $('place');
    this.el.innerHTML = `
      <div class="place-top">
        <span class="place-kind" id="place-kind"></span>
        <button class="btn-round btn-small-round" id="place-close" type="button" aria-label="Close">${svgIcon('ui:x', { size: 20 })}</button>
      </div>
      <h2 class="place-name" id="place-name"></h2>
      <div class="place-disc-wrap">
        <svg class="place-hold" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" id="place-hold-ring"/></svg>
        <div class="place-disc" id="place-disc" role="button" tabindex="0"><span class="place-disc-art" id="place-art"></span></div>
        <div class="place-loot" id="place-loot" aria-hidden="true"></div>
      </div>
      <p class="place-status" id="place-status" aria-live="polite"></p>
      <div class="place-extra" id="place-extra"></div>`;
    this.disc = $('place-disc');
    $('place-close').addEventListener('click', () => this.#finish('closed'));
    this.el.addEventListener('keydown', (e) => {
      e.stopPropagation(); // don't walk the demo player
      if (e.key === 'Escape') this.#finish('closed');
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === this.disc) {
        e.preventDefault();
        this.#claim(); // keyboard: no spinning needed
      }
    });
    this.#installGestures();
  }

  get isOpen() {
    return !this.el.hidden;
  }

  /**
   * @param {{name:string, kind:object, mode:'spin'|'hold'|'idle', status:string, icon:string, tint?:string,
   *          visited?:number, spent?:boolean, extra?:string, onClaim:() => ({items:object, xp:number}|null),
   *          itemIcon:(id:string) => {icon:string, color:string}, onExtra?:(action:string) => void}} o
   *   mode: spin = a stop you can visit; hold = a place to liberate; idle = nothing to do right now.
   *   extra: HTML under the status (area dots, a rescue badge, a "walk there" button).
   * @returns {Promise<'claimed'|'closed'>}
   */
  open(o) {
    this.o = o;
    this.mode = o.mode;
    this.angle = 0;
    this.vel = 0;
    this.total = 0;
    this.claimed = false;
    const K = o.kind;
    this.el.style.setProperty('--c', o.tint || K.color);
    this.el.classList.toggle('visited', (o.visited || 0) > 0.02);
    this.el.classList.toggle('spent', !!o.spent);
    this.el.classList.toggle('idle', o.mode === 'idle');
    $('place-kind').innerHTML = `${svgIcon(o.icon, { size: 16 })}<span>${esc(K.label)}</span>`;
    $('place-name').textContent = o.name;
    $('place-art').innerHTML = svgIcon(o.icon, { size: 92, color: '#fff', stroke: 1.6 });
    $('place-status').textContent = o.status;
    $('place-extra').innerHTML = o.extra || '';
    $('place-extra').querySelectorAll('[data-extra]').forEach((b) => b.addEventListener('click', () => o.onExtra?.(b.dataset.extra)));
    $('place-loot').innerHTML = '';
    this.#setHold(0);
    this.#draw();
    this.el.hidden = false;
    this.disc.focus({ preventScroll: true });
    return new Promise((resolve) => (this.resolve = resolve));
  }

  close() {
    if (this.isOpen) this.#finish('closed');
  }

  #finish(result) {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.holdTimer);
    this.el.hidden = true;
    this.resolve?.(result);
    this.resolve = null;
  }

  // --- gestures ------------------------------------------------------------------------------

  #installGestures() {
    const d = this.disc;
    const centre = () => {
      const r = d.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    const angleOf = (e) => {
      const c = centre();
      return Math.atan2(e.clientY - c.y, e.clientX - c.x);
    };
    d.addEventListener('pointerdown', (e) => {
      if (this.claimed) return;
      try {
        d.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic events */
      }
      this.dragging = true;
      this.last = { a: angleOf(e), t: performance.now() };
      cancelAnimationFrame(this.raf);
      if (this.mode === 'hold') this.#holdStart();
      if (this.mode === 'idle') this.#wobble();
    });
    d.addEventListener('pointermove', (e) => {
      if (!this.dragging || this.mode !== 'spin' || this.claimed) return;
      const a = angleOf(e);
      const now = performance.now();
      const da = wrapPi(a - this.last.a);
      const dt = Math.max(0.001, (now - this.last.t) / 1000);
      this.angle += da;
      this.total += Math.abs(da);
      this.vel = this.vel * 0.4 + (da / dt) * 0.6; // smoothed, for the flick
      this.last = { a, t: now };
      this.#draw();
      if (this.total >= SPIN_TO_CLAIM) this.#claim();
    });
    const up = () => {
      if (!this.dragging) return;
      this.dragging = false;
      if (this.mode === 'hold') this.#holdCancel();
      if (this.mode === 'spin' && !this.claimed) this.#coast();
    };
    d.addEventListener('pointerup', up);
    d.addEventListener('pointercancel', up);
  }

  /** After a flick the disc keeps turning and slows down; that counts toward the turn too. */
  #coast() {
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const d = this.vel * dt;
      this.angle += d;
      this.total += Math.abs(d);
      this.vel *= Math.exp(-SPIN_FRICTION * dt);
      this.#draw();
      if (this.total >= SPIN_TO_CLAIM) return this.#claim();
      if (Math.abs(this.vel) > 0.3) this.raf = requestAnimationFrame(step);
      else if (this.total > 0.4) {
        $('place-status').textContent = 'Almost! Give it a stronger spin.';
        this.total = 0;
      }
    };
    this.raf = requestAnimationFrame(step);
  }

  #holdStart() {
    const t0 = performance.now();
    const step = (now) => {
      const f = Math.min(1, (now - t0) / HOLD_MS);
      this.#setHold(f);
      this.disc.style.transform = `scale(${1 - 0.04 * f}) rotate(${Math.sin(now / 40) * 2 * f}deg)`;
      if (f >= 1) return this.#claim();
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  #holdCancel() {
    if (this.claimed) return;
    cancelAnimationFrame(this.raf);
    this.#setHold(0);
    this.disc.style.transform = '';
  }

  #setHold(f) {
    const len = 2 * Math.PI * 47;
    const ring = $('place-hold-ring');
    ring.style.strokeDasharray = String(len);
    ring.style.strokeDashoffset = String(len * (1 - f));
  }

  #wobble() {
    this.disc.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], { duration: 380 });
    buzz(15);
  }

  #draw() {
    this.disc.style.transform = `rotate(${this.angle}rad)`;
  }

  // --- claiming ------------------------------------------------------------------------------

  async #claim() {
    if (this.claimed || this.mode === 'idle') return;
    this.claimed = true;
    this.dragging = false;
    cancelAnimationFrame(this.raf);
    const res = this.o.onClaim();
    if (!res) return this.#finish('closed');
    buzz(this.mode === 'hold' ? [40, 40, 80] : [20, 30, 40]);
    // The disc keeps spinning down while the loot pops out of it.
    if (this.mode === 'spin' && !reduceMotion()) {
      this.vel = Math.max(Math.abs(this.vel), 9) * Math.sign(this.vel || 1);
      let last = performance.now();
      const spinDown = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        this.angle += this.vel * dt;
        this.vel *= Math.exp(-2 * dt);
        this.#draw();
        if (Math.abs(this.vel) > 0.2) this.raf = requestAnimationFrame(spinDown);
      };
      this.raf = requestAnimationFrame(spinDown);
    } else this.disc.style.transform = '';
    this.el.classList.add(this.mode === 'hold' ? 'spent' : 'visited');
    $('place-status').textContent = this.mode === 'hold' ? this.o.claimedText || 'Done.' : 'Visited!';
    this.#loot(res);
    await wait(reduceMotion() ? 500 : 1400);
    this.#finish('claimed');
  }

  /** Item icons burst out of the disc (the real bubbles fly to the bag once the card closes). */
  #loot({ items, xp }) {
    const list = [...(xp ? [{ icon: 'ui:star', color: '#3ccf6b', n: xp }] : []), ...Object.entries(items).map(([id, n]) => ({ ...this.o.itemIcon(id), n }))];
    const box = $('place-loot');
    box.innerHTML = list
      .map((it, i) => {
        const a = -Math.PI / 2 + (i - (list.length - 1) / 2) * 0.55;
        return `<span style="--x:${Math.cos(a) * 140}px;--y:${Math.sin(a) * 140}px;--d:${i * 70}ms;--c:${it.color}">${svgIcon(it.icon, { size: 24, color: it.color })}<b>+${it.n}</b></span>`;
      })
      .join('');
  }
}

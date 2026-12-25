// The place card: tap a place on the map and it opens full screen, like a Pokéstop, in the crayon of that kind of place. Its name, its disc,
// and one line that says what to do; what kind of place it is, is folded up. Claiming is physical:
//   • stops: swipe across the disc (any direction, a short flick is enough) and it spins and
//     pays out, like a Pokéstop. No challenge here (owner, Dec 2026): a swipe always claims.
//   • places to rescue at: press and hold the disc to open the gate.
// Then the card closes by itself, and what you got flies from where the disc was (app/stops.js).
// Out of reach or cooling down, the disc only wobbles and the card says why.
// The sign at the bottom of the map still claims places in reach without opening this.

import { svgIcon } from '../data/icons.js';
import { WORDS } from '../data/words.js';
import { buzz } from './device.js';
import { esc } from './format.js';
import { reduceMotion } from './motion.js';
import { closeButton, dots, foldOf } from './pieces.js';
import { wrapPi } from '../core/geo.js';

const $ = (id) => document.getElementById(id);

const W = WORDS.place;
const SWIPE_PX = 24; // a finger moving this far over the disc is a swipe: the stop spins and pays out
const HOLD_MS = 1100;
const DONE_MS = 800; // you see it spin, or the gate open, before the card closes
const RING_LEN = 2 * Math.PI * 47; // the hold ring's circumference (its r, in the SVG)
const DO = { spin: W.doSpin, hold: W.doHold, idle: W.doNothing }; // the disc, for who can't see it

export class PlaceCard {
  constructor() {
    this.el = $('place');
    this.el.innerHTML = `
      <div class="place-head"><p class="bold" id="place-kind"></p><h2 class="big" id="place-name"></h2></div>
      <div class="place-disc-wrap">
        <svg class="place-hold" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" id="place-hold-ring"/></svg>
        <div class="place-disc" id="place-disc" role="button" aria-describedby="place-status" tabindex="0"><span id="place-art"></span></div>
      </div>
      <p class="place-status" id="place-status" aria-live="polite"></p>
      <div class="place-more" id="place-more"></div>
      ${closeButton('place-close')}`;
    this.disc = $('place-disc');
    $('place-hold-ring').style.strokeDasharray = String(RING_LEN);
    $('place-close').addEventListener('click', () => this.close());
    this.el.addEventListener('keydown', (e) => {
      e.stopPropagation(); // don't walk the demo player
      if (e.key === 'Escape') this.close();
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
   * @param {{name:string, kind:string, icon:string, doneIcon?:string, hue:string, mode:'spin'|'hold'|'idle', status:string, about:string[],
   *          facts:{icon:string, text:string}[], dots:boolean[], claimedText:string, visited:number,
   *          onClaim:() => object|null, onWalk:(() => void)|null}} o
   *   kind: above its name; doneIcon: the picture once an animal is free; hue: its crayon (data/theme.js); mode: spin = a stop you can visit, hold = an animal to free,
   *   idle = nothing to do right now; status: what to do. Folded up: about (what this place is), facts, and dots (how much of the
   *   area you photographed). onClaim: gives what you got, or null; onWalk: there's a "Walk there" button.
   * @returns {Promise<{x:number, y:number}>} when it closes: the middle of the disc on screen (whatever was claimed went through onClaim)
   */
  open(o) {
    this.o = o;
    this.mode = o.mode;
    this.angle = 0;
    this.vel = 0;
    this.claimed = false;
    this.dragging = false;
    this.el.className = `overlay place-card hue-${o.hue}${o.visited > 0.02 ? ' visited' : ''}${o.mode === 'idle' ? ' idle' : ''}`;
    $('place-kind').textContent = o.kind;
    $('place-name').textContent = o.name;
    this.#picture(o.icon);
    $('place-status').textContent = o.status;
    this.disc.setAttribute('aria-label', DO[o.mode]);
    const more = [...o.about.map((text) => `<p>${esc(text)}</p>`), ...o.facts.map(({ icon, text }) => `<p class="fact">${svgIcon(icon)}${esc(text)}</p>`), dots(o.dots)].join('');
    $('place-more').innerHTML = `${o.onWalk ? `<button class="toy btn wide" type="button" data-walk>${W.walk}</button>` : ''}${more ? foldOf('', W.about, more) : ''}`;
    $('place-more').querySelector('[data-walk]')?.addEventListener('click', () => o.onWalk());
    $('place-more').querySelector('details')?.addEventListener('toggle', () => this.el.scrollTo({ top: this.el.scrollHeight, behavior: 'smooth' })); // clear of the X
    this.#setHold(0);
    this.#draw();
    this.el.hidden = false;
    this.el.scrollTop = 0;
    this.disc.focus({ preventScroll: true });
    return new Promise((resolve) => (this.resolve = resolve));
  }

  close() {
    if (!this.isOpen) return;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.closing);
    const { left, top, width, height } = this.disc.getBoundingClientRect();
    this.el.hidden = true;
    this.resolve({ x: left + width / 2, y: top + height / 2 });
  }

  // --- gestures ------------------------------------------------------------------------------

  #installGestures() {
    const d = this.disc;
    const angleOf = (e) => {
      const r = d.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    };
    d.addEventListener('pointerdown', (e) => {
      if (this.claimed || e.button > 0) return;
      try {
        d.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic events */
      }
      this.dragging = true;
      this.swipe = { x: e.clientX, y: e.clientY, a: angleOf(e), moved: 0, turn: 0 };
      cancelAnimationFrame(this.raf);
      if (this.mode === 'hold') this.#holdStart();
      if (this.mode === 'idle') this.#wobble();
    });
    d.addEventListener('pointermove', (e) => {
      if (!this.dragging || this.mode !== 'spin' || this.claimed) return;
      // The disc follows the finger round its centre; a short swipe is enough to claim.
      const sw = this.swipe;
      const a = angleOf(e);
      const da = wrapPi(a - sw.a);
      sw.moved += Math.hypot(e.clientX - sw.x, e.clientY - sw.y);
      sw.turn += da;
      sw.x = e.clientX;
      sw.y = e.clientY;
      sw.a = a;
      this.angle += da;
      this.#draw();
      if (sw.moved >= SWIPE_PX) {
        this.vel = Math.sign(sw.turn || 1) * 14; // spin the way the finger went
        this.#claim();
      }
    });
    const up = () => {
      if (!this.dragging) return;
      this.dragging = false;
      if (this.mode === 'hold') this.#holdCancel();
    };
    d.addEventListener('pointerup', up);
    d.addEventListener('pointercancel', up);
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
    $('place-hold-ring').style.strokeDashoffset = String(RING_LEN * (1 - f));
  }

  #wobble() {
    this.disc.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], { duration: 380 });
    buzz(15);
  }

  #draw() {
    this.disc.style.transform = `rotate(${this.angle}rad)`;
  }

  #picture(icon) {
    $('place-art').innerHTML = svgIcon(icon, { size: 120, stroke: 2.2 });
  }

  // --- claiming ------------------------------------------------------------------------------

  #claim() {
    if (this.claimed || this.mode === 'idle') return;
    this.claimed = true;
    this.dragging = false;
    cancelAnimationFrame(this.raf);
    if (!this.o.onClaim()) return this.close();
    const hold = this.mode === 'hold';
    buzz(hold ? [40, 40, 80] : [20, 30, 40]);
    if (hold) this.#picture(this.o.doneIcon); // the lock is open
    if (hold || reduceMotion()) this.disc.style.transform = '';
    else this.#spinDown();
    this.el.classList.add(hold ? 'idle' : 'visited');
    $('place-status').textContent = this.o.claimedText;
    $('place-more').replaceChildren(); // it tells how things were
    this.closing = setTimeout(() => this.close(), DONE_MS);
  }

  /** The disc keeps spinning down until the card closes. */
  #spinDown() {
    this.vel = Math.max(Math.abs(this.vel), 9) * Math.sign(this.vel || 1);
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.angle += this.vel * dt;
      this.vel *= Math.exp(-2 * dt);
      this.#draw();
      if (Math.abs(this.vel) > 0.2) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
}

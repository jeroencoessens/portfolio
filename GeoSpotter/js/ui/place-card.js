// The place card: tap a place on the map and it opens full screen, like a Pokéstop. Claiming is physical:
//   • stops: swipe across the disc (any direction, a short flick is enough) and it spins and
//     pays out, like a Pokéstop. No challenge here (owner, Dec 2026): a swipe always claims.
//   • places to rescue at: press and hold the disc to open the gate.
// Out of reach or cooling down, the disc only wobbles and the card says why.
// The bottom "quick" button on the HUD still claims places in reach without opening this.

import { svgIcon } from '../data/icons.js';
import { buzz } from './bubbles.js';
import { dotsHtml, esc } from './format.js';
import { closeDock } from './close-dock.js';
import { reduceMotion } from './motion.js';
import { wrapPi } from '../core/geo.js';

const $ = (id) => document.getElementById(id);

const SWIPE_PX = 24; // a finger moving this far over the disc is a swipe: the stop spins and pays out
const HOLD_MS = 1100;
const RING_LEN = 2 * Math.PI * 47; // the hold ring's circumference (its r, in the SVG)
const DO = { spin: 'Visit', hold: 'Free the animal', idle: 'Nothing to do here now' }; // the disc, for who can't see it

export class PlaceCard {
  constructor() {
    this.el = $('place');
    this.el.innerHTML = `
      <div class="place-top">
        <span class="place-kind" id="place-kind"></span>
      </div>
      <h2 class="place-name" id="place-name"></h2>
      <div class="place-disc-wrap">
        <svg class="place-hold" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" id="place-hold-ring"/></svg>
        <div class="place-disc" id="place-disc" role="button" aria-describedby="place-status" tabindex="0"><span class="place-disc-art" id="place-art"></span></div>
        <div class="place-loot" id="place-loot" aria-hidden="true"></div>
      </div>
      <p class="place-status" id="place-status" aria-live="polite"></p>
      <div class="place-extra" id="place-extra"></div>
      <p class="place-note" id="place-note"></p>
      ${closeDock('place-close')}`;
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
   * @param {{name:string, label:string, note:string, icon:string, color:string, mode:'spin'|'hold'|'idle', status:string,
   *          claimedText:string, visited:number, spent:boolean, badges:{icon:string, text:string}[], dots:boolean[],
   *          onClaim:() => ({items:object, xp:number}|null), itemIcon:(id:string) => {icon:string, color:string},
   *          onWalk:(() => void)|null}} o
   *   mode: spin = a stop you can visit; hold = an animal to free; idle = nothing to do right now.
   *   label: the chip above the name; note: small print at the bottom.
   *   badges, dots, onWalk: what shows under the status (a rescue badge, the area dots, a "Walk there" button).
   * @returns {Promise<void>} resolves when it closes (whatever was claimed went through onClaim)
   */
  open(o) {
    this.o = o;
    this.mode = o.mode;
    this.angle = 0;
    this.vel = 0;
    this.claimed = false;
    this.dragging = false;
    this.el.style.setProperty('--c', o.color);
    this.el.classList.toggle('visited', o.visited > 0.02);
    this.el.classList.toggle('spent', o.spent);
    this.el.classList.toggle('idle', o.mode === 'idle');
    $('place-kind').innerHTML = `${svgIcon(o.icon, { size: 16 })}<span>${esc(o.label)}</span>`;
    $('place-name').textContent = o.name;
    $('place-art').innerHTML = svgIcon(o.icon, { size: 92, color: '#fff', stroke: 1.6 });
    $('place-status').textContent = o.status;
    this.disc.setAttribute('aria-label', DO[o.mode]);
    $('place-note').textContent = o.note;
    $('place-extra').innerHTML = [
      ...o.badges.map((b) => `<span class="place-badge">${svgIcon(b.icon, { size: 16 })}${esc(b.text)}</span>`),
      o.dots.length ? `<span class="dots place-dots" title="Visit, then observe everything around to clear the area">${dotsHtml(o.dots)}</span>` : '',
      o.onWalk ? '<button class="btn-quiet" type="button" data-walk>Walk there</button>' : '',
    ].join('');
    $('place-extra').querySelector('[data-walk]')?.addEventListener('click', () => o.onWalk());
    $('place-loot').innerHTML = '';
    this.#setHold(0);
    this.#draw();
    this.el.hidden = false;
    this.disc.focus({ preventScroll: true });
    return new Promise((resolve) => (this.resolve = resolve));
  }

  close() {
    if (!this.isOpen) return;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.closing);
    this.el.hidden = true;
    this.resolve();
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
      if (this.mode === 'spin' && !this.claimed) $('place-status').textContent = 'Swipe across the disc to spin it.';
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

  // --- claiming ------------------------------------------------------------------------------

  #claim() {
    if (this.claimed || this.mode === 'idle') return;
    this.claimed = true;
    this.dragging = false;
    cancelAnimationFrame(this.raf);
    const res = this.o.onClaim();
    if (!res) return this.close();
    const hold = this.mode === 'hold';
    buzz(hold ? [40, 40, 80] : [20, 30, 40]);
    if (hold || reduceMotion()) this.disc.style.transform = '';
    else this.#spinDown();
    this.el.classList.add(hold ? 'spent' : 'visited');
    $('place-status').textContent = this.o.claimedText;
    $('place-extra').innerHTML = ''; // its badges and dots tell how things were
    this.#loot(res);
    this.closing = setTimeout(() => this.close(), reduceMotion() ? 500 : 1400);
  }

  /** The disc keeps spinning down while the loot pops out of it. */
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

  /** Item icons burst out of the disc (the real bubbles fly to the bag once the card closes). */
  #loot({ items, xp }) {
    const list = [...(xp ? [{ icon: 'ui:star', color: 'var(--green)', n: xp }] : []), ...Object.entries(items).map(([id, n]) => ({ ...this.o.itemIcon(id), n }))];
    $('place-loot').innerHTML = list
      .map((it, i) => {
        const a = -Math.PI / 2 + (i - (list.length - 1) / 2) * 0.55;
        return `<span style="--x:${Math.cos(a) * 140}px;--y:${Math.sin(a) * 140}px;--d:${i * 70}ms;--c:${it.color}">${svgIcon(it.icon, { size: 24, color: it.color })}<b>+${it.n}</b></span>`;
      })
      .join('');
  }
}

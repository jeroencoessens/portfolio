// The place card, full screen: swipe across the disc to visit a stop, press and hold it to free an animal. Otherwise it only wobbles.

import { svgIcon } from '../../render/base/icon.js';
import { WORDS } from '../../data/screens/words.js';
import { esc } from '../base/format.js';
import { buzz, everyFrame, keepFinger } from '../base/motion.js';
import { reduceMotion } from '../../render/base/motion.js';
import { Overlay } from '../base/overlay.js';
import { closeButton, dots, foldOf } from '../base/pieces.js';
import { wrapPi } from '../../core/base/geo.js';

const $ = (id) => document.getElementById(id);

const W = WORDS.place;
const SWIPE_PX = 24; // a finger that moves this far over the disc has swiped
const HOLD_MS = 1100;
const DONE_MS = 800; // you see it spin, or the gate open, before the card closes
const DO = { spin: W.doSpin, hold: W.doHold, idle: W.doNothing }; // what the disc says to a screen reader

export class PlaceCard extends Overlay {
  constructor() {
    super('place');
    this.el.innerHTML = `
      <div class="place-head"><p class="bold" id="place-kind"></p><h2 class="big" id="place-name"></h2></div>
      <div class="place-disc-wrap">
        <svg class="place-hold" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" pathLength="1" id="place-hold-ring"/></svg>
        <div class="place-disc" id="place-disc" role="button" aria-describedby="place-status" tabindex="0"><span id="place-art"></span></div>
      </div>
      <p class="place-status" id="place-status" aria-live="polite"></p>
      <div class="place-more" id="place-more"></div>
      ${closeButton('place-close')}`;
    this.disc = $('place-disc');
    $('place-close').addEventListener('click', () => this.close());
    this.#installGestures();
  }

  /** With the keyboard one press is enough. */
  key(e) {
    if ((e.key !== 'Enter' && e.key !== ' ') || document.activeElement !== this.disc) return;
    e.preventDefault();
    this.#claim();
  }

  /**
   * @param {{name:string, kind:string, icon:string, doneIcon?:string, hue:string, mode:'spin'|'hold'|'idle', status:{icon?:string, title?:string, text:string}, about:string[],
   *          facts:{icon:string, text:string}[], dots:boolean[], claimedText:string, visited:number,
   *          onClaim:() => object|null, onWalk:(() => void)|null}} o
   *   kind: above its name; doneIcon: once the animal is free; hue: its crayon; mode: spin = a stop you can visit, hold = an animal to free, idle = nothing
   *   to do now; status: what to do, or why you can't (title: what its icon says); about, facts, dots: folded up; visited: from 1 right after a visit to 0
   *   when it's ready again;
   *   onClaim: gives what you got, or null; onWalk: for a "Walk there" button
   * @returns {Promise<{x:number, y:number}>} when it closes: the middle of the disc on screen
   */
  open(o) {
    this.o = o;
    this.mode = o.mode;
    this.angle = 0;
    this.vel = 0;
    this.claimed = false;
    this.dragging = false;
    this.el.className = `overlay hands-on place-card hue-${o.hue}${o.visited > 0.02 ? ' visited' : ''}${o.mode === 'idle' ? ' idle' : ''}`;
    $('place-kind').textContent = o.kind;
    $('place-name').textContent = o.name;
    this.#picture(o.icon);
    const { icon, title, text } = o.status;
    $('place-status').innerHTML = `${icon ? svgIcon(icon, { size: 32, title }) : ''}<span>${esc(text)}</span>`;
    this.disc.setAttribute('aria-label', DO[o.mode]);
    const more = [...o.about.map((text) => `<p>${esc(text)}</p>`), ...o.facts.map(({ icon, text }) => `<p class="fact">${svgIcon(icon)}${esc(text)}</p>`), dots(o.dots)].join('');
    $('place-more').innerHTML = `${o.onWalk ? `<button class="toy btn wide" type="button" data-walk>${W.walk}</button>` : ''}${more ? foldOf('', 'ui:info', W.about, more) : ''}`;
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
    this.stop?.();
    clearTimeout(this.closing);
    const { left, top, width, height } = this.disc.getBoundingClientRect();
    this.el.hidden = true;
    this.resolve({ x: left + width / 2, y: top + height / 2 });
  }

  // --- gestures ---

  #installGestures() {
    const d = this.disc;
    const angleOf = (e) => {
      const r = d.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    };
    d.addEventListener('pointerdown', (e) => {
      if (this.claimed || e.button > 0) return;
      keepFinger(d, e);
      this.dragging = true;
      this.swipe = { x: e.clientX, y: e.clientY, a: angleOf(e), moved: 0, turn: 0 };
      if (this.mode === 'hold') this.#holdStart();
      if (this.mode === 'idle') this.#wobble();
    });
    d.addEventListener('pointermove', (e) => {
      if (!this.dragging || this.mode !== 'spin' || this.claimed) return;
      // The disc follows the finger round its centre.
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
    const from = performance.now();
    this.stop = everyFrame((dt, now) => {
      const f = Math.min(1, (now - from) / HOLD_MS);
      this.#setHold(f);
      this.disc.style.transform = `scale(${1 - 0.04 * f}) rotate(${Math.sin(now / 40) * 2 * f}deg)`;
      if (f < 1) return;
      this.#claim();
      return false;
    });
  }

  #holdCancel() {
    if (this.claimed) return;
    this.stop();
    this.#setHold(0);
    this.disc.style.transform = '';
  }

  #setHold(f) {
    Object.assign($('place-hold-ring').style, { strokeDashoffset: String(1 - f), visibility: f ? '' : 'hidden' }); // its round end would show as a dot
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

  // --- claiming ---

  #claim() {
    if (this.claimed || this.mode === 'idle') return;
    this.claimed = true;
    this.dragging = false;
    this.stop?.();
    if (!this.o.onClaim()) return this.close();
    const hold = this.mode === 'hold';
    buzz(hold ? [40, 40, 80] : [20, 30, 40]);
    if (hold) this.#picture(this.o.doneIcon);
    if (hold || reduceMotion()) this.disc.style.transform = '';
    else this.#spinDown();
    this.el.classList.add(hold ? 'idle' : 'visited');
    $('place-status').textContent = this.o.claimedText;
    $('place-more').replaceChildren(); // it tells how things were
    this.closing = setTimeout(() => this.close(), DONE_MS);
  }

  #spinDown() {
    this.vel = Math.max(Math.abs(this.vel), 9) * Math.sign(this.vel || 1);
    this.stop = everyFrame((dt) => {
      this.angle += this.vel * dt;
      this.vel *= Math.exp(-2 * dt);
      this.#draw();
      return Math.abs(this.vel) > 0.2;
    });
  }
}

// Swipe a page aside for the one next to it. It follows your finger, with the other one right beside it; let go far enough or fast enough and
// that's where you are, otherwise it comes back. A tab or an arrow does the same by itself: go(). Up and down stays the browser's (css:
// touch-action), and what you slide along, drag or type in keeps its own.

import { reduceMotion } from './motion.js';

const KEEPS = '.swipe, input, dialog';
const START_PX = 10; // this far, and more sideways than up or down: a swipe
const FAR = 0.3; // of the width: let go here and it goes on…
const FAST = 0.4; // …or with this speed, in px per ms
const REST_MS = 80; // your finger lay still this long before it let go: no speed
const STIFF = 0.25; // how far it gives where there's nothing next to it
const GLIDE = { ms: 280, least: 140, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }; // a whole page aside; what's left of one takes less
const BURST_MS = 60; // two fingers on a trackpad: after a pause this long it's the next swipe

export class Swipe {
  /**
   * @param {HTMLElement} el  where you swipe
   * @param {{page:() => HTMLElement, beside:(way:number, which?:any) => HTMLElement|null, turned:() => void, left:(page:HTMLElement) => void}} on
   *   page: the one on screen; beside: the one on that side of it, drawn (way 1: the next; −1: the one before; null: there's none);
   *   turned: that's the one on screen now; left: this one is out of sight
   */
  constructor(el, on) {
    Object.assign(this, { el, on });
    this.finger = null; // where it is, and how fast
    this.pages = null; // while they move: {here, there, way, x}
    this.last = -Infinity; // the last swipe
    el.addEventListener('pointerdown', (e) => {
      const { clientX: x, clientY: y, timeStamp: at } = e;
      if (e.isPrimary) this.finger = e.button > 0 || e.target.closest(KEEPS) ? null : { x, y, from: x, at, speed: 0, swipes: false };
    });
    el.addEventListener('pointermove', (e) => e.isPrimary && this.finger && this.#move(e));
    for (const up of ['pointerup', 'pointercancel']) el.addEventListener(up, (e) => e.isPrimary && this.#up(e));
    el.addEventListener('dragstart', (e) => e.preventDefault()); // a mouse would take the picture along
    el.addEventListener('click', (e) => {
      if (performance.now() - this.last > REST_MS) return;
      e.stopPropagation(); // the end of a swipe isn't a tap
      e.preventDefault();
    }, true);
    let turned = -Infinity;
    el.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.target.closest(KEEPS)) return;
      e.preventDefault(); // the browser would go back a page
      if (e.timeStamp - turned > BURST_MS) this.go(Math.sign(e.deltaX));
      turned = e.timeStamp;
    }, { passive: false });
  }

  /** To the page on that side, by itself. which: for beside(), when it isn't the nearest one. */
  go(way, which) {
    this.settle();
    this.#bring(way, which);
    this.#letGo(Boolean(this.pages.there));
  }

  /** What still moves is there now. */
  settle() {
    if (!this.pages) return;
    const { here, there, gone } = this.pages;
    this.pages = null;
    for (const page of [here, there]) {
      for (const moving of page?.getAnimations() || []) moving.cancel();
      page?.style.removeProperty('translate');
    }
    const left = gone ? here : there;
    if (!left) return;
    left.hidden = true;
    this.on.left(left);
  }

  #move(e) {
    const { finger } = this;
    const { clientX: x, clientY: y, timeStamp: at } = e;
    if (!finger.swipes) {
      const [dx, dy] = [x - finger.x, y - finger.y].map(Math.abs);
      if (Math.max(dx, dy) < START_PX) return;
      if (dx <= dy) return void (this.finger = null); // it scrolls
      try {
        this.el.setPointerCapture(e.pointerId);
      } catch {
        /* a synthetic event, or the finger is already gone */
      }
      getSelection().removeAllRanges();
      this.settle();
      Object.assign(finger, { swipes: true, from: x - Math.sign(x - finger.x), x, at });
    }
    if (at > finger.at) finger.speed = (finger.speed + (x - finger.x) / (at - finger.at)) / 2;
    Object.assign(finger, { x, at });
    const by = x - finger.from;
    const way = by > 0 ? -1 : 1;
    if (this.pages?.way !== way) this.#bring(way);
    const { here, there } = this.pages;
    this.pages.x = there ? by : by * STIFF;
    here.style.translate = `${this.pages.x}px`;
    if (there) there.style.translate = `${this.pages.x + way * this.el.clientWidth}px`;
  }

  #up(e) {
    const { finger } = this;
    this.finger = null;
    if (!finger?.swipes) return;
    this.last = performance.now();
    const { there, way, x } = this.pages;
    const speed = e.timeStamp - finger.at > REST_MS ? 0 : -finger.speed * way; // more than 0: onwards
    const far = Math.abs(x) > FAR * this.el.clientWidth;
    this.#letGo(e.type === 'pointerup' && there !== null && (speed > FAST || (far && speed > -FAST)));
  }

  /** The page on that side comes along. */
  #bring(way, which) {
    this.settle();
    const here = this.on.page();
    const there = this.on.beside(way, which);
    this.pages = { here, there, way, x: 0 };
    if (!there) return;
    there.hidden = false;
    there.scrollTop = 0;
  }

  /** On to the one beside it, or back. */
  #letGo(on) {
    const { here, there, way, x } = this.pages;
    const width = this.el.clientWidth;
    const to = on ? -way * width : 0;
    const duration = reduceMotion() ? 0 : Math.max(GLIDE.least, (GLIDE.ms * Math.abs(to - x)) / width);
    const glide = (page, aside) => page.animate({ translate: [`${x + aside}px`, `${to + aside}px`] }, { duration, easing: GLIDE.easing, fill: 'forwards' });
    this.pages.gone = on;
    if (there) glide(there, way * width);
    const { pages } = this;
    glide(here, 0).onfinish = () => this.pages === pages && this.settle();
    if (on) this.on.turned();
  }
}

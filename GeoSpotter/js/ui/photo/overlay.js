// What lies over the photo scene and follows the encounter (core/photo/photo-session.js): the focus ring on the animal,
// its sparkle and "!", the light and zoom marks, and the nervousness meter. It only draws.

import { CONFIG } from '../../config.js';
import { mixHex } from '../../core/base/colour.js';
import { CRAYONS } from '../../data/screens/theme.js';

const RING_MIN_PX = 96;
const RING_MAX = 0.78; // × the screen's narrow side

// Its heart: green as long as it's at ease, then from uneasy to on edge.
const CALM = CRAYONS.leaf.bright;
const UNEASY = CRAYONS.sun.bright;
const ON_EDGE = CRAYONS.coral.edge;
const [GREEN_TO, RED_FROM] = CONFIG.SNAP.NERVOUS.METER;
const moodColour = (n) => (n <= GREEN_TO ? CALM : mixHex(UNEASY, ON_EDGE, Math.min(1, (n - GREEN_TO) / (RED_FROM - GREEN_TO))));

export class PhotoOverlay {
  /** @param {Record<string, HTMLElement>} dom  the screen's parts, by name (photo-game.js) */
  constructor(dom) {
    this.dom = dom;
  }

  /** An encounter starts. */
  open() {
    this.size = 0; // the ring's, as last drawn
    this.mood = -1; // the meter's
    this.dom.focus.className = 'photo-focus';
  }

  /**
   * @param {import('../../core/photo/photo-session.js').PhotoSession} s
   * @param {{window:number, at:{x:number, y:number, r:number}, live:boolean, light:boolean}} o
   *   window: the focus window with this film; at: where the animal is on screen and how big (px);
   *   live: you can take a shot; light: it's good light
   */
  draw(s, { window, at, live, light }) {
    const { focus, spark, alert, light: sun, zoom, 'zoom-fill': zoomed } = this.dom;
    this.#ring(s.ring, at);
    const d = s.distance;
    focus.style.setProperty('--near', Math.max(0, 1 - d / (3 * window)).toFixed(2)); // brightens as the rings come close
    focus.classList.toggle('sharp', live && d < window);
    focus.classList.toggle('perfect', live && d < window / 3);
    focus.classList.toggle('hidden', !live);
    spark.classList.toggle('on', live && s.moment);
    alert.classList.toggle('on', live && s.edgy);
    sun.classList.toggle('on', light);
    zoomed.style.height = `${(s.zoom * 100).toFixed(0)}%`;
    zoom.classList.toggle('closeup', s.closeup);
    if (!s.plant) this.#meter(s);
  }

  /** The dashed target sits on the animal; the ring breathes around it. */
  #ring(scale, { x, y, r }) {
    const { focus, ring } = this.dom;
    const size = Math.round(Math.min(RING_MAX * Math.min(innerWidth, innerHeight), Math.max(RING_MIN_PX, r * 2.5)) / 2) * 2;
    if (size !== this.size) {
      this.size = size;
      focus.style.width = focus.style.height = `${size}px`;
    }
    focus.style.transform = `translate3d(${(x - size / 2).toFixed(1)}px, ${(y - size / 2).toFixed(1)}px, 0)`;
    ring.style.transform = `scale(${scale.toFixed(3)})`;
  }

  /**
   * Green to red as it gets nervous, its heart beating faster; it shakes while you walk around it fast. A ring around the heart as
   * long as it has been at ease all the time.
   */
  #meter({ nervous, edgy, ease, moving, t }) {
    const { nerves, 'nerves-icon': heart, 'nerves-fill': fill } = this.dom;
    nerves.classList.toggle('ease', ease);
    const n = Math.round(nervous * 100) / 100;
    if (n !== this.mood) {
      this.mood = n;
      fill.style.width = `${n * 100}%`;
      fill.style.background = heart.style.color = moodColour(n);
      nerves.classList.toggle('high', edgy);
    }
    nerves.style.transform = moving > 0.15 ? `translateX(${(Math.sin(t * 38) * 2.2 * moving).toFixed(1)}px)` : '';
    const beat = Math.max(0, Math.sin(t * Math.PI * (1.2 + 2.6 * n))) ** 6;
    heart.style.transform = `scale(${(1 + beat * (0.12 + 0.3 * n)).toFixed(3)})`;
  }
}

// What lies over the photo scene and follows the encounter (core/photo/photo-session.js): the focus ring on the animal,
// its sparkle and "!", the light and zoom marks, and the nervousness meter. It only draws.

import { CONFIG } from '../../config.js';
import { mixHex } from '../../core/base/colour.js';
import { TAU, clamp } from '../../core/base/maths.js';
import { smoothingFactor } from '../../core/base/geo.js';
import { shotTier } from '../../core/photo/photo.js';
import { COLORS, CRAYONS } from '../../data/screens/theme.js';

const { NERVOUS, RING, TIERS } = CONFIG.SNAP;

// The target round the animal, in px from its middle: so many times as big as the animal, at least MIN, and at most so big that the ring
// still has ROOM at the sides of the screen when it's at its widest.
const TARGET = { OF: 1.25, MIN: 62, ROOM: 10 };
const LINE = 5; // how thick the ring is, always…
const LINE_HELD = 8; // …and while a finger holds it
const EDGE = 2; // of ink, on both sides of it: so you see it on every part of the target, on grass and on snow
const BRACKET = { ARM: 0.52, CORNER: 0.3 }; // round a plant: four corners instead of a ring, in parts of its size
const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const WIDER = 14; // how fast the target gets wider with another film (per second)
const colourOf = (tier) => CRAYONS[TIERS[tier].hue].bright;

// Its heart: green as long as it's at ease, then from uneasy to on edge.
const CALM = CRAYONS.leaf.bright;
const UNEASY = CRAYONS.gold.bright;
const ON_EDGE = CRAYONS.auburn.bright;
const [GREEN_TO, RED_FROM] = NERVOUS.METER;
const moodColour = (n) => (n <= GREEN_TO ? CALM : mixHex(UNEASY, ON_EDGE, Math.min(1, (n - GREEN_TO) / (RED_FROM - GREEN_TO))));

export class PhotoOverlay {
  /** @param {Record<string, HTMLElement>} dom  the screen's parts, by name (photo-game.js) */
  constructor(dom) {
    this.dom = dom;
    this.g = dom.ring.getContext('2d');
  }

  /** An encounter starts. */
  open() {
    this.radius = 0; // of the target, as last drawn
    this.window = 0; // …and how wide it is
    this.mood = -1; // the meter's
    this.resize();
  }

  /** The ring's paper is as wide as the screen is narrow. */
  resize() {
    const { ring } = this.dom;
    this.side = Math.min(innerWidth, innerHeight);
    this.sharp = Math.min(window.devicePixelRatio || 1, 2);
    ring.width = ring.height = this.side * this.sharp;
    ring.style.width = ring.style.height = `${this.side}px`;
  }

  /**
   * @param {import('../../core/photo/photo-session.js').PhotoSession} s
   * @param {{dt:number, window:number, at:{x:number, y:number, r:number}, live:boolean, light:boolean}} o
   *   window: the focus window with this film; at: where the animal is on screen and how big (px);
   *   live: you can take a shot; light: it's good light
   */
  draw(s, { dt, window, at, live, light }) {
    const { focus, spark, alert, light: sun, zoom, 'zoom-fill': zoomed } = this.dom;
    this.window += (window - this.window) * (this.window ? smoothingFactor(WIDER, dt) : 1);
    if (live) this.#ring(s, window, at);
    focus.classList.toggle('hidden', !live);
    spark.classList.toggle('on', live && s.moment);
    alert.classList.toggle('on', live && s.edgy);
    sun.classList.toggle('on', light);
    zoomed.style.height = `${(s.zoom * 100).toFixed(0)}%`;
    zoom.classList.toggle('closeup', s.closeup);
    if (!s.plant) this.#meter(s);
  }

  /**
   * The target, to scale, and the ring that breathes around it. In the middle of the target it's Perfect, on both sides of that Sharp, and at its
   * edges Clear (core/photo/photo.js shotTier). What counts is the middle of the ring's own line, which is gold as long as it's on the gold.
   */
  #ring(s, window, { x, y, r }) {
    const { dom: { focus }, g, side, sharp } = this;
    const radius = Math.round(clamp(r * TARGET.OF, TARGET.MIN, (side / 2 - TARGET.ROOM) / (1 + RING.AMPLITUDE)));
    if (radius !== this.radius) {
      this.radius = radius;
      focus.style.width = focus.style.height = `${radius * 2}px`;
    }
    focus.style.transform = `translate3d(${(x - radius).toFixed(1)}px, ${(y - radius).toFixed(1)}px, 0)`;
    this.tier = shotTier(s.distance, window, s.plant);
    const missed = !s.ready;
    const near = clamp(1.4 - s.distance / (4 * window)); // it brightens as the ring comes close

    g.setTransform(sharp, 0, 0, sharp, (side * sharp) / 2, (side * sharp) / 2);
    g.clearRect(-side / 2, -side / 2, side, side);
    g.lineCap = 'round';
    const band = 2 * this.window * radius;
    const line = (of, width, colour, alpha) => {
      g.globalAlpha = alpha;
      g.lineWidth = width;
      g.strokeStyle = colour;
      this.#outline(of, s.plant);
      g.stroke();
    };
    if (!s.plant) line(radius, band, COLORS.paper, 0.2 + 0.15 * near);
    line(radius, (band * 2) / 3, colourOf('sharp'), 0.5 + 0.35 * near);
    line(radius, band / 3, colourOf('perfect'), 0.7 + 0.3 * near);
    const own = s.stillUntil > s.t ? LINE_HELD : LINE;
    line(radius * s.ring, own + 2 * EDGE, COLORS.ink, 0.85);
    line(radius * s.ring, own, missed ? COLORS.help : this.tier === 'perfect' ? colourOf('perfect') : COLORS.paper, 1);
  }

  /** A ring this far from the middle, or the four corners round a plant. */
  #outline(r, plant) {
    const { g } = this;
    g.beginPath();
    if (!plant) return g.arc(0, 0, r, 0, TAU);
    const arm = r * (1 - BRACKET.ARM);
    for (const [sx, sy] of CORNERS) {
      g.moveTo(sx * r, sy * arm);
      g.arcTo(sx * r, sy * r, sx * arm, sy * r, r * BRACKET.CORNER);
      g.lineTo(sx * arm, sy * r);
    }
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

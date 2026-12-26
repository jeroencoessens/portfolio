// What lies over the photo scene and follows the encounter (core/photo/photo-session.js): the lens round the animal and the ring that closes in,
// its sparkle and "!", the light and zoom marks, and the nervousness meter. It only draws.

import { CONFIG } from '../../config.js';
import { mixHex } from '../../core/base/colour.js';
import { TAU, RAD, clamp } from '../../core/base/maths.js';
import { smoothingFactor } from '../../core/base/geo.js';
import { hueOfChance, shotTier } from '../../core/photo/photo.js';
import { COLORS, CRAYONS } from '../../data/screens/theme.js';

const { HAND, NERVOUS, PLANT, RING } = CONFIG.SNAP;

// The line round the animal, in px from its middle: so many times as big as the animal, at least MIN, and at most so big that the ring
// still has ROOM at the sides of the screen when it's at its widest.
const LINE = { OF: 1.25, MIN: 62, ROOM: 10 };
const OWN = 6; // how thick the ring is, always…
const OWN_HELD = 9; // …and while a finger holds it
const EDGE = 2; // of ink, on both sides of it: so you see it on grass and on snow
const NOTCHES = { MANY: 48, LONG: 8, OFF: 5 }; // of the lens, just outside the band: you can turn it
const GRIP = 30; // px: a finger this near the line or the notches has the lens
const BRACKET = { ARM: 0.52, CORNER: 0.3, OUT: 1.3 }; // round a plant: four corners instead of a ring, in parts of its size (OUT: the notches go round them)
const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const TURNS = 9; // how fast the ring takes another colour (per second)

// Its heart: green as long as it's at ease, then from uneasy to on edge.
const CALM = CRAYONS.leaf.bright;
const UNEASY = CRAYONS.gold.bright;
const ON_EDGE = CRAYONS.auburn.bright;
const [GREEN_TO, RED_FROM] = NERVOUS.METER;
const moodColour = (n) => (n <= GREEN_TO ? CALM : mixHex(UNEASY, ON_EDGE, Math.min(1, (n - GREEN_TO) / (RED_FROM - GREEN_TO))));

/** The ring's colour: how likely it is that the photo comes out sharp. */
function chanceColour(chance) {
  const { from, to, share } = hueOfChance(chance, CONFIG.SNAP);
  return mixHex(CRAYONS[from].bright, CRAYONS[to].bright, share);
}

export class PhotoOverlay {
  /** @param {Record<string, HTMLElement>} dom  the screen's parts, by name (photo-game.js) */
  constructor(dom) {
    this.dom = dom;
    this.g = dom.ring.getContext('2d');
  }

  /** An encounter starts. */
  open() {
    this.at = null; // where the animal is: known from the first frame on
    this.radius = 0; // of the line, as last drawn
    this.chance = null; // …and the ring's colour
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

  /** Where the lens turns round, {x, y}, when a finger here has hold of it; or null. */
  grips(x, y) {
    const { at, radius } = this;
    if (!at) return null;
    const off = Math.hypot(x - at.x, y - at.y);
    return off > radius - GRIP && off < this.notches + GRIP ? { x: at.x, y: at.y } : null;
  }

  /**
   * @param {import('../../core/photo/photo-session.js').PhotoSession} s
   * @param {{dt:number, chance:number, at:{x:number, y:number, r:number}, live:boolean, light:boolean}} o
   *   chance: of a sharp photo, now; at: where the animal is on screen and how big (px); live: you can take a shot; light: it's good light
   */
  draw(s, { dt, chance, at, live, light }) {
    const { focus, spark, alert, light: sun, zoom, 'zoom-fill': zoomed } = this.dom;
    this.at = at;
    this.chance = this.chance === null ? chance : this.chance + (chance - this.chance) * smoothingFactor(TURNS, dt);
    if (live) this.#lens(s);
    this.#melt(live ? Math.abs(s.turned) / HAND.TURN_DEG : 0);
    focus.classList.toggle('hidden', !live);
    spark.classList.toggle('on', live && s.moment);
    alert.classList.toggle('on', live && s.edgy);
    sun.classList.toggle('on', light);
    zoomed.style.height = `${(s.zoom * 100).toFixed(0)}%`;
    zoom.classList.toggle('closeup', s.closeup);
    if (!s.plant) this.#meter(s);
  }

  /**
   * The line with its band, to scale: on the line it's Perfect, close to it Great, in all of the band Good (core/photo/photo.js shotTier). The ring that
   * comes in has the colour of how it will turn out. Round it the notches of the lens: they turn with your finger, and fill up.
   */
  #lens(s) {
    const { dom: { focus }, g, side, sharp, at: { x, y, r } } = this;
    const widest = s.plant ? 1 + PLANT.SWING : RING.FROM;
    const radius = Math.round(clamp(r * LINE.OF, LINE.MIN, (side / 2 - LINE.ROOM) / widest));
    if (radius !== this.radius) {
      this.radius = radius;
      focus.style.width = focus.style.height = `${radius * 2}px`;
    }
    focus.style.transform = `translate3d(${(x - radius).toFixed(1)}px, ${(y - radius).toFixed(1)}px, 0)`;
    this.tier = shotTier(s.distance, s.window, { plant: s.plant, hand: s.byHand }, CONFIG.SNAP);
    const near = clamp(1.4 - s.distance / (3 * s.window)); // it brightens as the ring comes close

    g.setTransform(sharp, 0, 0, sharp, (side * sharp) / 2, (side * sharp) / 2);
    g.clearRect(-side / 2, -side / 2, side, side);
    g.lineCap = 'round';
    const band = 2 * s.window * radius;
    const line = (of, width, colour, alpha) => {
      g.globalAlpha = alpha;
      g.lineWidth = width;
      g.strokeStyle = colour;
      this.#outline(of, s.plant);
      g.stroke();
    };
    if (!s.plant && !s.byHand) line(radius, band, COLORS.ink, 0.2 + 0.1 * near);
    line(radius, band * RING.PARTS.sharp, COLORS.paper, 0.34 + 0.2 * near);
    line(radius, Math.max(3, band * RING.PARTS.perfect), COLORS.paper, 0.8 + 0.2 * near);
    this.#notches(s, s.plant ? radius * BRACKET.OUT + NOTCHES.OFF : radius + band / 2 + NOTCHES.OFF);

    const there = s.plant ? 1 : clamp(s.phase / 0.12) * clamp((1 - s.phase) / 0.1); // it comes and goes softly
    const own = s.stillUntil > s.t ? OWN_HELD : OWN;
    line(radius * s.ring, own + 2 * EDGE, COLORS.ink, 0.85 * there);
    line(radius * s.ring, own, s.ready ? chanceColour(this.chance) : COLORS.faint, there);
  }

  /** The notches of the lens, this far from the middle; and in gold how far round you turned it. */
  #notches({ turned, byHand, t }, from) {
    const { g } = this;
    const middle = (this.notches = from + NOTCHES.LONG / 2);
    const circle = (width, colour, alpha, start = 0, end = TAU) => {
      g.globalAlpha = alpha;
      g.lineWidth = width;
      g.strokeStyle = colour;
      g.beginPath();
      g.arc(0, 0, middle, start, end);
      g.stroke();
    };
    if (turned) {
      const top = -TAU / 4;
      circle(NOTCHES.LONG + 5, COLORS.ink, 0.55);
      if (byHand) circle(NOTCHES.LONG + 1.5 * Math.sin(t * 9), COLORS.go, 1);
      else circle(NOTCHES.LONG, COLORS.go, 1, ...[top, top + turned * RAD].sort((a, b) => a - b));
    }
    const step = (middle * TAU) / NOTCHES.MANY;
    g.lineCap = 'butt';
    g.setLineDash([2.5, step - 2.5]);
    g.lineDashOffset = -turned * RAD * middle;
    circle(NOTCHES.LONG, turned ? COLORS.ink : COLORS.paper, turned ? 0.6 : 0.65);
    g.setLineDash([]);
    g.lineCap = 'round';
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

  /** What's around the animal melts away as you turn the lens. share: how far, 0…1 */
  #melt(share) {
    const { style } = this.dom.melt;
    if (style.opacity === '0' && !share) return;
    for (const [name, px] of Object.entries({ '--x': this.at.x, '--y': this.at.y, '--r': this.radius })) style.setProperty(name, `${px.toFixed(0)}px`);
    style.opacity = share;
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

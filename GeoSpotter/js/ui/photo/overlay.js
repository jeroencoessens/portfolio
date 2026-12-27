// What lies over the photo scene: the line round the animal with its heart, the ring that closes in, and the circle you draw. It only draws.

import { CONFIG } from '../../config.js';
import { mixHex } from '../../core/base/colour.js';
import { TAU, clamp } from '../../core/base/maths.js';
import { smoothingFactor } from '../../core/base/geo.js';
import { COLORS, CRAYONS } from '../../data/screens/theme.js';
import { dotsPerPx } from '../../render/base/pixels.js';
import { Drawing, crayonAt } from './drawing.js';

const { CHANCE, NERVOUS, PLANT, RING } = CONFIG.SNAP;

// The radius of the line: OF times the animal's, at least MIN px, and so that the ring at its widest leaves ROOM px at the sides of the screen.
const LINE = { OF: 1.25, MIN: 62, ROOM: 10 };
const OWN = 6; // px, how thick the ring is…
const OWN_HELD = 9; // …and when it stands still
const EDGE = 2; // of ink, on both sides of it
const BRACKET = { ARM: 0.52, CORNER: 0.3 }; // round a plant: four corners instead of a ring, in parts of its size
const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
const TURNS = 9; // how fast the ring takes another colour (per second)…
const FADES = 18; // …and comes and goes

// The colours of its heart.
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
    this.drawing = new Drawing();
  }

  open() {
    this.radius = 0; // of the line, as last drawn
    this.there = 0; // how much you see of it and the ring, 0…1
    this.chance = null; // of a sharp photo, as the ring's colour shows it
    this.mood = -1; // how nervous its heart was last drawn
    this.drawing.stroke = null;
  }

  resize() {
    const { ring } = this.dom;
    this.side = Math.min(innerWidth, innerHeight);
    this.sharp = dotsPerPx();
    ring.width = innerWidth * this.sharp;
    ring.height = innerHeight * this.sharp;
  }

  /**
   * @param {import('../../core/photo/photo-session.js').PhotoSession} s
   * @param {{dt:number, chance:number, at:{x:number, y:number, r:number}, live:boolean, teach:boolean}} o
   *   chance: of a sharp photo, now; at: where the animal is on screen and how big (px); live: you can take a shot; teach: a hand shows how to draw a circle
   */
  draw(s, { dt, chance, at, live, teach }) {
    const { g, sharp, side, drawing, dom: { ring, focus, spark } } = this;
    this.chance = this.chance === null ? chance : this.chance + (chance - this.chance) * smoothingFactor(TURNS, dt);
    this.there += (live - this.there) * smoothingFactor(FADES, dt);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, ring.width, ring.height);
    g.setTransform(sharp, 0, 0, sharp, at.x * sharp, at.y * sharp);
    this.#ring(s, at);
    g.setTransform(sharp, 0, 0, sharp, 0, 0);
    drawing.draw(g, side, dt);
    if (teach) drawing.show(g, at, this.radius, s.phase);
    this.#melt(drawing.stroke && !drawing.gone ? drawing.stroke.share : 0, at);

    focus.classList.toggle('hidden', !live);
    spark.classList.toggle('on', live && s.moment);
    if (!s.plant) this.#heart(s);
  }

  /**
   * The ring, and the line with its band, to scale: on the line a tap is Perfect, close to it Great, in the rest of the band Good
   * (core/photo/photo.js shotOf).
   */
  #ring(s, { x, y, r }) {
    const { dom: { focus }, g, side } = this;
    const widest = s.plant ? 1 + PLANT.SWING : RING.FROM;
    const radius = Math.round(clamp(r * LINE.OF, LINE.MIN, (side / 2 - LINE.ROOM) / widest));
    if (radius !== this.radius) {
      this.radius = radius;
      focus.style.width = focus.style.height = `${radius * 2}px`;
    }
    focus.style.transform = `translate3d(${(x - radius).toFixed(1)}px, ${(y - radius).toFixed(1)}px, 0)`;
    const near = clamp(1.4 - s.distance / (3 * s.window)); // it brightens as the ring comes close

    g.lineCap = 'round';
    const band = 2 * s.window * radius;
    const line = (of, width, colour, alpha) => {
      g.globalAlpha = alpha * this.there;
      g.lineWidth = width;
      g.strokeStyle = colour;
      this.#outline(of, s.plant);
      g.stroke();
    };
    if (!s.plant) line(radius, band, COLORS.ink, 0.2 + 0.1 * near);
    line(radius, band * RING.PARTS.sharp, COLORS.paper, 0.34 + 0.2 * near);
    line(radius, Math.max(3, band * RING.PARTS.perfect), COLORS.paper, 0.8 + 0.2 * near);

    const there = s.plant ? 1 : clamp(s.phase / 0.12) * clamp((1 - s.phase) / 0.1);
    const own = s.stillUntil > s.t ? OWN_HELD : OWN;
    line(radius * s.ring, own + 2 * EDGE, COLORS.ink, 0.85 * there);
    line(radius * s.ring, own, s.ready ? crayonAt(CHANCE.HUES, this.chance) : COLORS.faint, there);
  }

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

  /** What's around the animal melts away. share: how far round it you've drawn, 0…1 */
  #melt(share, { x, y }) {
    const { style } = this.dom.melt;
    if (style.opacity === '0' && !share) return;
    for (const [name, px] of Object.entries({ '--x': x, '--y': y, '--r': this.radius })) style.setProperty(name, `${px.toFixed(0)}px`);
    style.opacity = share;
  }

  /** It beats faster as the animal gets nervous, and shakes while you walk round it fast. ease: filled; edgy: a "!" instead. */
  #heart({ nervous, edgy, ease, moving, t }) {
    const { heart, beat } = this.dom;
    heart.classList.toggle('ease', ease);
    heart.classList.toggle('edgy', edgy);
    const n = Math.round(nervous * 100) / 100;
    if (n !== this.mood) {
      this.mood = n;
      heart.style.setProperty('--n', `${n}turn`);
      heart.style.setProperty('--mood', moodColour(n));
    }
    heart.style.transform = moving > 0.15 ? `translateX(${(Math.sin(t * 38) * 2.2 * moving).toFixed(1)}px)` : '';
    const strong = Math.max(0, Math.sin(t * Math.PI * (1.2 + 2.6 * n))) ** 6;
    beat.style.transform = `scale(${(1 + strong * (0.12 + 0.3 * n)).toFixed(3)})`;
  }
}

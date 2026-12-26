// What you just earned flies to where it's kept: XP as green sparks into the ring around your profile, pollen as yellow motes into the
// ring around the flower, film and meals into the bag, and the photo you took along with them. Beside the button a number counts
// up as it lands. It's only a show: all of it is yours before it starts, nothing waits for it, and land() (your next tap) lets
// everything arrive at once.
//
// Everything that flies is drawn on one canvas over the map, so fifty sparks cost no more than one.

import { drawIcon, svgIcon } from '../../data/screens/icons.js';
import { COLORS, CRAYONS } from '../../data/screens/theme.js';
import { disc, paper } from '../../render/base/paper.js';
import { reduceMotion, replay } from '../base/motion.js';

const $ = (id) => document.getElementById(id);
const BUTTON = { profile: 'btn-profile', bag: 'btn-bag', corner: 'btn-corner' };
const SIDES = { profile: 'left', bag: 'right', corner: 'right' }; // where its number stands

const OUT_S = 0.4; // it all bursts out…
const HANG_S = [0.08, 0.42]; // …hangs in the air for a moment…
const HOME_S = 0.6; // …and is drawn in
const HURRY = 10; // this many times as fast once you do something else
const READ_MS = 1200; // the numbers stay this long after the last one landed
const MOTES = { from: 7, to: 20, full: 150 }; // how many sparks or motes: more for more XP or pollen, up to this much
const ICONS = 4; // of one thing at most: three rolls of film are three little rolls
const SIZE = { spark: 17, mote: 19, icon: 40 }; // px
const TRAIL = 5; // where it just was, fainter and fainter
const SPRITE = 96; // px of the drawing they're made from

const easeOut = (k) => 1 - (1 - k) ** 3;
const easeIn = (k) => k * k * (1.4 * k + 0.6) * 0.5;
const between = ([a, b]) => a + Math.random() * (b - a);

/** The middle of a button on screen. */
function middleOf(id) {
  const r = $(id).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

const sprites = new Map();

/** What one of them looks like, drawn once: a spark (a green star with four points), a yellow mote of pollen, or an icon on a dark disc. */
function spriteOf(kind, icon = '') {
  const key = kind + icon;
  if (!sprites.has(key)) sprites.set(key, paper(SPRITE, SPRITE, (g) => DRAW[kind](g, SPRITE / 2, icon)));
  return sprites.get(key);
}

/** A colour with a rim, so it shows on grass as well as on snow. */
function rimmed(g, colour, rim) {
  g.lineJoin = 'round';
  g.lineWidth = 11;
  g.strokeStyle = rim;
  g.stroke();
  g.fillStyle = colour;
  g.fill();
}

/** (canvas, its middle, the icon) */
const DRAW = {
  icon(g, c, icon) {
    disc(g, COLORS.ink, c, c, c - 5);
    g.lineWidth = 7;
    g.strokeStyle = COLORS.paper;
    g.stroke();
    drawIcon(g, icon, c * 0.48, c * 0.48, c * 1.04, COLORS.paper);
  },
  spark(g, c) {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = c * (i % 2 ? 0.26 : 0.86);
      g.lineTo(c + Math.sin((i * Math.PI) / 4) * r, c - Math.cos((i * Math.PI) / 4) * r);
    }
    g.closePath();
    rimmed(g, CRAYONS.leaf.edge, COLORS.paper);
  },
  mote(g, c) {
    g.beginPath();
    g.arc(c, c, c * 0.46, 0, 7);
    rimmed(g, COLORS.go, COLORS.ink);
  },
};

export class RewardFlight {
  constructor() {
    this.layer = $('fx');
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'flight';
    this.gains = Object.fromEntries(
      ['left', 'right'].map((side) => {
        const list = document.createElement('ul');
        list.className = `gains gains-${side}`;
        return [side, list];
      })
    );
    this.layer.append(this.canvas, ...Object.values(this.gains));
    this.flying = []; // {sprite, size, path, delay, hang, trail, landed()}
    this.shows = new Set(); // what hasn't landed yet: {left, finish()}
    this.speed = 1;
  }

  /** Is something still in the air? */
  get busy() {
    return this.shows.size > 0;
  }

  /** Is nothing in the air, and have the numbers of what came in been read? */
  get quiet() {
    return !this.busy && !Object.values(this.gains).some((list) => list.childElementCount);
  }

  /**
   * @param {{x:number, y:number}} from  screen point (CSS px, viewport)
   * @param {{icon:string, count:number, kind?:'xp'|'pollen', target:'profile'|'bag'|'corner'}[]} loot
   * @param {{print?:{src:string, rect:DOMRect}|null, onLand?:(target:'profile'|'bag'|'corner') => void}} [o]
   *   print: a photo that goes into the bag; onLand: the first of what goes there arrives (its ring fills)
   * @returns {Promise<void>} when everything has landed
   */
  launch(from, loot, { print = null, onLand = () => {} } = {}) {
    const things = loot.filter((l) => l.count > 0);
    if (!things.length && !print) return Promise.resolve();
    this.speed = 1;
    const arrived = new Set();
    const arrive = (target) => {
      replay($(BUTTON[target]), 'bump');
      if (arrived.has(target)) return;
      arrived.add(target);
      onLand(target);
    };
    const still = reduceMotion();
    return this.#show((show) => {
      if (print) this.#sendPrint(print, show, () => arrive('bag'));
      for (const [i, thing] of things.entries()) {
        const { kind, count, target } = thing;
        const gain = this.#gain(thing);
        let home = 0; // they don't land in the order they left
        const small = kind === 'xp' || kind === 'pollen';
        const n = still ? 1 : small ? Math.round(MOTES.from + (MOTES.to - MOTES.from) * Math.min(1, count / MOTES.full)) : Math.min(ICONS, count);
        const shape = kind === 'xp' ? 'spark' : kind === 'pollen' ? 'mote' : 'icon';
        for (let k = 0; k < n; k++) {
          const angle = small ? Math.random() * Math.PI * 2 : -Math.PI / 2 + (i - (things.length - 1) / 2) * 0.7 + (k - (n - 1) / 2) * 0.24;
          const far = small ? 26 + Math.random() * 74 : 96;
          const start = small ? from : { x: from.x + (k - (n - 1) / 2) * 8, y: from.y };
          show.left++;
          this.flying.push({
            sprite: spriteOf(shape, thing.icon),
            size: SIZE[shape] * (small ? 0.7 + Math.random() * 0.6 : 1),
            start,
            top: { x: start.x + Math.cos(angle) * far, y: start.y + Math.sin(angle) * far * 0.85 - 18 },
            to: BUTTON[target],
            bend: (Math.random() - 0.5) * (small ? 190 : 70),
            t: still ? OUT_S + HANG_S[1] : -(small ? Math.random() * 0.12 : k * 0.07 + i * 0.05),
            hang: between(HANG_S) + (small ? 0 : k * 0.08),
            trail: [],
            show,
            landed: () => {
              gain(++home / n);
              arrive(target);
            },
          });
        }
      }
    });
  }

  /**
   * The other way: motes of pollen leave the flower, one for each point.
   * @param {{x:number, y:number}[]} points  on screen
   */
  scatter(points) {
    if (reduceMotion() || !points.length) return Promise.resolve();
    const start = middleOf(BUTTON.corner);
    this.speed = 1;
    return this.#show((show) => {
      for (const [i, to] of points.entries()) {
        show.left++;
        this.flying.push({ sprite: spriteOf('mote'), size: SIZE.mote, start, top: start, to, bend: (Math.random() - 0.5) * 160, t: OUT_S - i * 0.025, hang: 0, trail: [], show, landed: () => {} });
      }
    });
  }

  /** You're doing something else: let everything arrive now. */
  land() {
    if (this.busy) this.speed = HURRY;
    this.print?.updatePlaybackRate(HURRY);
  }

  /** Start a show, and tell when all of it has landed. A page that isn't drawn gets no frames: then a timer ends it. */
  #show(fill) {
    const show = { left: 0 };
    const done = new Promise((resolve) => (show.finish = resolve));
    this.shows.add(show);
    fill(show);
    const end = () => {
      clearTimeout(timer);
      if (!this.shows.delete(show)) return;
      const late = this.flying.filter((p) => p.show === show);
      this.flying = this.flying.filter((p) => p.show !== show);
      late.forEach((p) => p.landed());
      this.#readGains();
      show.finish();
    };
    show.landed = () => --show.left <= 0 && end();
    const timer = setTimeout(end, 4000);
    if (this.flying.length && !this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.#draw);
    }
    return done;
  }

  // --- the numbers beside the buttons ---------------------------------------------------------------------

  /** A line with an icon and a number that counts up: returns what to call with how much of it is in (0…1). */
  #gain({ icon, count, target }) {
    const list = this.gains[SIDES[target]];
    clearTimeout(this.reading);
    let line = [...list.children].find((li) => li.dataset.icon === icon);
    if (list.classList.contains('read')) {
      list.replaceChildren(); // the last ones were on their way out
      list.classList.remove('read');
      line = null;
    }
    if (!line) {
      line = Object.assign(document.createElement('li'), { className: 'label', innerHTML: `${svgIcon(icon, { size: 20 })}<b></b>`, hidden: true });
      Object.assign(line.dataset, { icon, sum: 0 });
      list.append(line);
    }
    const sum = +line.dataset.sum;
    line.dataset.sum = sum + count;
    return (part) => {
      line.hidden = false;
      line.lastChild.textContent = `+${Math.round(sum + count * part)}`;
    };
  }

  #readGains() {
    if (this.busy) return;
    this.reading = setTimeout(() => {
      for (const list of Object.values(this.gains)) list.classList.add('read');
      this.reading = setTimeout(() => {
        for (const list of Object.values(this.gains)) {
          list.replaceChildren();
          list.classList.remove('read');
        }
      }, 400);
    }, READ_MS);
  }

  // --- what flies -------------------------------------------------------------------------------------------

  /** The photo you took shrinks into the bag. */
  #sendPrint({ src, rect }, show, arrive) {
    const img = Object.assign(new Image(), { src, alt: '', className: 'flight-print' });
    Object.assign(img.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
    this.layer.append(img);
    const to = middleOf(BUTTON.bag);
    const dx = to.x - rect.left - rect.width / 2;
    const dy = to.y - rect.top - rect.height / 2;
    const small = 26 / rect.width;
    show.left++;
    this.print = img.animate(
      [
        { transform: 'none', easing: 'cubic-bezier(.3, 0, .4, 1)' },
        { transform: `translate(${dx * 0.12}px, ${dy * 0.02 - 14}px) scale(.62) rotate(-5deg)`, offset: 0.34, easing: 'cubic-bezier(.55, 0, .8, .5)' },
        { transform: `translate(${dx}px, ${dy}px) scale(${small}) rotate(14deg)`, opacity: 0.75 },
      ],
      { duration: reduceMotion() ? 1 : 820, fill: 'forwards' }
    );
    const down = () => {
      this.print = null;
      img.remove();
      arrive();
      show.landed();
    };
    this.print.finished.then(down, down);
  }

  #draw = (now) => {
    const { canvas } = this;
    const dt = Math.min(0.05, (now - this.last) / 1000) * this.speed;
    this.last = now;
    const g = canvas.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio);
    const [w, h] = [innerWidth, innerHeight];
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) Object.assign(canvas, { width: w * dpr, height: h * dpr });
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const homes = {};
    const landed = [];
    for (const p of this.flying) {
      p.t += dt;
      if (p.t < 0) continue;
      const to = typeof p.to === 'string' ? (homes[p.to] ??= middleOf(p.to)) : p.to;
      if (p.t >= OUT_S + p.hang + HOME_S) {
        landed.push(p);
        continue;
      }
      this.#place(p, to);
      for (const [i, was] of p.trail.entries()) this.#stamp(g, p, was, 0.1 + 0.07 * i, 0.45 + 0.1 * i);
      this.#stamp(g, p, p, 1, 1);
      p.trail.push({ x: p.x, y: p.y, k: p.k });
      if (p.trail.length > TRAIL) p.trail.shift();
    }
    if (landed.length) {
      this.flying = this.flying.filter((p) => !landed.includes(p));
      for (const p of landed) {
        p.landed();
        p.show.landed();
      }
    }
    this.frame = this.flying.length ? requestAnimationFrame(this.#draw) : null;
    if (!this.frame) g.clearRect(0, 0, w, h);
  };

  /** Where it is now, and how big (k): out in a burst, a moment afloat, then in a bend to its button. */
  #place(p, to) {
    const { start, top } = p;
    if (p.t < OUT_S) {
      const k = easeOut(p.t / OUT_S);
      p.x = start.x + (top.x - start.x) * k;
      p.y = start.y + (top.y - start.y) * k;
      p.k = 0.3 + 0.7 * k;
      return;
    }
    const home = Math.max(0, (p.t - OUT_S - p.hang) / HOME_S);
    const k = easeIn(home);
    const afloat = Math.sin((p.t - OUT_S) * 7 + p.bend) * 3 * (1 - home);
    const dx = to.x - top.x;
    const dy = to.y - top.y;
    const long = Math.hypot(dx, dy) || 1;
    const side = Math.sin(k * Math.PI) * p.bend * 0.5;
    p.x = top.x + dx * k - (dy / long) * side;
    p.y = top.y + dy * k + (dx / long) * side + afloat;
    p.k = 1 - 0.45 * k;
  }

  #stamp(g, p, { x, y, k }, alpha, scale) {
    const size = p.size * k * scale;
    g.globalAlpha = alpha;
    g.drawImage(p.sprite, x - size / 2, y - size / 2, size, size);
  }
}

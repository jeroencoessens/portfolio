// The backdrop of a frame, in layers of simple shapes like a screen-printed poster: a sky with one big sun or moon, hills, what
// grows (or stands) there, the ground, and plants close to the lens. Each layer is a canvas of its own, so the frame can move
// them apart when you tilt it, and put its foil between them.

import { mixHex } from '../colour.js';
import { seeded, TAU } from '../photo/noise.js';
import { FRAME } from './layout.js';

const LOW = FRAME.H + 6;

// top and low: the sky; sun; far and mid: the hills and what stands on them; ground, shade; near: close to the lens.
const DAY = {
  forest: { top: '#0e5a58', low: '#a5dcae', sun: '#fff0b8', far: '#3a917c', mid: '#125049', ground: '#4b9a4f', shade: '#266b45', near: '#08302c' },
  meadow: { top: '#2f9fd6', low: '#ffeeb9', sun: '#fffbe6', far: '#8fd0a0', mid: '#46a262', ground: '#a5d14e', shade: '#6bab3b', near: '#1f6a3a' },
  park: { top: '#2ba6b8', low: '#e7f6c4', sun: '#fffde8', far: '#74c79b', mid: '#24815a', ground: '#86cf58', shade: '#4d9f45', near: '#125240' },
  urban: { top: '#d9574c', low: '#ffd9a0', sun: '#fff5d8', far: '#c9706b', mid: '#6e3a56', ground: '#7fae5e', shade: '#4b7a4d', near: '#2e1d3a' },
  farmland: { top: '#ee8f3f', low: '#ffeaa9', sun: '#fffbe2', far: '#d99a3e', mid: '#8a6a2a', ground: '#ecc24e', shade: '#c48d2f', near: '#573816' },
  beach: { top: '#ff7a66', low: '#ffe0a6', sun: '#fff8dc', far: '#2fa9bd', mid: '#1f8aa6', ground: '#f6dc9c', shade: '#dcb56c', near: '#7a5434' },
  water: { top: '#1d5fae', low: '#b6ecea', sun: '#fdfff0', far: '#4f97b4', mid: '#1d6a8e', ground: '#2fb1cf', shade: '#1b86ae', near: '#083b56' },
  wetland: { top: '#d98f4e', low: '#dff0c0', sun: '#fff8d2', far: '#7cb7a0', mid: '#2f7a6d', ground: '#6bab6c', shade: '#3c7d63', near: '#123f3a' },
  mountain: { top: '#3f6db4', low: '#f3dbe4', sun: '#ffffff', far: '#93a7d3', mid: '#4c639c', ground: '#93b57d', shade: '#5f8a69', near: '#22305a' },
};
const TWILIGHT = { top: '#3d2468', low: '#ff9e6d', sun: '#ffe08a', far: '#8b4a80', mid: '#472b5e', ground: '#6f5f78', shade: '#4a3d5e', near: '#1d1433' };
const NIGHT = { top: '#070f2e', low: '#3a4c96', sun: '#fff6d4', far: '#26376f', mid: '#141f49', ground: '#27506f', shade: '#173450', near: '#050a20' };

/** Behind a white animal the sun is a deep one, or you don't see where the animal ends. */
const DEEP_SUN = { day: '#ff9a45', twilight: '#ff7f50', night: '#eba94a' };

/** The colours of a biome at this time of day. */
export function palette(biome, daylight = 'day') {
  const day = DAY[biome] || DAY.park;
  const other = { twilight: TWILIGHT, night: NIGHT }[daylight];
  const c = other ? Object.fromEntries(Object.keys(day).map((k) => [k, mixHex(day[k], other[k], k === 'ground' || k === 'shade' ? 0.7 : 0.88)])) : day;
  return { ...c, deep: DEEP_SUN[daylight] };
}

function layer(px, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width: FRAME.W * px, height: FRAME.H * px });
  const g = canvas.getContext('2d');
  g.scale(px, px);
  draw(g);
  return canvas;
}

const poly = (g, colour, points) => {
  g.fillStyle = colour;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
};
const disc = (g, colour, x, y, r, ry = r) => {
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, TAU);
  g.fill();
};

/** A row of hills from edge to edge. */
function hills(g, colour, y, rise, rnd, waves = 2) {
  const p = [rnd() * TAU, rnd() * TAU];
  const at = (x) => y - rise * (0.5 + 0.35 * Math.sin((x / 100) * waves * Math.PI + p[0]) + 0.15 * Math.sin((x / 100) * waves * 7 + p[1]));
  g.fillStyle = colour;
  g.beginPath();
  g.moveTo(-10, LOW);
  for (let x = -10; x <= 110; x += 2) g.lineTo(x, at(x));
  g.lineTo(110, LOW);
  g.fill();
  return at;
}

const conifer = (g, c, x, y, s) => {
  for (let i = 0; i < 4; i++) {
    const w = s * (0.12 + i * 0.075);
    poly(g, c, [[x, y - s + i * s * 0.17], [x + w, y - s * 0.62 + i * s * 0.19], [x - w, y - s * 0.62 + i * s * 0.19]]);
  }
  g.fillRect(x - s * 0.03, y - s * 0.1, s * 0.06, s * 0.14);
};
const roundTree = (g, c, x, y, s) => {
  g.fillStyle = c;
  g.fillRect(x - s * 0.04, y - s * 0.5, s * 0.08, s * 0.55);
  disc(g, c, x, y - s * 0.68, s * 0.3, s * 0.34);
  disc(g, c, x - s * 0.2, y - s * 0.52, s * 0.2);
  disc(g, c, x + s * 0.21, y - s * 0.55, s * 0.2);
};
const reed = (g, c, head, x, y, s, lean) => {
  g.strokeStyle = c;
  g.lineWidth = s * 0.028;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x, y - s * 0.6, x + lean, y - s);
  g.stroke();
  if (head) disc(g, head, x + lean * 0.86, y - s * 0.93, s * 0.032, s * 0.11);
};
/** A blade of grass, or a long leaf. */
const blade = (g, c, x, y, s, lean, w = 0.09) => {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x - s * w, y);
  g.quadraticCurveTo(x - s * w * 0.4, y - s * 0.55, x + lean, y - s);
  g.quadraticCurveTo(x + s * w * 1.3, y - s * 0.5, x + s * w, y);
  g.fill();
};

/** What stands on the horizon of each biome: (canvas, colours, height of the hill at x, random numbers). */
const STANDS = {
  forest: (g, c, at, r) => {
    for (let x = -4; x < 104; x += 5 + r() * 5) (r() < 0.72 ? conifer : roundTree)(g, r() < 0.5 ? c.mid : mixHex(c.mid, c.far, 0.35), x, at(x) + 4, 24 + r() * 26);
  },
  park: (g, c, at, r) => {
    for (let x = 2; x < 100; x += 11 + r() * 12) roundTree(g, r() < 0.5 ? c.mid : mixHex(c.mid, c.far, 0.4), x, at(x) + 3, 17 + r() * 15);
  },
  meadow: (g, c, at, r) => {
    for (let i = 0; i < 5; i++) roundTree(g, mixHex(c.mid, c.far, 0.3), 5 + r() * 90, 79 + r() * 3, 8 + r() * 6);
  },
  urban: (g, c, at, r) => {
    for (let x = -3; x < 102; ) {
      const w = 9 + r() * 9;
      const h = 14 + r() * 30;
      const y = 86 - h;
      g.fillStyle = r() < 0.5 ? c.mid : mixHex(c.mid, c.far, 0.45);
      g.fillRect(x, y, w, h + 20);
      if (r() < 0.5) poly(g, g.fillStyle, [[x, y + 0.1], [x + w / 2, y - 5], [x + w, y + 0.1]]);
      g.fillStyle = c.sun;
      for (let wy = y + 3; wy < 82; wy += 4.4) for (let wx = x + 1.8; wx < x + w - 2; wx += 3.2) if (r() < 0.42) g.fillRect(wx, wy, 1.4, 2);
      x += w + 0.6;
    }
  },
  farmland: (g, c, at, r) => {
    for (let x = -2; x < 104; x += 5) disc(g, c.mid, x, 81, 3.5 + r() * 2.5, 3 + r() * 2);
    for (let i = 0; i < 3; i++) roundTree(g, c.mid, 10 + r() * 80, 82, 15 + r() * 10);
  },
  beach: (g, c, at, r) => {
    g.fillStyle = c.far;
    g.fillRect(0, 74, 100, 40);
    g.fillStyle = c.mid;
    for (let i = 0; i < 16; i++) g.fillRect(r() * 90, 75 + r() * 14, 8 + r() * 18, 0.7);
    g.fillStyle = c.sun;
    for (let i = 0; i < 9; i++) g.fillRect(44 + r() * 14 - i * 0.6, 75.5 + i * 1.6, 9 + r() * 8, 0.7);
  },
  water: (g, c, at, r) => {
    for (let x = -4; x < 104; x += 6 + r() * 7) (r() < 0.5 ? conifer : roundTree)(g, mixHex(c.mid, c.far, 0.25), x, 80, 10 + r() * 12);
  },
  wetland: (g, c, at, r) => {
    for (let i = 0; i < 46; i++) reed(g, r() < 0.5 ? c.mid : mixHex(c.mid, c.far, 0.4), r() < 0.45 ? c.near : null, r() * 104 - 2, 92, 20 + r() * 26, (r() - 0.5) * 7);
  },
  mountain: (g, c, at, r) => {
    for (const [x, y, w] of [[22, 34, 40], [74, 27, 46], [48, 46, 34]]) {
      const colour = mixHex(c.mid, c.far, r() * 0.5);
      poly(g, colour, [[x - w, 90], [x, y], [x + w, 90]]);
      poly(g, mixHex(colour, c.near, 0.35), [[x, y], [x + w, 90], [x + w * 0.18, 90], [x - w * 0.04, y + 30]]);
      poly(g, '#ffffff', [[x, y], [x + w * 0.2, y + 11.5], [x + w * 0.1, y + 10], [x + w * 0.03, y + 16], [x - w * 0.06, y + 10.5], [x - w * 0.19, y + 12]]);
    }
    for (let x = -2; x < 104; x += 6 + r() * 6) conifer(g, mixHex(c.near, c.mid, 0.4), x, 88, 11 + r() * 9);
  },
};

/**
 * The layers of a backdrop, far to near.
 * @param {{biome:string, daylight?:string, seed:number, foot:number, wide:number, flies?:boolean, white?:boolean}} o
 *   foot: how low the animal stands; wide: how wide it is, for its shadow (frame units); flies: its shadow lies further down;
 *   white: it's a white one
 * @returns {{sky:HTMLCanvasElement, land:HTMLCanvasElement, near:HTMLCanvasElement}}
 */
export function backdrop({ biome, daylight = 'day', seed, foot, wide, flies = false, white = false }) {
  const colours = palette(biome, daylight);
  const c = { ...colours, sun: white ? colours.deep : colours.sun };
  const rnd = seeded(seed);
  const night = daylight === 'night';
  const sun = { x: 50 + (rnd() - 0.5) * 16, y: 43, r: night ? 20 : 26 };

  const sky = layer(4, (g) => {
    const fade = g.createLinearGradient(0, 0, 0, 88);
    fade.addColorStop(0, c.top);
    fade.addColorStop(1, c.low);
    g.fillStyle = fade;
    g.fillRect(0, 0, 100, LOW);
    if (night) for (let i = 0; i < 70; i++) disc(g, `rgba(255,255,255,${0.35 + rnd() * 0.65})`, rnd() * 100, rnd() * 80, 0.2 + rnd() * 0.45);
    for (let i = 3; i >= 1; i--) disc(g, `${c.sun}${['', '55', '33', '1f'][i]}`, sun.x, sun.y, sun.r + i * 6);
    disc(g, c.sun, sun.x, sun.y, sun.r);
    if (night) return;
    g.fillStyle = 'rgba(255,255,255,0.72)';
    for (let i = 0; i < 3; i++) {
      const [x, y, s] = [rnd() * 96, 10 + rnd() * 30, 7 + rnd() * 8];
      g.beginPath();
      g.roundRect(x - s, y, s * 2, s * 0.32, s * 0.16);
      g.roundRect(x - s * 0.55, y - s * 0.25, s * 1.25, s * 0.4, s * 0.2);
      g.fill();
    }
  });

  const land = layer(FRAME.PX, (g) => {
    if (biome !== 'mountain' && biome !== 'beach') hills(g, c.far, 80, biome === 'urban' || biome === 'farmland' ? 8 : 18, rnd, 1.6);
    const at = biome === 'forest' || biome === 'park' ? hills(g, mixHex(c.far, c.mid, 0.5), 85, 9, rnd, 1.2) : () => 86;
    (STANDS[biome] || STANDS.park)(g, c, at, rnd);
    // The ground: a low rise the animal stands on, with its shadow.
    const feet = flies ? 97 : foot;
    const top = Math.min(feet - 7, 90);
    g.fillStyle = c.ground;
    g.beginPath();
    g.ellipse(50, top + 66, 104, 66, 0, 0, TAU);
    g.fill();
    if (biome === 'farmland') for (let i = -6; i <= 6; i++) poly(g, c.shade, [[50 + i * 5.5, top], [50 + i * 5.5 + 0.9, top], [50 + i * 17 + 4, LOW], [50 + i * 17, LOW]]);
    else if (biome === 'water') {
      g.fillStyle = c.shade;
      for (let i = 0; i < 30; i++) g.fillRect(rnd() * 100 - 8, top + 3 + rnd() * 34, 8 + rnd() * 20, 0.8);
    } else for (let i = 0; i < 46; i++) blade(g, c.shade, rnd() * 100, top + 6 + rnd() * 32, 2.2 + rnd() * 3, (rnd() - 0.5) * 2, 0.16);
    const spot = g.createRadialGradient(0, 0, 1, 0, 0, wide * 0.52);
    const dark = flies ? 0.26 : 0.5;
    spot.addColorStop(0, `rgba(0,10,20,${dark})`);
    spot.addColorStop(0.55, `rgba(0,10,20,${dark * 0.55})`);
    spot.addColorStop(1, 'rgba(0,10,20,0)');
    g.save();
    g.translate(50, feet - 2.5);
    g.scale(1, 0.16);
    g.fillStyle = spot;
    g.fillRect(-60, -60, 120, 120);
    g.restore();
  });

  // So close to the lens that it's out of focus: a small picture, stretched.
  const near = layer(1.6, (g) => {
    for (const side of [-1, 1]) {
      const edge = side < 0 ? 9 : 91;
      for (let i = 0; i < 8; i++) {
        const x = edge - side * rnd() * 22;
        const s = 15 + rnd() * 24 - Math.abs(x - edge) * 0.5;
        if (biome === 'wetland' || biome === 'water' || biome === 'beach') reed(g, i % 2 ? c.near : mixHex(c.near, c.mid, 0.4), biome === 'beach' ? null : c.near, x, LOW, s * 1.5, -side * (2 + rnd() * 6));
        blade(g, i % 3 ? c.near : mixHex(c.near, c.mid, 0.45), x, LOW + 1, s, -side * (2 + rnd() * 9), 0.11);
      }
    }
  });
  return { sky, land, near };
}

// The photo scene's layered backdrop (presentation only, no game rule): a port of the Unity app's
// Rendering/Photo (PhotoBackdropStyle, PhotoLayout, PhotoGround, PhotoLandscape, PhotoWater,
// PhotoScenery, PhotoWeather). render/viewfinder.js owns the camera, the sky and the animal; this
// file draws everything around them, in the mood of a catching screen (bright, friendly) while
// staying in step with the map:
//   • the ground: one wide disc painted through its vertex colours (grass patches, leaf litter, a
//     park's mowing stripes and gravel path, meadow flowers, crop rows, scree, paving, sand, a shore)
//   • the far landscape: rolling hills, a mountain range (snow caps in the mountains and in winter),
//     or a town edge on the urban edge (its windows lit at night)
//   • water: a pond (wetland), a lake (water) or the sea (beach), with foam at the shore, ice in snow
//   • scenery: grass tufts, flowers, pebbles and mushrooms close by (low, never hiding the animal),
//     bushes, reeds, ferns, logs, boulders, hedges, a fence, hay and a barn, a near tree line and a
//     denser far one, by biome; by season blossom, autumn crowns, bare winter branches, snowy pines
//   • weather: rain or snow falling in front of the lens, storm flashes (fog and haze: the viewfinder)
//   • daylight: everything pulled toward the map's night ink at night and twilight.
// Light for phone WebGL: every mesh is built ONCE (fixed internal seeds); an open only rewrites
// vertex colours, a few vertex positions (the water) and instance matrices/colours from the spawn's
// seed. Each scenery kind is one InstancedMesh with two colours per instance (a vertex attribute
// picks the main or the second colour, so a tree's crown and trunk are one draw). Nothing is
// allocated per frame. Positions are in reference metres around the subject (PhotoLayout), scaled
// so the camera's opening distance is 12 reference metres: a beetle and a deer get the same picture.

import * as THREE from 'three';
import { toon } from './toon.js';

const TAU = Math.PI * 2;
const NIGHT_INK = '#101c33';

// --- colours: sRGB triples 0…1 (lerped like the Unity app), written to the GPU as linear --------

const HEX = new Map();
/** '#rrggbb' → [r, g, b] (cached, shared: never mutate the result). */
function hex(h) {
  let c = HEX.get(h);
  if (!c) {
    const n = parseInt(h.slice(1), 16);
    c = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    HEX.set(h, c);
  }
  return c;
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
/** A colour pushed away from its grey by k (k > 1: richer). */
function vivid(c, k) {
  const g = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
  return c.map((v) => Math.min(1, Math.max(0, g + (v - g) * k)));
}
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** Write an sRGB colour (channels may go over 1: a lit window glows) as linear into a float array. */
function writeLinear(arr, i, r, g, b) {
  const glow = Math.max(1, r, g, b);
  arr[i] = toLinear(Math.max(0, r / glow)) * glow;
  arr[i + 1] = toLinear(Math.max(0, g / glow)) * glow;
  arr[i + 2] = toLinear(Math.max(0, b / glow)) * glow;
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const repeat = (x, n) => x - Math.floor(x / n) * n;

/** Seeded random (the Unity app's PhotoRandom, the viewfinder's `seeded`): the same scene for the same spawn. */
function seeded(seed) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Smooth 2D gradient noise, about 0…1 (like Unity's Mathf.PerlinNoise). Used once, when meshes are built. */
const perlin = (() => {
  const rnd = seeded(1234);
  const p = new Uint8Array(512);
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const grad = (h, x, y) => ((h & 1 ? -x : x) + (h & 2 ? -y : y)) * (h & 4 ? 0.5 : 1);
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    const u = fade(x);
    const v = fade(y);
    const a = p[X] + Y;
    const b = p[X + 1] + Y;
    const n = (1 - v) * ((1 - u) * grad(p[a], x, y) + u * grad(p[b], x - 1, y)) + v * ((1 - u) * grad(p[a + 1], x, y - 1) + u * grad(p[b + 1], x - 1, y - 1));
    return Math.min(1, Math.max(0, 0.5 + n * 0.75));
  };
})();

// --- the style: colours and choices for one open (PhotoBackdropStyle.cs) -----------------------

const GRASS = {
  spring: ['#93dc5c', '#5cb846', '#b9d870'],
  summer: ['#86d150', '#4a9e38', '#b8cc5c'],
  autumn: ['#b4c45a', '#8a9a3e', '#d1b45e'],
  winter: ['#9db57c', '#6e8c58', '#b6b585'],
  frost: ['#d3e6da', '#a3c4b4', '#e2ebe3'],
  snow: ['#f7fbfe', '#dde8f1', '#eef4f8'],
  lush: ['#72d85a', '#2fa34a', '#a9d85c'],
};
const CROWNS = {
  spring: ['#7fd055', '#98dc62', '#6cc04c', '#a9e070'],
  summer: ['#4f9e3c', '#5cb046', '#3f8a35', '#6abb4e'],
  autumn: ['#e8892c', '#d4502a', '#efb53a', '#b9652a', '#9aa040', '#e06a2e'],
  winter: ['#6f8a52', '#5f7a48'],
  lush: ['#2fa04a', '#3fb85a', '#1f8a45', '#4cc860'],
};
const FLOWERS = {
  spring: ['#ffffff', '#ffe14d', '#f7a8c8', '#b48cff', '#ffd1e6'],
  summer: ['#ff5a5a', '#ffd23f', '#ffffff', '#b48cff', '#ff9a3c', '#ff7eb6'],
  autumn: ['#e8b23a', '#b48cff', '#ffffff'],
  winter: ['#ffffff'],
  lush: ['#ff4f7b', '#ffd23f', '#ff8a2a', '#ffffff', '#c86bff'],
};
const BUILDINGS = ['#f1e4cf', '#e8d3c0', '#d9e2e8', '#f3d9b8', '#cfd8cd', '#e9c9b6'];
const BIOME_BLOOM = { meadow: 1.4, park: 1.1, farmland: 0.7, forest: 0.45, wetland: 0.6, mountain: 0.8, urban: 0.7, beach: 0.3 };
const HORIZON_M = { fog: 95, storm: 300, rain: 380, snow: 360, cloudy: 700 };
const SUN_STRENGTH = { fog: 0.7, storm: 0.55, rain: 0.65, snow: 0.75, cloudy: 0.8 };

/**
 * The backdrop's look from the biome and the world now.
 * @param {{biome?:string, season?:string, zone?:string, daylight?:string, night?:boolean, weather?:string,
 *          snowy?:boolean, frosty?:boolean, sky:string, horizon:string, water?:string}} env
 */
export function backdropStyle(env) {
  const season = env.season || 'summer';
  const tropical = env.zone === 'tropical';
  const snowy = !!env.snowy;
  const frosty = !snowy && !!env.frosty;
  const weather = env.weather || 'clear';
  const daylight = env.daylight || (env.night ? 'night' : 'day');
  const wet = weather === 'rain' || weather === 'storm';
  const biome = env.biome || 'park';
  const s = { biome, season, snowy, frosty, tropical, weather, wet, night: daylight === 'night', twilight: daylight === 'twilight' };
  const key = tropical ? 'lush' : snowy ? 'snow' : frosty ? 'frost' : season;

  const [gl, gd, gdry] = (GRASS[key] || GRASS.summer).map(hex);
  let light = gl;
  let dark = gd;
  switch (biome) {
    case 'forest':
      light = mix(light, dark, 0.3);
      dark = mix(dark, hex('#2f6a2e'), 0.25);
      break;
    case 'meadow':
      light = mix(light, hex('#c8d85a'), snowy ? 0 : 0.18);
      break;
    case 'wetland':
      light = mix(light, hex('#5fb59a'), snowy ? 0 : 0.25);
      dark = mix(dark, hex('#3c7d6a'), snowy ? 0 : 0.3);
      break;
    case 'mountain':
      light = mix(light, hex('#a7aa92'), snowy ? 0.1 : 0.35);
      dark = mix(dark, hex('#77806a'), snowy ? 0.1 : 0.35);
      break;
    case 'urban':
      light = mix(light, hex('#8fbf73'), snowy ? 0 : 0.2);
      break;
  }
  Object.assign(s, {
    grassLight: light,
    grassDark: dark,
    grassDry: gdry,
    soil: hex(snowy ? '#e6edf2' : wet ? '#7a6448' : '#a58a5e'),
    litter: hex(snowy ? '#edf2f6' : season === 'autumn' ? '#c9762f' : '#8c7048'),
    sand: hex(snowy ? '#eef1f2' : '#f2dfa4'),
    sandDark: hex(snowy ? '#dfe6ea' : wet ? '#c9ad78' : '#dcc283'),
    paving: hex(snowy ? '#e4ebf1' : '#cfcabe'),
    gravel: hex(snowy ? '#e8eef2' : wet ? '#c9b88e' : '#e6d6aa'),
    crop: hex(snowy ? '#f1f5f8' : tropical ? '#86d257' : { spring: '#9ad85a', summer: '#e8c65a', autumn: '#cfa24e' }[season] || '#a88e68'),
    cropDark: hex(snowy ? '#dfe8ee' : season === 'summer' ? '#c9a443' : '#8c6e4a'),
  });
  // Water: the map's (it freezes pale with snow).
  s.water = vivid(hex(env.water || '#3fb6ec'), 1.1);
  s.waterDeep = mix(s.water, hex(snowy ? '#9fc9de' : '#1c6fae'), snowy ? 0.3 : 0.45);
  s.foam = hex(snowy ? '#f4f9fc' : '#f2fbff');

  // Trees and plants.
  s.bareTrees = !tropical && (season === 'winter' || snowy);
  s.crowns = (CROWNS[tropical ? 'lush' : season] || CROWNS.summer).map(hex);
  if (frosty) s.crowns = s.crowns.map((c) => mix(c, hex('#dfeee8'), 0.4));
  s.blossom = season === 'spring' && !tropical && !snowy ? ['#f9c4d8', '#ffffff', '#f4a6c4'].map(hex) : null;
  s.conifer = hex(snowy ? '#e2ebf1' : frosty ? '#5f8d76' : season === 'winter' ? '#2c5f42' : '#2f7046');
  s.trunk = hex(snowy ? '#6b5644' : '#7a5a3c');
  s.bush = snowy ? hex('#e9f0f5') : mix(dark, hex('#2f6b3a'), 0.35);
  s.reed = hex(snowy ? '#d9d2b8' : season === 'autumn' || season === 'winter' ? '#c9b46a' : '#8fbf5a');
  s.reedHead = hex('#7a4f2e');
  s.rock = hex(snowy ? '#d8dee3' : '#a9a497');
  s.lilyPad = hex(snowy ? '#e3ecf2' : '#4fa64a');
  s.hay = hex('#e2c069');
  s.fence = hex('#8a6a48');
  s.flowers = snowy ? [] : (FLOWERS[tropical ? 'lush' : season] || FLOWERS.summer).map(hex);
  const bloom = snowy ? 0 : tropical ? 0.8 : { spring: 0.85, summer: 0.75, autumn: 0.25 }[season] ?? 0.05;
  s.flowerDensity = Math.min(1, bloom * (BIOME_BLOOM[biome] ?? 0.6));
  s.buildings = BUILDINGS.map(hex);
  s.roof = hex(snowy ? '#f3f7fa' : '#b8705a');

  // The far landscape: hills in the biome's greens (or rock), hazy toward the horizon.
  s.hillNear = biome === 'mountain' ? mix(dark, hex('#7d8a78'), 0.4) : biome === 'beach' ? mix(light, hex('#c9c27a'), 0.3) : biome === 'farmland' ? mix(light, s.crop, 0.35) : mix(dark, light, 0.35);
  s.hillFar = mix(dark, hex('#5f86a8'), 0.45);
  s.mountainRock = hex('#8f96a3');
  s.mountainSnow = hex('#f6f9fc');
  s.snowCaps = biome === 'mountain' || snowy || season === 'winter';
  s.waterKind = { water: 'lake', beach: 'sea', wetland: 'pond' }[biome] || null;

  // Wet ground reads a little darker (the map does the same), then night and twilight pull
  // everything toward the map's night ink.
  if (wet) {
    const ink = hex('#25323a');
    for (const k of ['grassLight', 'grassDark', 'grassDry']) s[k] = mix(s[k], ink, 0.12);
    s.soil = mix(s.soil, ink, 0.1);
  }
  const night = daylight === 'night' ? 0.45 : daylight === 'twilight' ? 0.2 : 0;
  if (night > 0) {
    const ink = hex(NIGHT_INK);
    const D = (c) => mix(c, ink, night);
    for (const k of ['grassLight', 'grassDark', 'grassDry', 'soil', 'litter', 'sand', 'sandDark', 'paving', 'gravel', 'crop', 'cropDark', 'water', 'waterDeep', 'foam', 'conifer', 'trunk', 'bush', 'reed', 'reedHead', 'rock', 'lilyPad', 'hay', 'fence', 'roof', 'hillNear', 'hillFar', 'mountainRock', 'mountainSnow'])
      s[k] = D(s[k]);
    s.crowns = s.crowns.map(D);
    if (s.blossom) s.blossom = s.blossom.map(D);
    s.flowers = s.flowers.map((c) => mix(c, ink, night * 0.8));
    s.buildings = s.buildings.map(D);
  }

  // The sky: the map's, a little deeper at the zenith on a clear day (the catching-screen blue).
  s.sky = env.sky;
  s.horizon = env.horizon;
  if (daylight === 'day' && weather === 'clear') s.sky = '#' + new THREE.Color(env.sky).lerp(new THREE.Color('#2f95ee'), 0.5).getHexString();
  else if (daylight === 'day' && weather === 'cloudy') s.sky = '#' + new THREE.Color(env.sky).lerp(new THREE.Color('#6fa6d6'), 0.35).getHexString();
  s.skyFromDeg = daylight === 'day' ? (weather === 'clear' || weather === 'cloudy' ? 15 : 20) : daylight === 'twilight' ? 21 : 24;
  s.horizonRgb = hex(s.horizon);
  s.raining = wet;
  s.snowing = weather === 'snow';
  s.storm = weather === 'storm';
  s.horizonM = (HORIZON_M[weather] ?? 820) * (biome === 'mountain' && weather !== 'fog' ? 1.25 : 1); // clear mountain air
  s.sunStrength = SUN_STRENGTH[weather] ?? 1;
  return s;
}

// --- the layout: where things go for one open (PhotoLayout.cs) -----------------------------------

class Layout {
  /** @param {object} s the style; o: {scale, subjectRadius (scene m), clearRadius (ref m), aquatic, swimmer, seed} */
  constructor(s, o) {
    const r = seeded(o.seed + 31);
    this.scale = Math.max(0.05, o.scale);
    this.seed = o.seed >>> 0;
    this.water = s.waterKind;
    this.subjectRadius = Math.min(4, Math.max(0.6, o.subjectRadius / this.scale));
    this.clearRadius = o.clearRadius;
    const a = r() * TAU;
    this.shore = [Math.cos(a), Math.sin(a)];
    const [dx, dz] = this.shore;
    this.waterCentre = [0, 0];
    this.waterRadius = 0;
    this.shoreDistance = 0;
    if (this.water === 'lake') {
      this.waterRadius = 72; // aquatic animals 14 m out from one shore; others on the bank, the water just in front
      const k = o.aquatic ? -(this.waterRadius - 14) : this.waterRadius + 4;
      this.waterCentre = [dx * k, dz * k];
    } else if (this.water === 'pond') {
      this.waterRadius = 15 + r() * 6;
      const k = o.aquatic ? -(this.waterRadius - 6) : this.waterRadius + 4 + r() * 4;
      this.waterCentre = [dx * k, dz * k];
    } else if (this.water === 'sea') {
      this.shoreDistance = o.swimmer ? -6 : 5 + r() * 4; // fish swim in it, the rest stand on the beach
    }
    const p = r() * TAU;
    this.pathRadius = 26 + r() * 14;
    const pd = this.pathRadius + 5 + r() * 6; // the park path passes 5–11 m away
    this.pathCentre = [Math.cos(p) * pd, Math.sin(p) * pd];
    const rows = r() * Math.PI;
    this.rows = [Math.cos(rows), Math.sin(rows)];
    this.hillTurn = r() * TAU;
    this.mountainTurn = r() * TAU;
  }

  /** How far a point (reference metres) is from the water: positive on land, negative in the water. */
  land(x, z) {
    if (this.water === 'pond' || this.water === 'lake') return Math.hypot(x - this.waterCentre[0], z - this.waterCentre[1]) - this.waterRadius - this.wobble(x, z);
    if (this.water === 'sea') {
      const along = -x * this.shore[1] + z * this.shore[0];
      return this.seaShore(along) - (x * this.shore[0] + z * this.shore[1]);
    }
    return 1e6;
  }

  wobble(x, z) {
    return this.#wave(Math.atan2(z - this.waterCentre[1], x - this.waterCentre[0]), 1);
  }

  seaShore(along) {
    return this.shoreDistance + this.#wave(along * 0.05, 0.6);
  }

  #wave(a, k) {
    return (Math.sin(a * 3 + (this.seed % 7)) * 1.6 + Math.sin(a * 7 + (this.seed % 11)) * 0.7) * k;
  }

  path(x, z) {
    return Math.abs(Math.hypot(x - this.pathCentre[0], z - this.pathCentre[1]) - this.pathRadius);
  }
}

// --- meshes built once ---------------------------------------------------------------------------

/** A shape for a scenery kind: a geometry, its colour slot (1 main, 0 second) and a shade by height (0…1 of the part). */
function part(geo, slot, shade) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeBoundingBox();
  const bb = g.boundingBox;
  const pos = g.attributes.position.array;
  const n = pos.length / 3;
  const col = new Float32Array(n * 3);
  const sl = new Float32Array(n).fill(slot);
  const span = bb.max.y - bb.min.y;
  for (let i = 0; i < n; i++) {
    const k = shade(span > 1e-4 ? (pos[i * 3 + 1] - bb.min.y) / span : 1);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
  }
  return { pos, col, sl };
}

/** Merge parts into one geometry, with face normals (each triangle has its own vertices: flat shading). */
function combine(...parts) {
  const total = parts.reduce((t, p) => t + p.sl.length, 0);
  const pos = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  const sl = new Float32Array(total);
  let at = 0;
  for (const p of parts) {
    pos.set(p.pos, at * 3);
    col.set(p.col, at * 3);
    sl.set(p.sl, at);
    at += p.sl.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('slot', new THREE.BufferAttribute(sl, 1));
  g.computeVertexNormals();
  return g;
}

/** Several geometries as one (before part()). */
function merge(geos) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const total = parts.reduce((t, g) => t + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3);
  let at = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, at);
    at += g.attributes.position.array.length;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return out;
}

const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const cone = (r, h, seg) => new THREE.ConeGeometry(r, h, seg);
const cyl = (top, bottom, h, seg) => new THREE.CylinderGeometry(top, bottom, h, seg);
const crownShade = (h) => 0.8 + 0.2 * h; // darker underneath

function treeGeo(detail) {
  return combine(
    part(cyl(0.16, 0.26, 2.8, 7).translate(0, 1.4, 0), 0, (h) => 0.85 + 0.15 * h),
    part(merge([ico(1.75, detail).scale(1, 0.92, 1).translate(0, 3.9, 0), ico(1.15, detail).translate(0.95, 3.2, 0.35), ico(1.05, detail).translate(-0.85, 3.35, -0.45)]), 1, crownShade)
  );
}

// Three tiers of needles on a short trunk; a snowy one has white caps (its second colour).
function pineGeo(seg, snowy = false) {
  const tiers = merge([cone(1.55, 2.3, seg).translate(0, 2.15, 0), cone(1.2, 2.0, seg).translate(0, 3.2, 0), cone(0.85, 1.7, seg).translate(0, 4.15, 0)]);
  const trunk = cyl(0.12, 0.2, 1.3, 6).translate(0, 0.65, 0);
  if (!snowy) return combine(part(trunk, 0, () => 0.9), part(tiers, 1, (h) => 0.78 + 0.22 * h));
  const caps = merge([cone(1.1, 1.25, seg).translate(0, 2.92, 0), cone(0.86, 1.1, seg).translate(0, 3.85, 0), cone(0.6, 0.95, seg).translate(0, 4.72, 0)]);
  return combine(part(trunk, 1, () => 0.55), part(tiers, 1, (h) => 0.78 + 0.22 * h), part(caps, 0, (h) => 0.93 + 0.07 * h));
}

function bareGeo() {
  const rnd = seeded(3);
  const parts = [cyl(0.12, 0.24, 3.4, 6).translate(0, 1.7, 0)];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + rnd() * 0.5;
    const y = 1.9 + rnd() * 1.3;
    const len = 1.2 + rnd() * 0.8;
    parts.push(cyl(0.03, 0.08, len, 5).translate(0, len / 2, 0).rotateZ(-0.75 - rnd() * 0.35).rotateY(a).translate(0, y, 0));
  }
  return combine(part(merge(parts), 0, (h) => 0.85 + 0.15 * h));
}

function palmGeo() {
  const trunk = [];
  for (let i = 0; i < 4; i++) trunk.push(cyl(0.17, 0.21, 1.3, 6).translate(0.036 * i * i, 0.65 + i * 1.25, 0));
  const leaves = [];
  for (let i = 0; i < 7; i++) leaves.push(cone(0.32, 2.6, 4).scale(1, 1, 0.25).translate(0, 1.3, 0).rotateZ(-1.9).rotateY((i / 7) * TAU).translate(0.5, 5.1, 0));
  return combine(part(merge(trunk), 0, (h) => 0.85 + 0.15 * h), part(merge(leaves), 1, (h) => 0.8 + 0.2 * h));
}

const bushGeo = () => combine(part(merge([ico(0.9, 1).translate(0, 0.62, 0), ico(0.66, 1).translate(0.62, 0.45, 0.2), ico(0.6, 1).translate(-0.55, 0.42, -0.28)]), 1, (h) => 0.78 + 0.22 * h));

function grassGeo() {
  const rnd = seeded(5);
  const blades = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + rnd();
    const h = 0.35 + rnd() * 0.25;
    blades.push(cone(0.035, h, 3).translate(0, h / 2, 0).rotateZ(0.15 + rnd() * 0.35).rotateY(a).translate(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05));
  }
  return combine(part(merge(blades), 1, (h) => 0.7 + 0.3 * h));
}

function flowerGeo() {
  const rnd = seeded(9);
  const stems = [];
  const heads = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + rnd();
    const x = Math.cos(a) * 0.09;
    const z = Math.sin(a) * 0.09;
    const h = 0.24 + rnd() * 0.14;
    stems.push(cyl(0.012, 0.014, h, 3).translate(x, h / 2, z));
    heads.push(ico(0.065).scale(1, 0.6, 1).translate(x, h + 0.02, z));
  }
  return combine(part(merge(stems), 0, () => 1), part(merge(heads), 1, () => 1));
}

const mushroomGeo = () =>
  combine(part(cyl(0.045, 0.06, 0.2, 6).translate(0, 0.1, 0), 0, () => 1), part(new THREE.SphereGeometry(0.16, 8, 4, 0, TAU, 0, Math.PI / 2).scale(1, 0.75, 1).translate(0, 0.19, 0), 1, (h) => 0.85 + 0.15 * h));

function reedGeo() {
  const rnd = seeded(11);
  const reeds = [];
  const heads = [];
  for (let i = 0; i < 6; i++) {
    const a = rnd() * TAU;
    const d = rnd() * 0.35;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const h = 1.3 + rnd() * 0.7;
    reeds.push(cone(0.03, h, 3).translate(x, h / 2, z));
    if (i < 2) heads.push(cyl(0.038, 0.038, 0.22, 6).translate(x, h * 0.8, z));
  }
  return combine(part(merge(reeds), 1, (h) => 0.75 + 0.25 * h), part(merge(heads), 0, () => 1));
}

function roofGeo() {
  const shape = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]);
  return combine(part(new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5), 1, () => 1));
}

// Scenery kinds: [geometry, capacity]. One InstancedMesh each.
const KINDS = {
  tree: [() => treeGeo(1), 260],
  treeFar: [() => treeGeo(0), 420],
  pine: [() => pineGeo(8), 260],
  pineFar: [() => pineGeo(5), 420],
  pineSnow: [() => pineGeo(8, true), 260],
  pineSnowFar: [() => pineGeo(5, true), 420],
  bare: [bareGeo, 420],
  palm: [palmGeo, 40],
  bush: [bushGeo, 200],
  rock: [() => combine(part(ico(0.8).scale(1, 0.6, 0.9), 1, (y) => 0.9 + 0.1 * y)), 200],
  grass: [grassGeo, 400],
  flower: [flowerGeo, 400],
  mushroom: [mushroomGeo, 60],
  reed: [reedGeo, 260],
  lily: [() => combine(part(cyl(0.36, 0.36, 0.03, 10), 1, () => 1)), 80],
  ripple: [() => combine(part(cyl(0.5, 0.5, 0.01, 10).scale(2.4, 1, 0.1), 1, () => 1)), 120],
  ring: [() => combine(part(new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2), 1, () => 1)), 4],
  box: [() => combine(part(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 1, (y) => 0.92 + 0.08 * y)), 200],
  roof: [roofGeo, 4],
  log: [() => combine(part(cyl(0.5, 0.5, 1, 8), 1, () => 1)), 40],
};

/** The scenery material: toon, one program; the vertex `slot` picks the instance's main or second colour. The
 *  geometry is non-indexed with face normals (combine()), so it's flat-shaded (MeshToonMaterial has no flatShading). */
function sceneryMaterial() {
  const m = toon('#ffffff', { vertexColors: true });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 instanceColor2;\nattribute float slot;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = color.rgb * mix(instanceColor2, instanceColor, slot);');
  };
  m.customProgramCacheKey = () => 'photo-scenery';
  return m;
}

// --- the backdrop ----------------------------------------------------------------------------------

const GROUND_R = 1100; // reference metres to the ground's edge (the haze ends it before that)
const GROUND_RINGS = 96;
const GROUND_SEGMENTS = 120;
const HILL_R = 240;
const MOUNTAIN_R = 450;
const SKYLINE_R = 190;
const WATER_ROWS = 24;
const WATER_COLS = 110;
const SEA_HALF = 1400;
const SEA_REACH = 1400;
const ORBIT_R = 16; // reference metres: the camera walks round the subject about this far out
const DROPS = 600;
const RAIN_BOX = { w: 16, h: 14, near: 1.2, far: 22 };

export class PhotoBackdrop {
  /** @param {THREE.Scene} scene */
  constructor(scene) {
    this.root = new THREE.Group();
    scene.add(this.root);
    this.#buildGround();
    this.#buildLandscape();
    this.#buildWater();
    this.#buildScenery();
    this.#buildWeather(scene);
    this.flash = 0;
  }

  // ---- built once ----

  #buildGround() {
    const n = 1 + GROUND_RINGS * GROUND_SEGMENTS;
    const pos = new Float32Array(n * 3);
    const nrm = new Float32Array(n * 3);
    this.groundNoise = new Float32Array(n * 3);
    let v = 1;
    nrm[1] = 1;
    for (let k = 1; k <= GROUND_RINGS; k++) {
      const u = k / GROUND_RINGS;
      const r = GROUND_R * u * u * u + 0.4 * k; // dense near the subject, sparse toward the horizon
      for (let s = 0; s < GROUND_SEGMENTS; s++, v++) {
        const a = ((s + (k % 2) * 0.5) * TAU) / GROUND_SEGMENTS; // staggered rings: no radial seams
        pos[v * 3] = Math.cos(a) * r;
        pos[v * 3 + 2] = Math.sin(a) * r;
        nrm[v * 3 + 1] = 1;
      }
    }
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3];
      const z = pos[i * 3 + 2];
      this.groundNoise[i * 3] = 0.72 * perlin(x / 10 + 37.1, z / 10 + 11.3) + 0.28 * perlin(x / 3.4 + 3.7, z / 3.4 + 71.9);
      this.groundNoise[i * 3 + 1] = perlin(x / 5.3 + 91.3, z / 5.3 + 5.1);
      this.groundNoise[i * 3 + 2] = perlin(x / 0.9 + 13.7, z / 0.9 + 47.9);
    }
    const idx = [];
    for (let s = 0; s < GROUND_SEGMENTS; s++) idx.push(0, 1 + ((s + 1) % GROUND_SEGMENTS), 1 + s); // counter-clockwise from above
    for (let k = 1; k < GROUND_RINGS; k++) {
      const inner = 1 + (k - 1) * GROUND_SEGMENTS;
      const outer = 1 + k * GROUND_SEGMENTS;
      for (let s = 0; s < GROUND_SEGMENTS; s++) {
        const s1 = (s + 1) % GROUND_SEGMENTS;
        idx.push(inner + s, inner + s1, outer + s1, inner + s, outer + s1, outer + s);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setIndex(idx);
    this.ground = new THREE.Mesh(g, toon('#ffffff', { vertexColors: true }));
    this.ground.frustumCulled = false;
    this.root.add(this.ground);
  }

  #buildLandscape() {
    this.landMat = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
    const rnd = seeded(7);
    this.hills = this.#ring(hillsShape(rnd));
    this.mountains = this.#ring(mountainsShape(rnd));
    this.skyline = this.#ring(skylineShape(rnd));
  }

  #ring({ v, info }) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(v.length), 3));
    g.computeVertexNormals(); // each face has its own vertices: flat shading
    const m = new THREE.Mesh(g, this.landMat);
    m.frustumCulled = false;
    m.userData.info = new Float32Array(info);
    this.root.add(m);
    return m;
  }

  #buildWater() {
    const n = WATER_ROWS * (WATER_COLS + 1);
    const g = new THREE.BufferGeometry();
    const nrm = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) nrm[i * 3 + 1] = 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const idx = [];
    for (let r = 0; r + 1 < WATER_ROWS; r++)
      for (let c = 0; c < WATER_COLS; c++) {
        const a = r * (WATER_COLS + 1) + c;
        const d = a + WATER_COLS + 1;
        idx.push(a, d, a + 1, a + 1, d, d + 1);
      }
    g.setIndex(idx);
    this.waterMesh = new THREE.Mesh(g, toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }));
    this.waterMesh.frustumCulled = false;
    this.waterMesh.visible = false;
    this.root.add(this.waterMesh);
  }

  #buildScenery() {
    const mat = sceneryMaterial();
    this.kinds = {};
    for (const [name, [make, max]] of Object.entries(KINDS)) {
      const m = new THREE.InstancedMesh(make(), mat, max);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
      m.geometry.setAttribute('instanceColor2', new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
      m.count = 0;
      m.visible = false;
      m.frustumCulled = false; // the instances surround the camera
      this.kinds[name] = m;
      this.root.add(m);
    }
    this.obj = new THREE.Object3D();
  }

  #buildWeather(scene) {
    // Quads in a box in front of the camera (its own space: −z forward), two stacked copies that wrap.
    const build = (width, minLen, maxLen) => {
      const rnd = seeded(77);
      const pos = new Float32Array(DROPS * 12);
      const uv = new Float32Array(DROPS * 8);
      const col = new Float32Array(DROPS * 16);
      const idx = [];
      const B = RAIN_BOX;
      for (let i = 0; i < DROPS; i++) {
        const z = B.near + (B.far - B.near) * rnd() ** 0.7;
        const spread = z / B.far; // the box widens with distance, like the view
        const x = (rnd() - 0.5) * B.w * (0.25 + spread);
        const y = (rnd() - 0.5) * B.h;
        const len = minLen + (maxLen - minLen) * rnd();
        const w = width * (0.7 + rnd() * 0.6) * (0.6 + spread);
        pos.set([x - w, y - len / 2, -z, x + w, y - len / 2, -z, x + w, y + len / 2, -z, x - w, y + len / 2, -z], i * 12);
        uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
        const a = 0.5 + rnd() * 0.5;
        for (let k = 0; k < 4; k++) col.set([1, 1, 1, a], i * 16 + k * 4);
        const v = i * 4;
        idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(col, 4));
      g.setIndex(idx);
      return g;
    };
    const tex = (w, h, alpha) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
          img.data[i + 3] = Math.round(255 * Math.min(1, Math.max(0, alpha((x + 0.5) / w, (y + 0.5) / h))));
        }
      g.putImageData(img, 0, 0);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const streak = tex(8, 64, (u, v) => (1 - (Math.abs(u - 0.5) * 2) ** 2) * Math.sin(v * Math.PI));
    const flake = tex(32, 32, (u, v) => 1 - smooth(0.35, 1, Math.hypot(u - 0.5, v - 0.5) * 2));
    const mat = (map) => new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, fog: false });
    this.rain = { geo: build(0.016, 0.7, 1.3), mat: mat(streak) };
    this.snow = { geo: build(0.07, 0.07, 0.07), mat: mat(flake) };
    this.fall = new THREE.Group();
    this.fallUpper = new THREE.Mesh(this.rain.geo, this.rain.mat);
    this.fallLower = new THREE.Mesh(this.rain.geo, this.rain.mat);
    for (const m of [this.fallUpper, this.fallLower]) {
      m.frustumCulled = false;
      m.renderOrder = 5;
      this.fall.add(m);
    }
    this.fall.visible = false;
    scene.add(this.fall);
    this.fallT = 0;
    this.fallY = 0;
  }

  // ---- per open ----

  /**
   * Paint and place the backdrop for this open.
   * @param {object} env  the viewfinder's environment (see backdropStyle)
   * @param {{seed:number, scale:number, subjectRadius:number, clearRadius:number, aquatic:boolean, swimmer:boolean, group?:string}} o
   *   scale: reference metres → scene metres; subjectRadius: scene metres; clearRadius: reference metres
   *   (nothing tall inside it, so nothing stands between the camera and the animal)
   * @returns {object} the style (the viewfinder takes the sky, haze and sun strength from it)
   */
  paint(env, o) {
    const s = backdropStyle(env);
    const l = new Layout(s, o);
    this.s = s;
    this.l = l;
    this.#paintGround(s, l);
    this.#paintLandscape(s, l);
    this.#paintWater(s, l);
    this.#placeScenery(s, l, o.group);
    this.#paintWeather(s);
    return s;
  }

  /** The water's surface height under the subject (scene metres), or 0 on land: the shadow sits on it. */
  get waterUnderSubject() {
    return this.waterMesh.visible && this.l.land(0, 0) < 0 ? this.waterMesh.position.y : 0;
  }

  #paintGround(s, l) {
    const k = l.scale;
    this.ground.scale.set(k, 1, k);
    const pos = this.ground.geometry.attributes.position.array;
    const colAttr = this.ground.geometry.attributes.color;
    const col = colAttr.array;
    const N = this.groundNoise;
    const [rx, rz] = l.rows;
    const flowers = s.flowers;
    const dark = mix(s.grassDark, s.grassLight, 0.15);
    const shore = s.biome === 'beach' || s.biome === 'water' ? mul(s.sandDark, 0.92) : mul(s.soil, 0.92);
    const c = [0, 0, 0];
    const into = (a, b, t) => {
      c[0] = a[0] + (b[0] - a[0]) * t;
      c[1] = a[1] + (b[1] - a[1]) * t;
      c[2] = a[2] + (b[2] - a[2]) * t;
    };
    const toward = (b, t) => into(c, b, t);
    const scale = (f) => {
      c[0] *= f;
      c[1] *= f;
      c[2] *= f;
    };
    const sand = [0, 0, 0];
    const n = col.length / 3;
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3];
      const z = pos[i * 3 + 2];
      const nx = N[i * 3];
      const ny = N[i * 3 + 1];
      const nz = N[i * 3 + 2];
      const r = Math.hypot(x, z);
      into(dark, s.grassLight, smooth(0.3, 0.72, nx));
      toward(s.grassDry, smooth(0.6, 0.8, ny) * 0.5);
      // Close by, lighter and darker speckles, so the ground in front of the lens reads as grass.
      if (r < 40 && !s.snowy) scale(1 + (nz - 0.5) * 0.18 * smooth(40, 8, r));
      const across = x * rx + z * rz;
      const along = x * rz - z * rx;
      switch (s.biome) {
        case 'forest':
          toward(s.litter, smooth(0.56, 0.76, ny) * 0.6);
          break;
        case 'park': {
          if (r < 70 && !s.snowy) scale(repeat(across / 5, 1) < 0.5 ? 1.05 : 0.95); // mowing stripes
          const p = l.path(x, z);
          if (p < 2.4) toward(s.gravel, smooth(2.4, 1.4, p));
          break;
        }
        case 'meadow':
          toward(s.grassDry, smooth(0.5, 0.8, ny) * 0.5);
          if (flowers.length && nz > 1 - 0.09 * s.flowerDensity && r > 3) toward(flowers[Math.floor(ny * 97) % flowers.length], 0.85);
          break;
        case 'farmland':
          if (r > 20) {
            const crop = (Math.floor(along / 34) + 1000) % 3 !== 0;
            if (crop) {
              const row = repeat(across / 2.2, 1);
              const t = row < 0.55 ? 1 : 0.25;
              const f = [s.cropDark[0] + (s.crop[0] - s.cropDark[0]) * t, s.cropDark[1] + (s.crop[1] - s.cropDark[1]) * t, s.cropDark[2] + (s.crop[2] - s.cropDark[2]) * t];
              toward(f, smooth(20, 26, r));
            }
          }
          break;
        case 'mountain':
          toward(s.rock, smooth(0.5, 0.7, ny) * 0.8);
          break;
        case 'urban':
          if (r > 12 && (repeat(across / 14, 1) < 0.12 || repeat(along / 14, 1) < 0.12)) toward(s.paving, 0.85);
          break;
        case 'beach': {
          const t = smooth(0.25, 0.75, nx);
          const rip = 1 + Math.sin(across * 1.7 + ny * 4) * 0.025; // ripples
          for (let j = 0; j < 3; j++) sand[j] = (s.sandDark[j] + (s.sand[j] - s.sandDark[j]) * t) * rip;
          const dune = smooth(30, 60, l.land(x, z)) * smooth(0.45, 0.65, ny);
          const keep = dune * 0.8;
          for (let j = 0; j < 3; j++) c[j] = sand[j] + (c[j] - sand[j]) * keep;
          break;
        }
      }
      // Along any shore: wet sand or mud.
      if (l.water) {
        const d = l.land(x, z);
        if (d < 3.5) toward(shore, smooth(3.5, 0.5, d));
      }
      scale(0.96 + nz * 0.08); // a fine speckle
      writeLinear(col, i * 3, c[0], c[1], c[2]);
    }
    colAttr.needsUpdate = true;
  }

  #paintLandscape(s, l) {
    const k = l.scale;
    const urban = s.biome === 'urban';
    const beach = s.biome === 'beach';
    const mountain = s.biome === 'mountain';
    const H = s.horizonRgb;

    // Hills: rolling, lower on a beach (dunes and a far coast), none in town (the skyline).
    this.hills.visible = !urban;
    const hillH = beach ? 0.5 : s.biome === 'meadow' || s.biome === 'farmland' ? 1.25 : mountain ? 1.8 : s.biome === 'wetland' || s.biome === 'water' ? 0.8 : 1;
    this.hills.scale.set(HILL_R * k, hillH * k, HILL_R * k);
    this.hills.rotation.y = l.hillTurn;
    const hillTop = s.hillNear;
    const hillFoot = mix(s.hillNear, s.grassDark, 0.35);
    const hillHaze = mix(mix(s.hillNear, s.hillFar, 0.4), H, 0.45);
    paintRing(this.hills, (h, id) => {
      let c = mix(hillFoot, hillTop, h);
      if (s.biome === 'farmland' && !s.snowy && id > 0.6) c = mix(c, s.crop, 0.3); // a field here and there
      if (s.snowy) c = mix(s.mountainSnow, hillFoot, 0.15 * (1 - h));
      return mul(mix(c, hillHaze, 0.5), 0.97 + id * 0.06);
    });

    // Mountains: big in the mountains, a far silhouette elsewhere.
    const mh = mountain ? 0.9 : beach ? 0.25 : s.biome === 'forest' ? 0.55 : 0.45;
    this.mountains.scale.set(MOUNTAIN_R * k, mh * k, MOUNTAIN_R * k);
    this.mountains.rotation.y = l.mountainTurn;
    const rock = mix(s.mountainRock, s.hillFar, mountain ? 0.25 : 0.55);
    const haze = mix(rock, H, mountain ? 0.3 : 0.55);
    const snowLine = mountain ? 0.55 : 0.7;
    const snow = mix(s.mountainSnow, H, mountain ? 0.12 : 0.35);
    const foot = mix(s.hillFar, rock, 0.5);
    paintRing(this.mountains, (h, id) => {
      let c = mix(foot, rock, h);
      if ((s.snowCaps || s.snowy) && h > snowLine - id * 0.08) c = snow;
      return mul(mix(c, haze, 0.35 + 0.2 * (1 - h)), 0.95 + id * 0.1);
    });

    // Town: houses and blocks on the urban edge (windows lit at night: brighter than white, so they glow).
    this.skyline.visible = urban;
    if (urban) {
      this.skyline.scale.set(SKYLINE_R * k, k, SKYLINE_R * k);
      this.skyline.rotation.y = l.hillTurn;
      const walls = s.buildings;
      const glass = mix(hex('#a9cbe0'), H, 0.3);
      const lit = [3.4, 0.78 * 3.4, 0.42 * 3.4];
      const unlit = mix(s.buildings[0], hex(NIGHT_INK), 0.5);
      paintRing(this.skyline, (h, id, partId) => {
        if (partId > 1.5) {
          if (!s.night) return mix(glass, walls[Math.floor(id * 997) % walls.length], 0.25);
          return (id * 13) % 1 < 0.55 ? lit : unlit; // most windows lit
        }
        const c = partId > 0.5 ? s.roof : walls[Math.floor(id * 997) % walls.length];
        return mix(c, H, s.night ? 0.1 : 0.25);
      });
    }
  }

  #paintWater(s, l) {
    const m = this.waterMesh;
    m.visible = !!l.water;
    if (!l.water) return;
    const k = l.scale;
    m.scale.set(k, 1, k);
    m.position.y = 0.025 * k + 0.005; // just above the ground
    const pos = m.geometry.attributes.position.array;
    const col = m.geometry.attributes.color.array;
    const sea = l.water === 'sea';
    const [dx, dz] = l.shore;
    const shallowFoam = mix(s.foam, s.water, 0.55);
    for (let r = 0; r < WATER_ROWS; r++) {
      // From the shore out: dense near it (the foam and the shallows), then wider steps.
      const u = r / (WATER_ROWS - 1);
      const fromShore = r === 0 ? 0 : r === 1 ? 0.5 : r === 2 ? 1.3 : u ** 2.2 * (sea ? SEA_REACH : l.waterRadius) + 1.3;
      for (let c = 0; c <= WATER_COLS; c++) {
        const v = c / WATER_COLS;
        let x;
        let z;
        if (sea) {
          const along = (v - 0.5) * 2 * SEA_HALF;
          const off = l.seaShore(along) + fromShore;
          x = -dz * along + dx * off;
          z = dx * along + dz * off;
        } else {
          const a = v * TAU;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const rimX = l.waterCentre[0] + ca * l.waterRadius;
          const rimZ = l.waterCentre[1] + sa * l.waterRadius;
          const rr = Math.max(0, l.waterRadius + l.wobble(rimX, rimZ) - fromShore);
          x = l.waterCentre[0] + ca * rr;
          z = l.waterCentre[1] + sa * rr;
        }
        const i = r * (WATER_COLS + 1) + c;
        pos[i * 3] = x;
        pos[i * 3 + 1] = 0;
        pos[i * 3 + 2] = z;
        let cc = r === 0 ? s.foam : r === 1 ? shallowFoam : mix(s.water, s.waterDeep, smooth(1.3, 26, fromShore));
        if (r >= 2) cc = mul(cc, 0.97 + 0.06 * perlin(x * 0.08, z * 0.08));
        writeLinear(col, i * 3, cc[0], cc[1], cc[2]);
      }
    }
    m.geometry.attributes.position.needsUpdate = true;
    m.geometry.attributes.color.needsUpdate = true;
  }

  #paintWeather(s) {
    const on = s.raining || s.snowing;
    this.fall.visible = on;
    this.storm = s.storm;
    this.flash = 0;
    this.fallT = 0;
    this.nextFlash = 2.5;
    if (!on) return;
    const look = s.snowing ? this.snow : this.rain;
    this.fallUpper.geometry = this.fallLower.geometry = look.geo;
    this.fallUpper.material = this.fallLower.material = look.mat;
    const c = s.snowing ? [1, 1, 1] : [0.85, 0.9, 0.95];
    const a = s.snowing ? 0.9 : s.storm ? 0.42 : 0.3;
    look.mat.color.setRGB(...(s.night ? mix(c, [0.45, 0.52, 0.7], 0.5) : c), THREE.SRGBColorSpace);
    look.mat.opacity = a;
    this.fallSpeed = s.snowing ? 1.6 : s.storm ? 15 : 11;
    this.fallDrift = s.snowing ? 0.6 : 0;
  }

  /** Rain or snow follows the camera (scaled with the scene) and falls; storms flash now and then. */
  tick(dt, camera) {
    if (!this.fall.visible) return;
    this.fallT += dt;
    const k = this.l.scale;
    this.fall.position.copy(camera.position);
    this.fall.quaternion.copy(camera.quaternion);
    this.fall.scale.setScalar(k);
    this.fallY = repeat(this.fallY + dt * this.fallSpeed, RAIN_BOX.h);
    const sway = this.fallDrift * Math.sin(this.fallT * 0.7);
    this.fallUpper.position.set(sway, -this.fallY + RAIN_BOX.h, 0);
    this.fallLower.position.set(sway, -this.fallY, 0);
    if (this.storm && this.fallT >= this.nextFlash) {
      this.flash = 1;
      this.nextFlash = this.fallT + 4 + Math.random() * 6;
    }
    this.flash = Math.max(0, this.flash - dt * 3.5);
  }

  // ---- scenery (PhotoScenery.cs) ----

  #placeScenery(s, l, group) {
    for (const m of Object.values(this.kinds)) m.count = 0;
    const rnd = seeded(l.seed || 1);
    const R = rnd;
    const K = this.kinds;
    const obj = this.obj;
    const k = l.scale;
    const vary = (c, amount) => mul(c, 1 + (R() - 0.5) * 2 * amount);
    const pick = (list) => list[Math.floor(R() * list.length) % list.length];
    const stem = mix(s.grassDark, hex('#3f8a35'), 0.4);

    /** One instance: p = [x, z] reference metres; rot = yaw, or [x, y, z] Euler; scale [sx, sy, sz]. */
    const put = (m, p, rot, sc, main, second, lift = 0) => {
      if (m.count >= m.instanceMatrix.count) return;
      const shade = 0.94 + R() * 0.12; // no two quite alike
      const i = m.count++;
      obj.position.set(p[0] * k, lift * k, p[1] * k);
      if (typeof rot === 'number') obj.rotation.set(0, rot, 0);
      else obj.rotation.set(rot[0], rot[1], rot[2]);
      obj.scale.set(sc[0] * k, sc[1] * k, sc[2] * k);
      obj.updateMatrix();
      m.setMatrixAt(i, obj.matrix);
      writeLinear(m.instanceColor.array, i * 3, main[0] * shade, main[1] * shade, main[2] * shade);
      writeLinear(m.geometry.attributes.instanceColor2.array, i * 3, second[0], second[1], second[2]);
    };
    const turn = () => R() * TAU;
    /** A spot on land in a ring (reference metres), at least `inland` from any water; null after a few tries. */
    const landSpot = (from, to, inland) => {
      for (let t = 0; t < 6; t++) {
        const a = R() * TAU;
        const r = from + R() ** 1.25 * (to - from); // a little denser toward the inside
        const p = [Math.cos(a) * r, Math.sin(a) * r];
        if (l.land(p[0], p[1]) >= inland) return p;
      }
      return null;
    };
    const near = l.subjectRadius * 1.25;
    const clear = l.clearRadius;
    const treesFrom = group === 'tree' ? 46 : clear + 2; // studying a tree: no look-alikes close by

    // Low things close by: grass tufts, flowers (in the season's colours), pebbles, mushrooms. Inside
    // the camera's orbit everything stays low, so it frames the picture instead of hiding the animal.
    const cover = (from, to, grass, flowers, pebbles, mushrooms) => {
      if (s.snowy) {
        const straw = hex(s.night ? '#6f6a5c' : '#c9b78a'); // under snow only a few dry stalks poke through
        for (let i = 0; i < grass / 4; i++) {
          const p = landSpot(from, to, 0.5);
          if (p) put(K.grass, p, turn(), [0.8, 0.5 + R() * 0.4, 0.8], vary(straw, 0.1), straw);
        }
        grass = 0;
      }
      for (let i = 0; i < grass; i++) {
        const p = landSpot(from, i % 3 === 0 ? to : ORBIT_R, 0.5);
        if (!p) continue;
        const inside = Math.hypot(p[0], p[1]) < ORBIT_R;
        const h = inside ? 0.6 + R() * 0.25 : 0.7 + R() * 0.8;
        const c = mul(mix(s.grassDark, s.grassLight, R() * 0.6), 0.85);
        const f = inside ? 0.7 + R() * 0.25 : 0.8 + R() * 0.6;
        put(K.grass, p, turn(), [f, h * f, f], c, c);
      }
      const bloom = Math.round(flowers * s.flowerDensity);
      for (let i = 0; i < bloom && s.flowers.length; i++) {
        const p = landSpot(from, i % 3 === 0 ? to : ORBIT_R + 4, 0.5);
        if (!p) continue;
        const head = pick(s.flowers);
        const f = Math.hypot(p[0], p[1]) < ORBIT_R ? 0.8 + R() * 0.3 : 0.9 + R() * 0.7;
        put(K.flower, p, turn(), [f, f, f], head, stem);
      }
      for (let i = 0; i < pebbles; i++) {
        const p = landSpot(from, to, 0.3);
        if (!p) continue;
        const f = 0.15 + R() * R() * 0.6;
        const c = s.biome === 'beach' && R() < 0.4 ? hex(s.night ? '#8e8a86' : '#f4ede2') : vary(s.rock, 0.15);
        put(K.rock, p, turn(), [f, f, f], c, c);
      }
      for (let i = 0; i < mushrooms; i++) {
        const p = landSpot(from, to, 0.4);
        if (!p) continue;
        let cap = hex(R() < 0.4 ? '#d8432f' : R() < 0.5 ? '#b07a45' : '#e8d2a8');
        if (s.night) cap = mix(cap, hex(NIGHT_INK), 0.4);
        const f = 0.8 + R() * 0.8;
        put(K.mushroom, p, turn(), [f, f, f], cap, hex(s.night ? '#9a9488' : '#f1e8d6'));
      }
    };
    const scatter = (m, count, from, to, min, max, color, inland = 2) => {
      for (let i = 0; i < count; i++) {
        const p = landSpot(from, to, inland);
        if (!p) continue;
        const f = min + R() * (max - min);
        const [a, b] = color();
        put(m, p, turn(), [f, f * (0.85 + R() * 0.3), f], a, b);
      }
    };
    const bushes = () => [vary(s.bush, 0.12), s.bush];
    // Trees in a ring: the near line (detailed) or the far, denser one (simpler meshes).
    const trees = (count, from, to, pine, isNear, inland = 4) => {
      for (let i = 0; i < count; i++) {
        const p = landSpot(from, to, inland);
        if (!p) continue;
        const size = (isNear ? 0.85 : 1) + R() * 0.6;
        if (R() < pine) {
          const sc = [size, size * (0.9 + R() * 0.5), size];
          if (s.snowy) put(isNear ? K.pineSnow : K.pineSnowFar, p, turn(), sc, vary(hex(s.night ? '#1d3a34' : '#2c5e45'), 0.12), s.foam);
          else put(isNear ? K.pine : K.pineFar, p, turn(), sc, vary(s.conifer, 0.12), s.trunk);
        } else if (s.bareTrees) put(K.bare, p, turn(), [size, size, size], s.trunk, vary(s.trunk, 0.1));
        else {
          const crown = s.blossom && R() < 0.35 ? pick(s.blossom) : pick(s.crowns);
          const tall = R() < 0.2 ? 1.35 : 1;
          put(isNear ? K.tree : K.treeFar, p, turn(), [size, size * tall, size], vary(crown, 0.1), s.trunk);
        }
      }
    };
    const ferns = (count, from, to) => {
      const fern = mix(s.grassDark, hex(s.season === 'autumn' ? '#b8783a' : '#2f7a3a'), 0.4);
      for (let i = 0; i < count; i++) {
        const p = landSpot(from, to, 1);
        if (!p) continue;
        const f = 2.2 + R() * 1.4;
        put(K.grass, p, turn(), [f * 1.3, f, f * 1.3], vary(fern, 0.1), fern);
      }
    };
    const logs = (count, from, to) => {
      for (let i = 0; i < count; i++) {
        const p = landSpot(from, to, 1);
        if (!p) continue;
        put(K.log, p, [0, R() * TAU, Math.PI / 2], [0.7, 3 + R() * 3, 0.7], mul(s.trunk, 0.9), s.trunk, 0.35);
      }
    };
    const flowerBeds = (beds, from, to) => {
      if (!s.flowers.length || s.flowerDensity <= 0.05) return;
      for (let b = 0; b < beds; b++) {
        const c = landSpot(from, to, 1);
        if (!c) continue;
        const head = pick(s.flowers);
        const n = Math.round(26 * s.flowerDensity);
        for (let i = 0; i < n; i++) {
          const p = [c[0] + (R() - 0.5) * 4.5, c[1] + (R() - 0.5) * 4.5];
          if (Math.hypot(p[0], p[1]) < l.subjectRadius * 1.3) continue;
          const f = 0.9 + R() * 0.5;
          put(K.flower, p, turn(), [f, f, f], vary(head, 0.08), stem);
        }
      }
    };
    const [rdx, rdz] = l.rows;
    const side = [-rdz, rdx];
    const hedgerow = (distance, length) => {
      const sign = R() < 0.5 ? -1 : 1;
      for (let t = -length; t <= length; t += 2.2 + R() * 1.2) {
        const d = sign * (distance + (R() - 0.5) * 2);
        const p = [rdx * d + side[0] * t, rdz * d + side[1] * t];
        if (Math.hypot(p[0], p[1]) < clear || l.land(p[0], p[1]) < 2) continue;
        const f = 1.1 + R() * 0.6;
        put(K.bush, p, turn(), [f, f * 1.1, f], vary(s.bush, 0.12), s.bush);
        if (R() < 0.12) {
          const f2 = 0.9 + R() * 0.3;
          put(s.bareTrees ? K.bare : K.tree, p, turn(), [f2, f2, f2], s.bareTrees ? s.trunk : vary(s.crowns[0], 0.1), s.trunk);
        }
      }
    };
    /** A spot near the water's edge (reeds, lilies, ripples): tries until `ok(land distance, radius)`. */
    const waterSpot = (tries, radius, ok) => {
      for (let t = 0; t < tries; t++) {
        const a = R() * TAU;
        const r = radius();
        const p = [Math.cos(a) * r, Math.sin(a) * r];
        if (ok(l.land(p[0], p[1]), r)) return p;
      }
      return null;
    };
    const reeds = (count, landSide, waterSide) => {
      for (let i = 0; i < count; i++) {
        const p = waterSpot(12, () => l.subjectRadius * 1.6 + R() ** 0.8 * 70, (d, r) => d < landSide && d > -waterSide && (r > clear || R() < 0.35));
        if (!p) continue;
        // Inside the camera's orbit they stay as low as the grass (web: a tall clump there could stand
        // between the lens and the animal; the Unity app lets a few full-height ones in).
        const h = Math.hypot(p[0], p[1]) < clear ? 0.22 + R() * 0.08 : 0.8 + R() * 0.7;
        const f = 0.9 + R() * 0.4;
        put(K.reed, p, turn(), [f, h * f, f], vary(s.reed, 0.1), s.reedHead);
      }
    };
    const lilies = (count) => {
      if (s.snowy) return; // frozen
      for (let i = 0; i < count; i++) {
        const p = waterSpot(12, () => l.subjectRadius * 1.8 + R() * 45, (d) => d < -1.5 && d > -16);
        if (!p) continue;
        const pad = vary(s.lilyPad, 0.12);
        const f = 0.7 + R() * 0.8;
        put(K.lily, p, turn(), [f, f, f], pad, pad, 0.035);
        if (R() < 0.25 && s.flowers.length) put(K.flower, [p[0] + 0.15, p[1] + 0.1], turn(), [1.2, 0.25, 1.2], hex(s.night ? '#9b8aa6' : '#ffd1e6'), pad, 0.04);
      }
    };
    // Light streaks on open water, and rings round an animal swimming in it.
    const ripples = (count) => {
      if (!l.water || s.snowy) return;
      const light = mix(s.water, s.foam, 0.3);
      const wind = R() * Math.PI;
      for (let i = 0; i < count; i++) {
        const p = waterSpot(10, () => l.subjectRadius * 2 + R() ** 1.3 * 70, (d) => d < -2.5);
        if (!p) continue;
        const f = 0.6 + R() * 0.9;
        put(K.ripple, p, wind + (R() - 0.5) * 0.5, [f, 1, f], vary(light, 0.06), light, 0.035);
      }
      if (l.land(0, 0) > -1) return;
      for (let i = 0; i < 3; i++) {
        const r = l.subjectRadius * (1 + i * 0.55);
        const c = mix(light, s.water, i * 0.3);
        put(K.ring, [0, 0], 0, [r, 1, r], c, c, 0.04);
      }
    };
    const duneGrass = (count) => {
      const c = mix(s.grassLight, s.sand, 0.35);
      for (let i = 0; i < count; i++) {
        const p = landSpot(l.subjectRadius * 1.5, 90, 8);
        if (!p) continue;
        const f = Math.hypot(p[0], p[1]) < clear ? 0.7 + R() * 0.3 : 1.2 + R() * 1.2; // low inside the camera's orbit
        put(K.grass, p, turn(), [f, f * 1.3, f], vary(c, 0.12), c);
      }
    };
    const palms = (count) => {
      const leaves = hex(s.night ? '#1f4a3a' : '#3fa850');
      const trunk = hex(s.night ? '#5a4c3c' : '#a8875a');
      for (let i = 0; i < count; i++) {
        const p = landSpot(clear, 80, 14);
        if (!p) continue;
        const f = 0.9 + R() * 0.5;
        put(K.palm, p, turn(), [f, f, f], vary(leaves, 0.1), trunk);
      }
    };
    const fence = (distance) => {
      const sign = R() < 0.5 ? -1 : 1;
      const along = Math.atan2(side[0], side[1]);
      for (let t = -45; t <= 45; t += 3.2) {
        const p = [rdx * sign * distance + side[0] * t, rdz * sign * distance + side[1] * t];
        put(K.box, p, along, [0.18, 1.25, 0.18], s.fence, s.fence);
        const mid = [p[0] + side[0] * 1.6, p[1] + side[1] * 1.6];
        put(K.box, mid, along, [0.08, 0.1, 3.2], mul(s.fence, 0.95), s.fence, 0.95);
        put(K.box, mid, along, [0.08, 0.1, 3.2], mul(s.fence, 0.95), s.fence, 0.5);
      }
    };
    const hayBales = (count) => {
      for (let i = 0; i < count; i++) {
        const p = landSpot(clear + 6, 80, 3);
        if (p) put(K.log, p, [0, R() * TAU, Math.PI / 2], [1.6, 1.3, 1.6], vary(s.hay, 0.08), s.hay, 0.8);
      }
    };
    const barn = (distance) => {
      const a = R() * TAU;
      const p = [Math.cos(a) * distance, Math.sin(a) * distance];
      const facing = R() * TAU;
      const wall = hex(s.night ? '#5a2a2a' : s.snowy ? '#a8473a' : '#b8463a');
      put(K.box, p, facing, [9, 5.5, 14], wall, wall);
      put(K.roof, p, facing, [10, 3.5, 14.6], s.roof, s.roof, 5.5);
    };
    const planters = (count, from, to) => {
      const stone = mul(s.paving, 0.92);
      for (let i = 0; i < count; i++) {
        const p = landSpot(from, to, 1);
        if (!p) continue;
        const yaw = turn();
        put(K.box, p, yaw, [2.4, 0.6, 1.1], stone, stone);
        if (!s.flowers.length || s.flowerDensity < 0.1) continue;
        const head = pick(s.flowers);
        const cy = Math.cos(yaw);
        const sy = Math.sin(yaw);
        for (let f = 0; f < 6; f++) {
          const ox = (R() - 0.5) * 2;
          const oz = (R() - 0.5) * 0.8;
          put(K.flower, [p[0] + ox * cy + oz * sy, p[1] - ox * sy + oz * cy], turn(), [1.1, 1.1, 1.1], head, stem, 0.6);
        }
      }
    };
    const hedges = (count, from, to) => {
      const hedge = s.snowy ? s.bush : mix(s.bush, hex('#2f6b3a'), 0.2);
      for (let i = 0; i < count; i++) {
        const p = landSpot(from, to, 1);
        if (p) put(K.bush, p, turn(), [2.4 + R() * 1.6, 0.95, 1], vary(hedge, 0.06), hedge);
      }
    };
    const streetTrees = (from) => {
      for (const row of [from + 4, -(from + 10)])
        for (let t = -70; t <= 70; t += 9) {
          const p = [rdx * row + side[0] * t, rdz * row + side[1] * t];
          if (Math.hypot(p[0], p[1]) < clear) continue;
          if (s.bareTrees) put(K.bare, p, turn(), [1, 1, 1], s.trunk, s.trunk);
          else {
            const crown = s.blossom && R() < 0.5 ? s.blossom[0] : pick(s.crowns);
            put(K.tree, p, turn(), [0.9, 1.05, 0.9], vary(crown, 0.08), s.trunk);
          }
        }
    };

    // The recipes per biome (the Unity app's counts, a little lighter for phone WebGL).
    switch (s.biome) {
      case 'forest':
        cover(near, 34, 110, 30, 10, s.season === 'autumn' ? 22 : 8);
        scatter(K.bush, 34, clear, 42, 0.9, 1.5, bushes);
        ferns(36, clear, 40);
        logs(4, clear, 40);
        trees(150, treesFrom, 95, 0.45, true);
        trees(220, 95, 150, 0.5, false);
        break;
      case 'park':
        cover(near, 32, 50, 0, 6, 0);
        flowerBeds(5, 10, 30);
        scatter(K.bush, 30, clear, 45, 0.9, 1.4, bushes);
        trees(55, treesFrom, 110, 0.1, true);
        trees(200, 110, 150, 0.15, false);
        break;
      case 'meadow':
        cover(near, 36, 190, 170, 8, 0);
        hedgerow(clear + 12, 70);
        trees(14, Math.max(treesFrom, 40), 110, 0.05, true);
        trees(160, 110, 150, 0.1, false);
        break;
      case 'wetland':
        cover(near, 32, 90, 30, 0, 0);
        reeds(90, 3.5, 3);
        lilies(28);
        ripples(30);
        scatter(K.bush, 26, clear, 45, 0.9, 1.4, bushes);
        trees(45, treesFrom, 105, 0.15, true);
        trees(180, 105, 150, 0.2, false);
        break;
      case 'water':
        cover(near, 32, 60, 20, 6, 0);
        reeds(110, 3, 2.5);
        lilies(45);
        ripples(80);
        scatter(K.bush, 22, clear, 50, 0.9, 1.4, bushes);
        trees(70, treesFrom, 120, 0.25, true);
        trees(200, 120, 160, 0.3, false);
        break;
      case 'beach':
        duneGrass(90);
        ripples(60);
        cover(near, 30, 0, 6, 26, 0);
        if (s.tropical || s.season !== 'winter') palms(s.tropical ? 16 : 6);
        scatter(K.bush, 14, clear, 60, 0.8, 1.2, bushes, 30);
        trees(70, 70, 150, 0.4, false, 45);
        break;
      case 'mountain':
        cover(near, 34, 70, 45, 30, 0);
        scatter(K.rock, 28, clear, 60, 1.6, 3.2, () => [vary(s.rock, 0.1), s.rock]);
        scatter(K.bush, 16, clear, 45, 0.7, 1.1, bushes);
        trees(60, treesFrom, 120, 0.85, true);
        trees(160, 120, 160, 0.9, false);
        break;
      case 'farmland':
        cover(near, 30, 60, 30, 6, 0);
        fence(clear + 2);
        if (s.season === 'summer' || s.season === 'autumn') hayBales(14);
        barn(78);
        hedgerow(clear + 18, 55);
        trees(18, Math.max(treesFrom, 40), 110, 0.05, true);
        trees(170, 110, 150, 0.1, false);
        break;
      default: // the urban edge
        cover(near, 30, 40, 0, 4, 0);
        planters(7, clear - 6, 32);
        hedges(18, clear, 40);
        streetTrees(treesFrom);
        trees(60, 95, 125, 0.05, false);
    }
    for (const m of Object.values(this.kinds)) {
      m.visible = m.count > 0;
      if (!m.visible) continue;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
      m.geometry.attributes.instanceColor2.needsUpdate = true;
    }
  }

  /** For tests: how many scenery instances this open placed. */
  get instances() {
    return Object.values(this.kinds).reduce((n, m) => n + m.count, 0);
  }
}

/** Rewrite a landscape ring's vertex colours from its per-vertex info (height share, facet random, part). */
function paintRing(mesh, colorAt) {
  const info = mesh.userData.info;
  const attr = mesh.geometry.attributes.color;
  const col = attr.array;
  for (let i = 0; i < info.length; i += 3) {
    const c = colorAt(info[i], info[i + 1], info[i + 2]);
    writeLinear(col, i, c[0], c[1], c[2]);
  }
  attr.needsUpdate = true;
}

// --- landscape shapes (unit rings; PhotoLandscape.cs) ---------------------------------------------

function addTri(v, info, a, b, c, max, id, part) {
  for (const p of [a, b, c]) {
    v.push(p[0], p[1], p[2]);
    info.push(Math.min(1, Math.max(0, p[1] / max)), id, part);
  }
}

// A band of facets round the ring: each column from the foot (radius 1, a little under the ground) up
// to its crest (pulled in to `top` of the radius, so the slopes face the middle).
function band(heights, max, columns, rnd, top, rows) {
  const v = [];
  const info = [];
  const at = (c, row) => {
    const a = (c / columns) * TAU;
    const r = 1 + (top - 1) * row;
    const y = row <= 0 ? -2 : heights[c] * row;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  for (let c = 0; c < columns; c++)
    for (let k = 0; k + 1 < rows.length; k++) {
      const a = at(c, rows[k]);
      const b = at(c + 1, rows[k]);
      const cc = at(c + 1, rows[k + 1]);
      const d = at(c, rows[k + 1]);
      const f1 = rnd();
      const f2 = rnd();
      addTri(v, info, a, cc, b, max, f1, 0);
      addTri(v, info, a, d, cc, max, f2, 0);
    }
  return { v, info };
}

function hillsShape(rnd) {
  const cols = 120;
  const h = new Float32Array(cols + 1);
  const p1 = rnd() * 10;
  const p2 = rnd() * 10;
  const p3 = rnd() * 10;
  let max = 0;
  for (let c = 0; c <= cols; c++) {
    const a = (c / cols) * TAU;
    let y = 7 + 4.5 * Math.sin(a * 3 + p1) + 3 * Math.sin(a * 7 + p2) + 1.6 * Math.sin(a * 13 + p3);
    y = Math.max(2, y + 2.5 * (perlin(c * 0.21, p1) - 0.5));
    h[c] = y;
    max = Math.max(max, y);
  }
  h[cols] = h[0];
  return band(h, max, cols, rnd, 0.94, [0, 0.45, 0.8, 1]);
}

function mountainsShape(rnd) {
  const cols = 110;
  const h = new Float32Array(cols + 1);
  const peaks = [];
  for (let i = 0; i < 24; i++) peaks.push([rnd(), 26 + rnd() * rnd() * 56, 0.02 + rnd() * 0.04]);
  let max = 0;
  for (let c = 0; c <= cols; c++) {
    const u = c / cols;
    let y = 10;
    for (const [at, ph, w] of peaks) {
      let d = Math.abs(u - at) % 1;
      d = Math.min(d, 1 - d);
      y = Math.max(y, ph * (1 - d / w));
    }
    y += 2.5 * (perlin(c * 0.37, 3.3) - 0.5);
    h[c] = y;
    max = Math.max(max, y);
  }
  h[cols] = h[0];
  return band(h, max, cols, rnd, 0.9, [0, 0.4, 0.75, 1]);
}

// Houses and blocks round a unit ring: walls facing the middle, flat or pitched roofs, windows.
function skylineShape(rnd) {
  const v = [];
  const info = [];
  const P = (ang, r, y) => [Math.sin(ang) * r, y, Math.cos(ang) * r];
  const quad = (a, b, c, d, id, part) => {
    addTri(v, info, a, c, b, 30, id, part);
    addTri(v, info, a, d, c, 30, id, part);
  };
  let a = 0;
  while (a < TAU - 0.05) {
    const w = 0.03 + rnd() * 0.05;
    const depth = 0.03 + rnd() * 0.04;
    const tall = rnd() < 0.3;
    const h = tall ? 14 + rnd() * 16 : 6 + rnd() * 6;
    const r0 = 1 + (rnd() - 0.5) * 0.12;
    const r1 = r0 + depth;
    const id = rnd();
    const pitched = !tall && rnd() < 0.7;
    const a0 = a;
    const a1 = a + w;
    const f0 = P(a0, r0, -1);
    const f1 = P(a1, r0, -1);
    const f2 = P(a1, r0, h);
    const f3 = P(a0, r0, h);
    const b0 = P(a0, r1, -1);
    const b1 = P(a1, r1, -1);
    const b2 = P(a1, r1, h);
    const b3 = P(a0, r1, h);
    quad(f0, f1, f2, f3, id, 0); // the front, facing the middle
    // Windows just in front of the wall (each its own random, so some are lit at night).
    const width = (a1 - a0) * SKYLINE_R;
    const columns = Math.max(1, Math.floor((width - 1.2) / 2.6));
    const floors = Math.max(1, Math.floor((h - 1.5) / 3));
    const cw = 1.1 / SKYLINE_R;
    const step = (a1 - a0) / (columns + 1);
    const rw = r0 - 0.0012;
    for (let f = 0; f < floors; f++)
      for (let c = 0; c < columns; c++) {
        const am = a0 + step * (c + 1);
        const y0 = 1.6 + f * 3;
        const y1 = y0 + 1.5;
        const wid = (id * 31 + f * 7.3 + c * 3.1) % 1;
        quad(P(am - cw / 2, rw, y0), P(am + cw / 2, rw, y0), P(am + cw / 2, rw, y1), P(am - cw / 2, rw, y1), wid, 2);
      }
    quad(f0, f3, b3, b0, id, 0); // the sides
    quad(f1, b1, b2, f2, id, 0);
    if (pitched) {
      const ridge = h + 3.5;
      const rf = P(a0, (r0 + r1) / 2, ridge);
      const rb = P(a1, (r0 + r1) / 2, ridge);
      quad(f3, f2, rb, rf, id, 1);
      quad(b2, b3, rf, rb, id, 1);
      addTri(v, info, f3, rf, b3, 30, id, 1);
      addTri(v, info, f2, b2, rb, 30, id, 1);
    } else quad(f3, f2, b2, b3, id, 1); // a flat roof
    a += w + rnd() * 0.025;
  }
  return { v, info };
}

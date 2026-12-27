/** Decides what every tile is: water, wild land, crops or animal farming. */
import { WIDTH, HEIGHT, RUNS } from '../data/landmask.js';
import { NetRandom } from './rng.js';

export const KIND = { WATER: 0, BARREN: 1, NATURE: 2, CROPS: 3, FARM: 4, HUB: 5 };

let mask;
/** 2048 x 1024 bytes: 1 = water, 2 = habitable, 4 = the Americas. */
function landmask() {
  if (mask) return mask;
  const bytes = atob(RUNS);
  mask = new Uint8Array(WIDTH * HEIGHT);
  let at = 0;
  for (let i = 0; i < bytes.length; ) {
    let code = 0, scale = 1, b;
    do {
      b = bytes.charCodeAt(i++);
      code += (b & 127) * scale;
      scale *= 128;
    } while (b & 128);
    const length = Math.floor(code / 8);
    mask.fill(code % 8, at, at + length);
    at += length;
  }
  return mask;
}

const f = Math.fround;
const PI = f(Math.PI);
/** Pixel for a tile in an equirectangular image, using the same float maths as Unity. */
export function tilePixel(sphere, i, width, height) {
  const c = sphere.centers;
  const lat = f(Math.asin(Math.min(1, Math.max(-1, c[i * 3 + 1]))));
  const lon = f(Math.atan2(c[i * 3], c[i * 3 + 2]));
  const u = f(f(lon + PI) / f(2 * PI));
  const v = f(f(lat / PI) + 0.5);
  const x = Math.min(width - 1, Math.floor(f(u * width)));
  const y = Math.min(height - 1, Math.floor(f(v * height)));
  return (height - 1 - y) * width + x;
}

/**
 * @param {import('./hexasphere.js').Hexasphere} sphere
 * @param {number} seed
 * @param {{farmThreshold:number, hubThreshold:number, cropsThreshold:number}} cfg
 */
export function generateWorld(sphere, seed, cfg) {
  const pixels = landmask();
  const random = new NetRandom(seed);
  const kind = new Uint8Array(sphere.count);
  const americas = new Uint8Array(sphere.count);
  const counts = { tiles: sphere.count, water: 0, land: 0, habitable: 0, farms: 0, hubs: 0, crops: 0 };
  for (let i = 0; i < sphere.count; i++) {
    const p = pixels[tilePixel(sphere, i, WIDTH, HEIGHT)];
    americas[i] = p & 4 ? 1 : 0;
    if (p & 1) {
      counts.water++;
      continue; // KIND.WATER
    }
    counts.land++;
    kind[i] = KIND.BARREN;
    if (!(p & 2)) continue;
    counts.habitable++;
    kind[i] = KIND.NATURE;
    if (random.next(0, 100) <= cfg.farmThreshold) {
      const hub = random.next(0, 100) < cfg.hubThreshold;
      kind[i] = hub ? KIND.HUB : KIND.FARM;
      counts.farms++;
      if (hub) counts.hubs++;
    } else if (random.next(0, 100) <= cfg.cropsThreshold) {
      kind[i] = KIND.CROPS;
      counts.crops++;
      random.next(0, 360); // Unity draws a rotation here; keep the sequence aligned
    }
  }
  return { seed, kind, americas, counts, thresholds: { ...cfg } };
}

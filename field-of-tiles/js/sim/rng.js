/**
 * Port of .NET's seeded System.Random, which Unity's WorldGenerator uses.
 * The same seed gives the same planet as the Unity project.
 */
export class NetRandom {
  constructor(seed) {
    const BIG = 2147483647;
    const s = seed | 0;
    const a = new Int32Array(56);
    let mj = (161803398 - (s === -2147483648 ? BIG : Math.abs(s))) | 0;
    let mk = 1;
    a[55] = mj;
    for (let i = 1; i < 55; i++) {
      const ii = (21 * i) % 55;
      a[ii] = mk;
      mk = (mj - mk) | 0;
      if (mk < 0) mk = (mk + BIG) | 0;
      mj = a[ii];
    }
    for (let k = 1; k < 5; k++) {
      for (let i = 1; i < 56; i++) {
        a[i] = (a[i] - a[1 + ((i + 30) % 55)]) | 0;
        if (a[i] < 0) a[i] = (a[i] + BIG) | 0;
      }
    }
    this.table = a;
    this.i = 0;
    this.j = 21;
  }

  /** Integer in [min, max), like Random.Next(min, max). */
  next(min, max) {
    const BIG = 2147483647;
    if (++this.i >= 56) this.i = 1;
    if (++this.j >= 56) this.j = 1;
    let r = (this.table[this.i] - this.table[this.j]) | 0;
    if (r === BIG) r--;
    if (r < 0) r = (r + BIG) | 0;
    this.table[this.i] = r;
    return Math.floor(r * (1 / BIG) * (max - min)) + min;
  }
}

/** Small fast generator for everything that does not need to match Unity. Returns [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Turn whatever the player types into a seed. Whole numbers are used as they are. */
export function seedFromText(text) {
  const t = String(text).trim();
  if (/^-?\d{1,10}$/.test(t)) return Number(t) | 0;
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) | 0;
  return h;
}

/** Stable pseudo-random number in [0, 1) for a tile, for looks only. */
export function hash01(i, salt = 0) {
  let h = Math.imul(i + 1, 374761393) + Math.imul(salt + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

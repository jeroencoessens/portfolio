/** Chance, and the same chance again from a seed. */

/** @returns {() => number} numbers from 0 to 1, always the same for a seed */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number from 0 to 1 that belongs to these whole numbers. */
export function hash(a, b = 0, c = 0) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(c + 0x165667b1, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export const pick = (list, random) => list[Math.floor(random() * list.length)];

export function shuffle(list, random) {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1));
    [all[i], all[k]] = [all[k], all[i]];
  }
  return all;
}

/** One of the keys, by weight. @param {Record<string, {weight:number}>} choices */
export function weighted(choices, random) {
  const entries = Object.entries(choices);
  let left = random() * entries.reduce((all, [, { weight }]) => all + weight, 0);
  for (const [key, { weight }] of entries) if ((left -= weight) < 0) return key;
  return entries[0][0];
}

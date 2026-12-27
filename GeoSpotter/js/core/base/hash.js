// Seeded luck: hashes and a weighted pick. In C#: uint and int with unchecked multiplication, >>> as a shift on uint.

/** FNV-1a over UTF-16 code units → uint32. */
export function hashString(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** MurmurHash3-style → uint32. Each value is taken as an int32 (v | 0), and how many there are counts too. */
export function hash32(...values) {
  let h = 0x9747b28c ^ values.length;
  for (const v of values) {
    let k = v | 0;
    k = Math.imul(k, 0xcc9e2d51);
    k = (k << 15) | (k >>> 17);
    k = Math.imul(k, 0x1b873593);
    h ^= k;
    h = (h << 13) | (h >>> 19);
    h = (Math.imul(h, 5) + 0xe6546b64) | 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** A hash → [0, 1). */
export const unit = (h) => h / 4294967296;

/** One of the items by weight; u: luck, [0, 1). null when nothing weighs anything. */
export function pickWeighted(items, weights, u) {
  let total = 0;
  for (const w of weights) total += w;
  if (total <= 0) return null;
  let x = u * total;
  for (let i = 0; i < items.length; i++) {
    x -= weights[i];
    if (x < 0) return items[i];
  }
  return items[items.length - 1];
}

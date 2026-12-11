// The seeded maths every seeded rule shares (spawns, roamers, rescue, skins): string and integer
// hashes, a hash → [0, 1) mapping and a weighted pick. Pure; port 1:1 (docs/UNITY.md: uint/int with
// unchecked multiplication, `>>>` as a shift on uint). core/spawns.js re-exports these, so older
// imports from spawns.js keep working.

/** FNV-1a of a string (UTF-16 code units): turns the world seed and instance ids into numbers. */
export function hashString(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** MurmurHash3-style mix of a few integers into a well-spread 32-bit hash. Each value is taken as an int32 (`v | 0`). */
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

/** Hash → [0, 1). */
export const unit = (h) => h / 4294967296;

/** Pick one item with probability ∝ weight, using u ∈ [0, 1). */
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

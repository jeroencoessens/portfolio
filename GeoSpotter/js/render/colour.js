// Colour helpers for the painted scenes (the map's palette, the photo scene): sRGB triples 0…1, mixed the way
// CSS mixes them, and written to the GPU as linear light.

// Wet ground reads a little darker; twilight and night pull every colour toward a deep blue ink. The map and the
// photo scene do the same, so they stay in step.
export const WET_INK = '#25323a';
export const NIGHT_INK = '#101c33';
export const DARKNESS = { day: 0, twilight: 0.2, night: 0.45 };

const HEX = new Map();

/** '#rrggbb' → [r, g, b], 0…1 (remembered and shared: never change the result). */
export function hex(h) {
  let c = HEX.get(h);
  if (!c) {
    const n = parseInt(h.slice(1), 16);
    c = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    HEX.set(h, c);
  }
  return c;
}

/** Mix two colours: t = 0 → a, 1 → b. */
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** The same for '#rrggbb' strings. */
export const mixHex = (a, b, t) => `#${mix(hex(a), hex(b), t).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;

/** Lighter (k > 1) or darker. */
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/** Pushed away from its grey by k (k > 1: richer). */
export function vivid(c, k) {
  const g = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
  return c.map((v) => Math.min(1, Math.max(0, g + (v - g) * k)));
}

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** Write a colour into a float array at i (channels may go over 1: a lit window glows). */
export function writeLinear(arr, i, r, g, b) {
  const glow = Math.max(1, r, g, b);
  arr[i] = toLinear(Math.max(0, r / glow)) * glow;
  arr[i + 1] = toLinear(Math.max(0, g / glow)) * glow;
  arr[i + 2] = toLinear(Math.max(0, b / glow)) * glow;
}

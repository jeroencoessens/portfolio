// Colours: sRGB triples 0…1, mixed as CSS mixes them, and written to the GPU as linear light.

import { clamp } from './maths.js';

const HEX = new Map();

/** '#rrggbb' → [r, g, b], 0…1. Remembered and shared: never change the result. */
export function hex(h) {
  let c = HEX.get(h);
  if (!c) {
    const n = parseInt(h.slice(1), 16);
    c = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    HEX.set(h, c);
  }
  return c;
}

/** t = 0 is a, 1 is b. */
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const hexOf = (c) => `#${c.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;

export const mixHex = (a, b, t) => hexOf(mix(hex(a), hex(b), t));

/** Lighter (k > 1) or darker. */
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/** What you see of a colour in the light of another one. White light changes nothing. */
export const inLight = (c, light) => [c[0] * light[0], c[1] * light[1], c[2] * light[2]];

/** Away from its own grey: richer when k > 1. */
export function vivid(c, k) {
  const g = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
  return c.map((v) => clamp(g + (v - g) * k));
}

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** Into a float array, at i. Channels may be over 1: a lit window glows. */
export function writeLinear(arr, i, r, g, b) {
  const glow = Math.max(1, r, g, b);
  arr[i] = toLinear(Math.max(0, r / glow)) * glow;
  arr[i + 1] = toLinear(Math.max(0, g / glow)) * glow;
  arr[i + 2] = toLinear(Math.max(0, b / glow)) * glow;
}

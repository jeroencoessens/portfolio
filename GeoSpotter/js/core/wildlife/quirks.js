// The quirk of an animal (data/models/quirks.js): when it does it, and how it stands at any moment of it. Pure; port 1:1.

import { clamp } from '../base/maths.js';

const AS_ALWAYS = { up: 0, nod: 0, tilt: 0, turn: 0, wide: 1, tall: 1 };

/** The one that goes with a shape; undefined for what stands still. */
export const quirkOf = (art, quirks) => Object.values(quirks).find(({ of }) => of.includes(art));

/** Now and then, each at a time of its own (phase): how far it is with it at `t` seconds, 0…1, or null when it isn't doing it. */
export function quirkAt(t, phase, { EVERY_S, LASTS_S }) {
  const u = ((t + phase * EVERY_S) % EVERY_S) / LASTS_S;
  return u < 1 ? u : null;
}

/** How it stands when it's so far with it (u, 0…1): {up, nod, tilt, turn, wide, tall}. It goes up fast and comes down faster, as you do when you jump. */
export function poseAt({ keys }, u) {
  const next = Math.max(1, keys.findIndex(([when]) => when >= u));
  const [[from, a], [to, b]] = [keys[next - 1], keys[next]].map(([when, pose]) => [when, { ...AS_ALWAYS, ...pose }]);
  const k = clamp((u - from) / (to - from));
  const smooth = k * k * (3 - 2 * k);
  const fly = b.up > a.up ? 1 - (1 - k) ** 2 : k ** 2;
  return Object.fromEntries(Object.keys(AS_ALWAYS).map((part) => [part, a[part] + (b[part] - a[part]) * (part === 'up' ? fly : smooth)]));
}

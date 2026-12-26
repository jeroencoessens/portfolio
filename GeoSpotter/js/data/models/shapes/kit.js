// Small helpers for the recipes of models (data/models/models.js says how one is described). They run when a file is loaded, so a recipe
// itself is only constants.

export const UP = -1.5708; // a flat circle or ring lying on the ground
export const round = (v) => Math.round(v * 1e4) / 1e4 || 0;
/** The turn that points the top of a shape this way. */
export const toward = (x, y, z) => [round(Math.atan2(Math.hypot(x, z), y)), round(Math.atan2(x, z)), 0];
/** A thin rod from one point to another: a leg, a feeler. */
export const rod = ([x1, y1, z1], [x2, y2, z2], radius, m, more) => ({
  g: ['cylinder', radius, radius, round(Math.hypot(x2 - x1, y2 - y1, z2 - z1)), 4], m,
  r: toward(x2 - x1, y2 - y1, z2 - z1), p: [(x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2].map(round), ...more,
});
/** Stripes over a long body (a sphere of this radius, scaled by s, at p), this far before and behind its middle. */
export const stripes = (radius, [sx, sy, sz], [x, y, z], at, m, thick = 0.09) => at.map((d) => {
  const wide = round(radius * Math.sqrt(1 - (d / (radius * sz)) ** 2) * 1.03);
  return { g: ['cylinder', wide, wide, thick, 12], m, s: [sx, 1, sy], r: [UP, 0, 0], p: [x, round(y + 0.035), round(z + d)] };
});
/** The turn of a part that is first raised about z, then turned about y, then leant about x. */
export const turned = (raise, turn, lean) => {
  const [cr, sr, ct, st, cl, sl] = [Math.cos(raise), Math.sin(raise), Math.cos(turn), Math.sin(turn), Math.cos(lean), Math.sin(lean)];
  const down = -(sl * sr - cl * st * cr); // −(row z, column x) of the three turns multiplied
  return [Math.atan2(sl * cr + cl * st * sr, cl * ct), Math.asin(Math.max(-1, Math.min(1, down))), Math.atan2(cl * sr + sl * st * cr, ct * cr)].map(round);
};
export const LEAN = -0.85; // how far a flower looks towards you
/**
 * A flower's head: a ring of petals round its heart, looking up and towards you (a starfish's arms too).
 * petal: [long, thick, wide] (half its size); cup: how far they stand up (radians).
 */
export const bloom = ([x, y, z], n, petal, { cup = 0.12, from = 0, out = 1, lift = 0, m = 'main' } = {}) => Array.from({ length: n }, (_, i) => {
  const a = from + (i / n) * Math.PI * 2;
  const reach = petal[0] * out * Math.cos(cup);
  const up = petal[0] * out * Math.sin(cup) + lift;
  const [px, pz] = [Math.cos(a) * reach, -Math.sin(a) * reach];
  return {
    g: ['sphere', petal[0], 7, 5], m, s: [1, round(petal[1] / petal[0]), round(petal[2] / petal[0])], r: turned(cup, a, LEAN),
    p: [x + px, y + up * Math.cos(LEAN) - pz * Math.sin(LEAN), z + up * Math.sin(LEAN) + pz * Math.cos(LEAN)].map(round),
  };
});

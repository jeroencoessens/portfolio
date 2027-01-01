/** Where the route runs: it winds over the land. The shaders need it too, for the light of the lanterns beside it. */
import { LENGTH, SPACING } from './bend.js';

const TURN = (2 * Math.PI) / LENGTH;
/** Two waves that fit in the ring: [how wide, how many, where it begins]. */
const WAVES = [[4.3, 2, 0.5], [1.9, 3, 2.3]];

/** How far to the side the route is. */
export const lane = (along) => WAVES.reduce((x, [wide, n, from]) => x + wide * Math.sin(along * TURN * n + from), 0);
/** The way it goes there: 0 is straight on, more is to the right. */
export const heading = (along) =>
  Math.atan(WAVES.reduce((x, [wide, n, from]) => x + wide * TURN * n * Math.cos(along * TURN * n + from), 0));
export const alongOf = (tile) => tile * SPACING;

/** Lanterns stand on both sides in turn. */
export const LANTERNS = { every: 2 * SPACING, first: SPACING / 2, aside: 2.75, high: 1.75 };

export const LANE = /* glsl */ `
float lane( float along ) {
  return ${WAVES.map(([wide, n, from]) => `${wide.toFixed(2)} * sin( along * ${(TURN * n).toFixed(6)} + ${from.toFixed(2)} )`).join(' + ')};
}
`;

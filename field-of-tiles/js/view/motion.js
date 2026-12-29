/** People who get sick from movement can ask their device for less of it. */
const query = matchMedia('(prefers-reduced-motion: reduce)');

export const calm = () => query.matches;

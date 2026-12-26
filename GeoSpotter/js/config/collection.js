// The collection: pairs of species, and the ones you keep a look out for.

// Two species that belong together (data/wildlife/pairs.js, core/collection/pairs.js). There are about twenty where you live and you put each together
// once, so it pays like a good walk: XP by the rarest of the two, and enough pollen for a wild corner, to look for the next one.
export const PAIRS = {
  XP: { 1: 250, 2: 400, 3: 600, 4: 1000 },
  GIFT: { pollen: 1000, roll: 1 },
};

// So many species at a time (core/collection/lookout.js). Few enough to know them by heart, and to fit over the map.
export const LOOKOUT = { MOST: 3 };

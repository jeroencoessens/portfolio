// The collection: pairs of species, and the ones you keep a look out for.

// What a pair pays, once.
export const PAIRS = {
  XP: { 1: 250, 2: 400, 3: 600, 4: 1000 }, // by the rarest of the two
  GIFT: { pollen: 1000, roll: 1 }, // the pollen is one wild corner (CORNER.POLLEN): to look for the next one
};

export const LOOKOUT = {
  MOST: 3, // so many species at a time: their buttons have to fit over the map
  REGIONS: 3, // so many of the regions it lives in are named; all of them are in its field notes
};

// Animals in your care: they get better with every km you walk, sooner with a meal, and then you let them go (core/care/).

export const CARE = {
  PLACES: 6, // so many at a time: a sanctuary takes in the next one…
  FULL_XP: 25, // …and you get this for the rescue
  CLEAR_CHANCE: 0.3, // how often a cleared area has one that needs help
  NEED_M: { 1: 2000, 2: 5000, 3: 10000, 4: 10000 }, // how far you walk until it's better, by rarity
  MEAL_M: 1000, // a meal is as good as walking this far
  RELEASE_XP: { 1: 100, 2: 250, 3: 500, 4: 500 },
  RELEASE_POLLEN: { 1: 100, 2: 200, 3: 400, 4: 600 },
};

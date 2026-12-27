// What you carry, and what a level gives.

// Each thing has one use: a new one replaces one of these. about: what it's for; from: where you find it (keep it true when you change what pays it).
//   start, max   how many you have at first, and at most (a gift always fits: core/progress/inventory.js)
//   minLevel     until then you get the item `below` it
//   film         sure: a sharp photo is so many times surer; dark: how much of the dark it feels (SNAP.CHANCE.DARK); pay: a photo pays so many times as much
export const ITEMS = {
  film: {
    label: 'Film 200', icon: 'ui:film', start: 15, max: 60, film: { iso: 200, sure: 1, dark: 1, pay: 1.2 },
    about: 'One for each photo. The finest grain, so it pays the most: for daylight and a green ring.', from: 'From every stop, signposts, new levels and your buddy.',
  },
  film800: {
    label: 'Film 800', icon: 'ui:film', start: 0, max: 40, minLevel: 3, below: 'film', film: { iso: 800, sure: 1.5, dark: 0.5, pay: 1 },
    about: 'Fast: makes every ring greener.', from: 'From signposts, parks and forests, and 25 km in a week.',
  },
  film3200: {
    label: 'Film 3200', icon: 'ui:film', start: 0, max: 30, minLevel: 6, below: 'film', film: { iso: 3200, sure: 2.2, dark: 0, pay: 1 },
    about: 'The fastest: for the shy, the rare and the dark.', from: 'From wild places, sanctuaries, and 50 km in a week.',
  },
  scent: {
    label: 'Scents', icon: 'ui:scent', start: 0, max: 30,
    about: 'Tap the leaf while you photograph an animal: it smells the place, not you, and calms down.', from: 'From a great photo of a plant: it leaves its smell on you.',
  },
  meal: {
    label: 'Meals', icon: 'ui:meal', start: 0, max: 30,
    about: 'For the animals in your care: as good as walking 1 km for them.', from: 'From places where you free an animal, sanctuaries and vegan places.',
  },
  roll: {
    label: 'Lost rolls', icon: 'ui:canister', start: 1, max: 99,
    about: 'Five photos from far away.', from: 'From every fifth signpost, weekly goals, every second level, pairs, and the first captive place you open each day.',
  },
  pollen: {
    label: 'Pollen', icon: 'ui:flower-2', start: 0, max: 999999,
    about: 'With enough of it you can let a wild corner grow: the flower on the map.', from: 'It sticks to you with every photo and in every green place, as it does to a bee.',
  },
};

// What a new level gives: the row of 1 always, the others with every level that can be divided by their number.
export const LEVEL_GIFTS = { 1: { film: 10 }, 2: { roll: 1 } };

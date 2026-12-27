// What you carry, and what a level gives.

// Each thing has one use, and pollen buys the others: a new one replaces one of these. about: what it's for; from: where you find it (keep it true when you
// change what pays it).
//   start, max   how many you have at first, and at most (a gift always fits: core/progress/inventory.js)
//   price        the shop gives you so many (count) for so much pollen; without one it's not for sale. Lost rolls never are
//   spare        pollen you get for each one that doesn't fit in your bag
//   minLevel     until then you get the item `below` it
//   film         sure: a sharp photo is so many times surer; dark: how much of the dark it feels (SNAP.CHANCE.DARK); pay: a photo pays so many times as much
export const ITEMS = {
  film: {
    label: 'Film 200', icon: 'ui:film', start: 15, max: 60, price: { count: 5, pollen: 200 }, spare: 10, film: { iso: 200, sure: 1, dark: 1, pay: 1.2 },
    about: 'One for each photo. The finest grain, so it pays the most: for daylight and a green ring.', from: 'From every stop, signposts, new levels, your buddy and the shop.',
  },
  film800: {
    label: 'Film 800', icon: 'ui:film', start: 0, max: 40, price: { count: 5, pollen: 400 }, spare: 20, minLevel: 3, below: 'film', film: { iso: 800, sure: 1.5, dark: 0.5, pay: 1 },
    about: 'Fast: makes every ring greener.', from: 'From signposts, parks and forests, 25 km in a week, and the shop.',
  },
  film3200: {
    label: 'Film 3200', icon: 'ui:film', start: 0, max: 30, spare: 40, minLevel: 6, below: 'film', film: { iso: 3200, sure: 2.2, dark: 0, pay: 1 },
    about: 'The fastest: for the shy, the rare and the dark.', from: 'From wild places, sanctuaries, and 50 km in a week.',
  },
  scent: {
    label: 'Scents', icon: 'ui:scent', start: 0, max: 30, spare: 10,
    about: 'Tap the leaf while you photograph an animal: it smells the place, not you, and calms down.', from: 'From a great photo of a plant: it leaves its smell on you.',
  },
  meal: {
    label: 'Meals', icon: 'ui:meal', start: 0, max: 30, price: { count: 1, pollen: 150 }, spare: 30,
    about: 'For the animals in your care: as good as walking 1 km for them.', from: 'From places where you free an animal, film boxes, sanctuaries, vegan places and the shop.',
  },
  roll: {
    label: 'Lost rolls', icon: 'ui:canister', start: 1, max: 99,
    about: 'Five photos from far away.', from: 'From every fifth signpost, weekly goals, every second level, pairs, and the first captive place you open each day.',
  },
  pollen: {
    label: 'Pollen', icon: 'ui:flower-2', start: 0, max: 999999,
    about: 'Swap it for film and meals here, or save up for a wild corner: the flower on the map.', from: 'It sticks to you with every photo, most of all of a plant, and in every green place. What doesn’t fit in your bag becomes pollen too.',
  },
};

// What a new level gives: the row of 1 always, the others with every level that can be divided by their number.
export const LEVEL_GIFTS = { 1: { film: 10 }, 2: { roll: 1 } };

// What you carry, and what a level gives.

// Everything you carry has one use, and it's used where you'd expect it (owner, build 21: "clearer and understood"):
//   film    one per photo. The number is its speed (ISO), as on a real canister: faster film needs less light and less time, so the
//           focus window is wider and fewer animals startle. minLevel: until then you get the film `below` it
//   meal    food for the animals in your care (MOVEMENT.CARE.MEAL_M). Never for wild ones: nobody should feed those for a photo
//   roll    a lost roll of film to open (ROLLS)
//   pollen  you carry it away from every photo, as a bee does: it fills the ring around the bag, and then flowers open (BLOOM)
export const ITEMS = {
  film: { label: 'Film 200', icon: 'ui:film', start: 15, max: 60, film: { iso: 200, window: 1, escape: 1 }, about: 'For daylight.' },
  film800: { label: 'Film 800', icon: 'ui:film', start: 0, max: 40, minLevel: 3, below: 'film', film: { iso: 800, window: 1.35, escape: 0.65 }, about: 'Fast: easier to get sharp.' },
  film3200: { label: 'Film 3200', icon: 'ui:film', start: 0, max: 30, minLevel: 6, below: 'film', film: { iso: 3200, window: 1.75, escape: 0.4 }, about: 'The fastest: for the rare and the dark.' },
  meal: { label: 'Meals', icon: 'ui:meal', start: 0, max: 30, about: 'For the animals in your care.' },
  roll: { label: 'Lost rolls', icon: 'ui:canister', start: 1, max: 99, about: 'Five photos from far away.' },
  pollen: { label: 'Pollen', icon: 'ui:flower-2', start: 0, max: 999999, about: 'You carry it from photo to photo, like a bee. Enough of it, and flowers open around you.' },
};

// What a new level gives: the row of 1 always, the others with every level that can be divided by their number.
// `foster` = an extra care slot.
export const LEVEL_GIFTS = { 1: { film: 10, meal: 3 }, 2: { roll: 1 }, 5: { foster: 1 } };

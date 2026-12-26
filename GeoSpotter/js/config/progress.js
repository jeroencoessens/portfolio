// What you carry, and what a level gives.

// Everything you carry has one use, and it's used where you'd expect it (owner, build 21: "clearer and understood"):
//   film    one per photo. The number is its speed (ISO), as on a real canister. Faster film needs less light and less time, so a photo is `sure` to be
//           sharp that many times more, and it minds the dark less (`dark`: how much of it it feels). Slow film has the finest grain: it pays more (`pay`).
//           So the greener the ring, the slower the film you want. minLevel: until then you get the film `below` it
//   scent   what a plant leaves on you when you photograph it. In the photo game it hides your own smell: the animal minds you less (SNAP.SCENT). It's never food, and
//           it draws no animal nearer
//   meal    food for the animals in your care (MOVEMENT.CARE.MEAL_M). Never for wild ones: nobody should feed those for a photo
//   roll    a lost roll of film to open (ROLLS)
//   pollen  it sticks to you with every photo and in every green place, as to a bee: with enough of it you let a wild corner grow (CORNER)
export const ITEMS = {
  film: { label: 'Film 200', icon: 'ui:film', start: 15, max: 60, film: { iso: 200, sure: 1, dark: 1, pay: 1.2 }, about: 'The finest grain: pays the most. For daylight and a green ring.' },
  film800: { label: 'Film 800', icon: 'ui:film', start: 0, max: 40, minLevel: 3, below: 'film', film: { iso: 800, sure: 1.5, dark: 0.5, pay: 1 }, about: 'Fast: makes every ring greener.' },
  film3200: { label: 'Film 3200', icon: 'ui:film', start: 0, max: 30, minLevel: 6, below: 'film', film: { iso: 3200, sure: 2.2, dark: 0, pay: 1 }, about: 'The fastest: for the shy, the rare and the dark.' },
  scent: { label: 'Scents', icon: 'ui:scent', start: 0, max: 30, about: 'Plants leave their smell on you. Tap the leaf while you photograph an animal: it smells the place, not you, and calms down.' },
  meal: { label: 'Meals', icon: 'ui:meal', start: 0, max: 30, about: 'For the animals in your care.' },
  roll: { label: 'Lost rolls', icon: 'ui:canister', start: 1, max: 99, about: 'Five photos from far away.' },
  pollen: { label: 'Pollen', icon: 'ui:flower-2', start: 0, max: 999999, about: 'It sticks to you with every photo and in every green place, as it does to a bee. With enough of it you can let a wild corner grow: the flower on the map.' },
};

// What a new level gives: the row of 1 always, the others with every level that can be divided by their number.
// `foster` = an extra care slot.
export const LEVEL_GIFTS = { 1: { film: 10, meal: 3 }, 2: { roll: 1 }, 5: { foster: 1 } };

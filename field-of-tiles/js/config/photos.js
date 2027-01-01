/** Photos: what an animal can be doing when you take one, and the film rolls that ask for it. */

/**
 * Every animal has the first one, also before there are film rolls. `roll` is what a film roll full of them is called.
 * With `light` it only happens then, see DAY in look.js.
 */
export const MOMENTS = {
  HELLO: { icon: 'hello', name: 'Says hello', roll: 'New faces' },
  DRINK: { icon: 'drink', name: 'Drinking', roll: 'At the water' },
  PLAY: { icon: 'butterfly', name: 'Playing', roll: 'Free to play' },
  SLEEP: { icon: 'sleep', name: 'Asleep', roll: 'Sleepyheads' },
  YAWN: { icon: 'yawn', name: 'Yawning', roll: 'Big yawns' },
  YOUNG: { icon: 'young', name: 'Little ones', roll: 'Growing up' },
  GOLDEN: { icon: 'golden', name: 'Golden light', roll: 'The golden hour', light: 'golden' },
  NIGHT: { icon: 'night', name: 'By night', roll: 'After dark', light: 'night' },
};
export const HELLO = 'HELLO';
/** What a roll with different moments is called. */
export const MIX = 'Everyday life';
/** Photos on a roll. */
export const FRAMES = 5;

/** What the animals of a region show you, and the land in their pictures: a key of CLIMATES in look.js. */
export const SETS = {
  europe: { climate: 'meadow', moments: Object.keys(MOMENTS) },
  africa: { climate: 'savanna', moments: [HELLO, 'DRINK', 'YOUNG'] },
  mena: { climate: 'desert', moments: [HELLO, 'SLEEP', 'GOLDEN'] },
  siberia: { climate: 'taiga', moments: [HELLO, 'PLAY', 'NIGHT'] },
  eastasia: { climate: 'meadow', moments: [HELLO, 'DRINK', 'PLAY'] },
  southasia: { climate: 'savanna', moments: [HELLO, 'SLEEP', 'YOUNG'] },
  seasia: { climate: 'jungle', moments: [HELLO, 'DRINK', 'YAWN'] },
  oceania: { climate: 'steppe', moments: [HELLO, 'PLAY', 'SLEEP'] },
  northamerica: { climate: 'steppe', moments: [HELLO, 'YAWN', 'YOUNG'] },
  centralamerica: { climate: 'jungle', moments: [HELLO, 'DRINK', 'NIGHT'] },
  southamerica: { climate: 'jungle', moments: [HELLO, 'PLAY', 'GOLDEN'] },
  polar: { climate: 'ice', moments: [HELLO, 'YOUNG', 'NIGHT'] },
};

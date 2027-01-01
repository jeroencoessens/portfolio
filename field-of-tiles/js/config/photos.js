/** Photos: what an animal can be doing on one, and the film rolls that show it. */

/**
 * The first one you take yourself, when you meet. `roll` is what a film roll full of the others is called, and `foil`
 * its colour. With `light` you only see it then, see DAY in look.js.
 */
export const MOMENTS = {
  HELLO: { icon: 'hello', name: 'Says hello' },
  DRINK: { icon: 'drink', name: 'Drinking', roll: 'At the water', foil: '#1f9fc4' },
  PLAY: { icon: 'butterfly', name: 'Playing', roll: 'Free to play', foil: '#ee7d2f' },
  SLEEP: { icon: 'sleep', name: 'Asleep', roll: 'Sleepyheads', foil: '#6558cf' },
  YAWN: { icon: 'yawn', name: 'Yawning', roll: 'Big yawns', foil: '#d9506f' },
  YOUNG: { icon: 'young', name: 'Little ones', roll: 'Growing up', foil: '#5fae33' },
  GOLDEN: { icon: 'golden', name: 'Golden light', roll: 'The golden hour', foil: '#efb01c', light: 'golden' },
  NIGHT: { icon: 'night', name: 'By night', roll: 'After dark', foil: '#2c4391', light: 'night' },
};
export const HELLO = 'HELLO';
/** A roll with different moments. */
export const MIX = { icon: 'film', roll: 'Everyday life', foil: '#2f9c7c' };
/** What the first roll shows: where land is free, somebody can sleep. */
export const FIRST = 'SLEEP';
/** Photos on a roll. */
export const FRAMES = 3;

/** The land in the pictures of a region: a key of CLIMATES in look.js. */
export const LANDS = {
  europe: 'meadow',
  africa: 'savanna',
  mena: 'desert',
  siberia: 'taiga',
  eastasia: 'meadow',
  southasia: 'savanna',
  seasia: 'jungle',
  oceania: 'steppe',
  northamerica: 'steppe',
  centralamerica: 'jungle',
  southamerica: 'jungle',
  polar: 'ice',
};

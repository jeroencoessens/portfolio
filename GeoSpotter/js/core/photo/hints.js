// Which hint the photo game gives, and when: one at a time, and fewer of them as you take more photos (CONFIG.SNAP.HINTS). A new player
// only reads "tap when the ring lands on the line". Then you're shown how to draw a circle, once each time you play until you've drawn one. An animal that wants to be
// photographed in a way that's new to you says how. A photo that failed says what would have helped. What they say: the `tip` of a bonus
// and of an approach, and WORDS.photo. ui/photo/tips.js shows them.

import { isStill } from '../wildlife/groups.js';

/** The bonuses there are to get. sunny: there's a sun to have behind you */
const bonusesOf = ({ plant, sunny }, rules) => (plant ? rules.PLANT.BONUSES : Object.keys(rules.BONUSES)).filter((b) => sunny || b !== 'light');

/** Of these, what's explained in words. How you draw a circle is something you see. */
const bonusesIn = (o, rules) => bonusesOf(o, rules).filter((b) => b !== 'hand' && b !== 'beat');

/**
 * The shot list of a species: every bonus there is to get with it, in the order of CONFIG.SNAP.BONUSES. Once you've had them all, its photos are on a finer film
 * for good (core/collection/collection.js observe, core/film/finish.js).
 */
export const shotList = (entry, { GROUPS, SNAP }) => bonusesOf({ plant: isStill(GROUPS, entry), sunny: entry.time.some((t) => t !== 'night') }, SNAP);

/**
 * The hint an encounter starts with: 'rings', 'plant', 'circle', 'beat', 'scent', 'red', 'approach', another bonus, or none (null).
 * @param {{plant:boolean, sunny:boolean, photos:number, approach:string, newApproach:boolean, scents:number, scented:number, drawn:number, shown:boolean, chance:number}} o
 *   sunny: there's a sun to have behind you; photos: how many you've taken, and drawn of them with a circle; shown: you've seen how, since you started the game;
 *   approach: how it wants to be photographed (data/wildlife/types.js), newApproach: no photo of a species like that; scents: how many you have, scented: how many you used; chance: PhotoSession.chance() as it opens
 */
export function firstHint({ plant, sunny, photos, approach, newApproach, scents, scented, drawn, shown, chance }, rules) {
  const { RINGS, PLANT, CIRCLE, BEAT, APPROACH, LAST, RED, EVERY } = rules.HINTS;
  if (photos < (plant ? PLANT : RINGS)) return plant ? 'plant' : 'rings';
  if (!plant && photos >= CIRCLE && !drawn && !shown) return 'circle';
  if (!plant && drawn && drawn <= BEAT) return 'beat'; // now that you can: when to close it
  if (!plant && photos % EVERY === 0 && scents && !scented) return 'scent';
  if (photos <= LAST && chance < RED) return 'red';
  if ((newApproach || photos < APPROACH) && !(sunny && approach === 'night')) return 'approach'; // how to do it in the dark is for the dark
  const those = bonusesIn({ plant, sunny }, rules);
  return photos <= LAST && those.length ? those[photos % those.length] : null;
}

/**
 * It moved: what would have helped most, of what you can do about it now: 'space', 'film', 'scent', 'circle', 'round' or 'moment' (WORDS.photo.helps).
 * @param {{edgy:boolean, faster:boolean, scents:number, scented:boolean, circle:number|null}} o  faster: you carry faster film; circle: the grade of the one you drew
 */
export function whatHelps({ edgy, faster, scents, scented, circle }, { CIRCLE: { FROM } }) {
  if (edgy) return 'space';
  if (circle !== null && circle < FROM.hand) return 'round'; // a poor one is worse than a tap
  if (faster) return 'film';
  if (scents && !scented) return 'scent';
  if (circle === null) return 'circle';
  return circle < FROM.sharp ? 'round' : 'moment';
}

/** Does this bonus explain itself as it comes up? (Once per encounter: that's for who shows it.) */
export function explains(bonus, { plant, sunny, photos }, rules) {
  const those = bonusesIn({ plant, sunny }, rules);
  if (photos > rules.HINTS.LAST || !those.includes(bonus)) return false;
  return those.length === 1 || photos >= rules.HINTS.FROM[bonus]; // a plant has only one to explain
}

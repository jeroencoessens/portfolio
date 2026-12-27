// Which hint the photo game gives, and when (CONFIG.SNAP.HINTS): one at a time, and fewer as you take more photos.

import { isStill } from '../wildlife/groups.js';

/** The bonuses there are to get. sunny: there's a sun to have behind you */
const bonusesOf = ({ plant, sunny }, rules) => (plant ? rules.PLANT.BONUSES : Object.keys(rules.BONUSES)).filter((b) => sunny || b !== 'light');

/** …of which these are explained in words. */
const bonusesIn = (o, rules) => bonusesOf(o, rules).filter((b) => b in rules.HINTS.FROM);

/** Every bonus there is to get with a species, in the order of CONFIG.SNAP.BONUSES. */
export const shotList = (entry, { GROUPS, SNAP }) => bonusesOf({ plant: isStill(GROUPS, entry), sunny: entry.time.some((t) => t !== 'night') }, SNAP);

/**
 * The hint an encounter opens with, or the id of a bonus to explain; null: none.
 * photos: how many you took; drawn: …with a circle; shown: you saw how to draw one since the game started; newApproach: you have no photo of a
 * species with this approach; scents: how many you have; scented: how many you used; chance: PhotoSession.chance()
 */
export function firstHint({ plant, sunny, photos, approach, newApproach, scents, scented, drawn, shown, chance }, rules) {
  const { RINGS, PLANT, CIRCLE, BEAT, APPROACH, LAST, RED, EVERY } = rules.HINTS;
  if (photos < (plant ? PLANT : RINGS)) return plant ? 'plant' : 'rings';
  if (!plant && photos >= CIRCLE && !drawn && !shown) return 'circle';
  if (!plant && drawn && drawn <= BEAT) return 'beat';
  if (!plant && photos % EVERY === 0 && scents && !scented) return 'scent';
  if (photos <= LAST && chance < RED) return 'red';
  if ((newApproach || photos < APPROACH) && !(sunny && approach === 'night')) return 'approach'; // that of 'night' is about the dark
  const those = bonusesIn({ plant, sunny }, rules);
  return photos <= LAST && those.length ? those[photos % those.length] : null;
}

/**
 * It moved: what would have helped most, as a key of WORDS.photo.helps.
 * faster: you carry a faster film; scented: you used a scent on it; circle: the grade of the one you drew; null: you tapped
 */
export function whatHelps({ edgy, faster, scents, scented, circle }, { CIRCLE: { FROM } }) {
  if (edgy) return 'space';
  if (circle !== null && circle < FROM.hand) return 'round'; // a poor one is worse than a tap
  if (faster) return 'film';
  if (scents && !scented) return 'scent';
  if (circle === null) return 'circle';
  return circle < FROM.sharp ? 'round' : 'moment';
}

/** Is this bonus explained when it comes up? */
export function explains(bonus, { plant, sunny, photos }, rules) {
  const those = bonusesIn({ plant, sunny }, rules);
  if (photos > rules.HINTS.LAST || !those.includes(bonus)) return false;
  return those.length === 1 || photos >= rules.HINTS.FROM[bonus]; // a plant has only one
}

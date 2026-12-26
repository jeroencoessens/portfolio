// Which hint the photo game gives, and when: one at a time, and fewer of them as you take more photos (CONFIG.SNAP.HINTS). A new player
// only reads "tap when the ring lands on the line". An animal that wants to be photographed in a way that's new to you says how, and what you've never
// done (turning the lens, using a scent) you hear about now and then until you have. A photo that failed says what would have helped. What they say: the `tip` of a bonus
// and of an approach, and WORDS.photo. ui/photo/tips.js shows them.

/** The bonuses there are to explain. No sun: no good light. Turning the lens has its own turn. */
const bonusesIn = ({ plant, sunny }, rules) => (plant ? rules.PLANT.BONUSES : Object.keys(rules.BONUSES)).filter((b) => b !== 'hand' && (sunny || b !== 'light'));

/**
 * The hint an encounter starts with: 'rings', 'plant', 'scent', 'hand', 'red', 'approach', a bonus, or none (null).
 * @param {{plant:boolean, sunny:boolean, photos:number, newApproach:boolean, scents:number, scented:number, byHand:number, chance:number}} o
 *   sunny: there's a sun to have behind you; photos: how many you've taken, and byHand of them by hand; newApproach: none of a species with this approach;
 *   scents: how many you have, scented: how many you used; chance: PhotoSession.chance() as it opens
 */
export function firstHint({ plant, sunny, photos, newApproach, scents, scented, byHand, chance }, rules) {
  const { RINGS, PLANT, APPROACH, LAST, RED, HAND, EVERY } = rules.HINTS;
  if (photos < (plant ? PLANT : RINGS)) return plant ? 'plant' : 'rings';
  const turn = plant ? null : photos % EVERY; // what you've never done comes by in turn
  if (turn === 0 && photos >= HAND && !byHand) return 'hand';
  if (turn === 1 && scents && !scented) return 'scent';
  if (photos <= LAST && chance < RED) return 'red';
  if (newApproach || photos < APPROACH) return 'approach';
  const those = bonusesIn({ plant, sunny }, rules);
  return photos <= LAST && those.length ? those[photos % those.length] : null;
}

/**
 * It moved: what would have helped most, of what you can do about it now: 'space', 'film', 'scent', 'hand' or 'moment' (WORDS.photo.helps).
 * @param {{edgy:boolean, faster:boolean, scents:number, scented:boolean, hand:boolean}} o  faster: you carry faster film; hand: you turned the lens
 */
export function whatHelps({ edgy, faster, scents, scented, hand }) {
  if (edgy) return 'space';
  if (faster) return 'film';
  if (scents && !scented) return 'scent';
  return hand ? 'moment' : 'hand';
}

/** Does this bonus explain itself as it comes up? (Once per encounter: that's for who shows it.) */
export function explains(bonus, { plant, sunny, photos }, rules) {
  const those = bonusesIn({ plant, sunny }, rules);
  if (photos > rules.HINTS.LAST || !those.includes(bonus)) return false;
  return those.length === 1 || photos >= rules.HINTS.FROM[bonus]; // a plant has only one to explain
}

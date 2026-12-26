// Which hint the photo game gives, and when: one at a time, and fewer of them as you take more photos (CONFIG.SNAP.HINTS). A new player
// only reads "tap when the rings meet". An animal that wants to be photographed in a way that's new to you always says how. What they say:
// the `tip` of a bonus and of an approach. ui/photo/tips.js shows them.

/** The bonuses there are to explain. No sun: no good light. */
const bonusesIn = ({ plant, sunny }, rules) => (plant ? rules.PLANT.BONUSES : Object.keys(rules.BONUSES)).filter((b) => sunny || b !== 'light');

/**
 * The hint an encounter starts with: 'rings', 'plant', 'approach', a bonus, or none (null).
 * @param {{plant:boolean, sunny:boolean, photos:number, newApproach:boolean}} o
 *   sunny: there's a sun to have behind you; photos: how many you've taken; newApproach: none of a species with this approach
 */
export function firstHint({ plant, sunny, photos, newApproach }, rules) {
  const { RINGS, PLANT, APPROACH, LAST } = rules.HINTS;
  if (photos < (plant ? PLANT : RINGS)) return plant ? 'plant' : 'rings';
  if (newApproach || photos < APPROACH) return 'approach';
  const those = bonusesIn({ plant, sunny }, rules);
  return photos <= LAST && those.length ? those[photos % those.length] : null;
}

/** Does this bonus explain itself as it comes up? (Once per encounter: that's for who shows it.) */
export function explains(bonus, { plant, sunny, photos }, rules) {
  const those = bonusesIn({ plant, sunny }, rules);
  if (photos > rules.HINTS.LAST || !those.includes(bonus)) return false;
  return those.length === 1 || photos >= rules.HINTS.FROM[bonus]; // a plant has only one to explain
}

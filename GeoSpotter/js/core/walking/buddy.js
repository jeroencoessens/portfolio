// What your walking buddy does for you, and its mood, by CONFIG.MOVEMENT.BUDDY (`rules`). Its bond and its gifts: core/walking/movement.js.

import { kinOf } from '../wildlife/groups.js';
import { isMoving } from './distance.js';

/** Is your bond strong enough for this one? perk: an id of PERKS; level: bondLevel() of movement.js */
export const hasPerk = (perk, level, { PERKS }) => PERKS.slice(0, level).some(({ id }) => id === perk);

/** What Movement.credit() has to know of it. Its favourite biome is its first. */
export const buddyInfo = (entry) => (entry ? { rarity: entry.rarity, favourite: entry.biomes[0] } : null);

/** Does it notice this animal from afar? paired: the two are a pair */
export const senses = ({ level, buddy, entry, distanceM, paired = false }, rules) =>
  !!buddy && hasPerk('senses', level, rules) && distanceM <= rules.SENSE_RADIUS_M && (paired || kinOf(entry) === kinOf(buddy));

/** How many times surer a photo of this animal is to be sharp. */
export const calmFactor = ({ level, buddy, entry }, rules) => (buddy && hasPerk(kinOf(entry) === kinOf(buddy) ? 'calmsKin' : 'calmsAll', level, rules) ? rules.CALM : 1);

export class BuddyMood {
  constructor(rules) {
    this.rules = rules;
    this.stillSince = 0;
  }

  /** now: ms. @returns {'happy'|'calm'|'sleepy'} */
  update(now, speedMps, biome, buddy) {
    if (isMoving(speedMps) || !this.stillSince) this.stillSince = now;
    if (now - this.stillSince > this.rules.SLEEPY_AFTER_S * 1000) return 'sleepy';
    return buddy && biome === buddy.biomes[0] ? 'happy' : 'calm';
  }
}

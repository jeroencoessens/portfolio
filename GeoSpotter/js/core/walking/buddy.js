// The walking buddy's perks and moods (the bond itself, hearts and gifts, is in core/walking/movement.js).
// Bond level N unlocks MOVEMENT.BUDDY.PERKS[N − 1]:
//   1 gifts (movement.js) · 2 senses its kind, and the other half of its pair · 3 its kind stays calmer · 4 best friends
// "Its kind" is its group of life, or its wild kin's for a farm animal (kinOf in core/wildlife/groups.js).
// Moods without text: happy in its favourite biome, sleepy after standing still. Pure; port 1:1.

import { kinOf } from '../wildlife/groups.js';

const SENSE_LEVEL = 2;
const CALM_LEVEL = 3;
const FRIENDS_LEVEL = 4;
const MOVING_MPS = 0.4; // slower than this counts as standing still

/** What Movement.credit needs to grow the bond: the buddy's rarity and favourite biome (its first). */
export const buddyInfo = (entry) => (entry ? { rarity: entry.rarity, favourite: entry.biomes[0] } : null);

/** Level 2: within SENSE_RADIUS_M it notices its own kind, and the other half of a pair it's in (paired), even out of reach. */
export const senses = ({ level, buddy, entry, distanceM, paired = false }, rules) =>
  !!buddy && level >= SENSE_LEVEL && distanceM <= rules.SENSE_RADIUS_M && (paired || kinOf(entry) === kinOf(buddy));

/** Level 3: animals of the buddy's kind are calmer, so a photo is this many times surer to be sharp (core/photo/photo.js chanceOf). */
export const calmFactor = ({ level, buddy, entry }, rules) => (buddy && level >= CALM_LEVEL && kinOf(entry) === kinOf(buddy) ? rules.CALM : 1);

/** Level 4: every species photographed together gets a heart in the collection. */
export const bestFriends = (level, buddy) => !!buddy && level >= FRIENDS_LEVEL;

/** The buddy's mood: sleepy after standing still SLEEPY_AFTER_S, happy in its favourite biome, else calm. */
export class BuddyMood {
  constructor(rules) {
    this.rules = rules; // CONFIG.MOVEMENT.BUDDY
    this.stillSince = 0;
  }

  /** @returns {'happy'|'calm'|'sleepy'} */
  update(now, speedMps, biome, buddy) {
    if (speedMps > MOVING_MPS || !this.stillSince) this.stillSince = now;
    if (now - this.stillSince > this.rules.SLEEPY_AFTER_S * 1000) return 'sleepy';
    return buddy && biome === buddy.biomes[0] ? 'happy' : 'calm';
  }
}

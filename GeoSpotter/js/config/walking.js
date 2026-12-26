// What walking gives: signposts, goals, badges, and the buddy.

import { CARE } from './care.js';

// Movement rewards, web phase (docs/MOVEMENT-REWARDS.md). Only distance moved WITH THE GAME
// OPEN counts (a browser can't count anything while closed). Demo-mode walking counts too, so
// the loop can be tried at a desk; teleports and GPS jumps never do.
export const MOVEMENT = {
  // Speed bands (m/s): walk ≤ 2.0, run ≤ 5.5, bike ≤ 8.3, faster = vehicle.
  BANDS: { WALK_MAX: 2.0, RUN_MAX: 5.5, BIKE_MAX: 8.3 },
  BAND_CREDIT: { walk: 1, run: 1, bike: 0.5, vehicle: 0 }, // share of the distance that counts
  STEP_M: 5, // distance is credited in steps of at least this…
  JUMP_M: 60, // …and a single step longer than this is a GPS jump or a teleport: ignored
  MIN_SPEED_MPS: 0.25, // slower than this is GPS drift while standing still
  FAST_HINT_S: 20, // moving faster than a walk this long shows the running/biking pill
  // Trail markers: a signpost pops up every km with a small reward (one after the other), max per day.
  MARKER_DROPS: [{ film: 2 }, { meal: 1 }, { film: 2 }, { meal: 1 }, { roll: 1 }],
  MARKERS_PER_DAY: 15,
  // Weekly goals (Monday 00:00 local). `foster` = an extra care slot.
  WEEKLY_KM: [5, 25, 50],
  WEEKLY_REWARDS: {
    5: { film: 10, meal: 3, roll: 1 },
    25: { film800: 8, foster: 1, roll: 1 },
    50: { film3200: 5, roll: 2 },
  },
  CALENDAR_KM: [1, 3], // a day in the calendar gets darker from here, and again from here
  LONG_WALK_KM: 5, // a day with this much gets a little badge in the calendar
  BADGES_KM: [10, 50, 100, 500, 1000], // lifetime distance badges
  BIOME_BADGE_KM: 100, // and one per biome
  BUDDY: {
    // Any animal from your collection that can walk with you (GROUPS[g].buddy: no plants, fungi or fish).
    M_PER_HEART: { 1: 1000, 2: 2000, 3: 3000, 4: 5000 }, // by rarity
    FAVOURITE_MULTIPLIER: 2, // walking in its favourite biome (its first catalogue biome)
    LEVELS: [5, 15, 40, 100], // hearts for bond levels 1–4
    // What each bond level unlocks (shown in the buddy card). {gift} and {sense} are filled in
    // from GIFT_EVERY_M and SENSE_RADIUS_M (ui/walking/buddy.js perkLabel), so the text follows the numbers.
    PERKS: [
      { icon: 'ui:gift', label: 'Brings a gift every {gift}' },
      { icon: 'ui:sparkles', label: 'Senses its kind, and its other half, within {sense}' },
      { icon: 'ui:heart', label: 'Its kind stays calmer: a greener ring' },
      { icon: 'ui:award', label: 'Best friends: photos you take together get a heart' },
    ],
    GIFT_EVERY_M: 2000,
    GIFT_DROPS: { film: [1, 2], pollen: [100, 200] }, // what it finds, and what hangs in its coat
    SENSE_RADIUS_M: 160, // well past PROXIMITY.RADIUS_M: what's in reach is gold already
    CALM: 1.25, // photos of its kind are this many times surer to be sharp
    SLEEPY_AFTER_S: 120, // curls up when you stand still this long
    SCALE: 0.85, // relative to a wild spawn's size
  },
  CARE,
};

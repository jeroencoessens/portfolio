// What walking gives: signposts, goals, badges, and the buddy.

import { CARE } from './care.js';

export const MOVEMENT = {
  BANDS: { WALK_MAX: 2.0, RUN_MAX: 4.2, BIKE_MAX: 8.3 }, // m/s; faster is a vehicle. A bike in a city goes 14 to 20 km/h, most runners 8 to 14
  BAND_CREDIT: { walk: 1, run: 1, bike: 0.5, vehicle: 0 }, // share of the distance that counts
  STEP_M: 5, // distance is credited in steps of at least this…
  JUMP_M: 60, // …and a single step longer than this is a GPS jump or a teleport: ignored
  MIN_SPEED_MPS: 0.25, // slower than this is GPS drift while standing still
  FAST_HINT_S: 20, // faster than a walk for this long, and the screen says what still counts
  // A signpost every km: what they give, in turns, and how many a day at most.
  MARKER_DROPS: [{ film: 3 }, { film800: 1 }, { film: 3 }, { film800: 1 }, { roll: 1 }],
  MARKERS_PER_DAY: 15,
  WEEKLY_KM: [5, 25, 50], // goals from Monday 00:00 (local) on
  WEEKLY_REWARDS: {
    5: { film: 10, roll: 1 },
    25: { film800: 8, roll: 1 },
    50: { film3200: 5, roll: 2 },
  },
  CALENDAR_KM: [1, 3], // a day in the calendar gets darker from here, and again from here
  LONG_WALK_KM: 5, // a day with this much gets a little badge in the calendar
  BADGES_KM: [10, 50, 100, 500, 1000], // lifetime distance badges
  BIOME_BADGE_KM: 100, // and one per biome
  BUDDY: {
    M_PER_HEART: { 1: 1000, 2: 2000, 3: 3000, 4: 5000 }, // by rarity
    FAVOURITE_MULTIPLIER: 2, // walking in its favourite biome (its first catalogue biome)
    LEVELS: [5, 15, 40, 100], // hearts for bond levels 1–4
    // What each bond level adds, from the first (core/walking/buddy.js hasPerk). {gift} and {sense}: GIFT_EVERY_M and SENSE_RADIUS_M.
    PERKS: [
      { id: 'gifts', icon: 'ui:gift', label: 'Brings a gift every {gift}' },
      { id: 'senses', icon: 'ui:sparkles', label: 'Senses its kind, and its other half, within {sense}' },
      { id: 'calmsKin', icon: 'ui:heart', label: 'Its kind stays calmer: a greener ring' },
      { id: 'calmsAll', icon: 'ui:award', label: 'Best friends: every animal stays calmer' },
    ],
    GIFT_EVERY_M: 2000,
    GIFT_DROPS: { film: [1, 2], pollen: [100, 200] }, // what it finds, and what hangs in its coat
    SENSE_RADIUS_M: 160, // more than PROXIMITY.RADIUS_M: what's in reach is gold already
    CALM: 1.25, // photos of its kind (of best friends: of any animal) are this many times surer to be sharp
    SLEEPY_AFTER_S: 120, // curls up when you stand still this long
    SCALE: 0.85, // relative to a wild spawn's size
  },
  CARE,
};

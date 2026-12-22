// The photo game's rules (Observe): how the focus ring moves, which shot a tap makes, which
// bonuses count, how nervous the animal gets, how likely it is to startle, and what a photo
// pays. Pure functions over CONFIG.SNAP (`rules`); core/photo-session.js runs one encounter with
// them, app/photo.js pays the rewards. Port 1:1. Which entries are plants (the calm mode):
// core/groups.js isStill.
//
// The animal stays put (build 13): it keeps its heading and never runs out of frame. Walking
// around it (dragging sideways orbits the camera) is what can unsettle it: fast orbiting raises
// nervousness, and a startle (escapeChance) just loses that shot.

/**
 * The ring's size relative to the target ring (1 = on the outline) at a given angle.
 * Animals: a breath that lingers near the target (a sine with a flattened middle).
 * Plants: an even pull in and out (a triangle wave), starting out of focus.
 */
export function ringScale(angle, plant, rules) {
  if (plant) {
    const phase = (angle / (2 * Math.PI)) % 1;
    return 1 + 0.55 * (1 - 4 * Math.abs(phase - 0.5));
  }
  const R = rules.RING;
  const s = Math.sin(angle);
  return 1 + R.AMPLITUDE * Math.sign(s) * Math.abs(s) ** R.DWELL;
}

/** Ring speed (radians per second) and focus window (before film) for an entry. */
export function ringFor(entry, plant, rules) {
  return plant
    ? { speed: (2 * Math.PI) / rules.PLANT.FOCUS_PULL_S, window: rules.PLANT.WINDOW }
    : { speed: rules.RING.SPEED[entry.rarity] || rules.RING.SPEED[2], window: rules.RING.WINDOW[entry.rarity] || rules.RING.WINDOW[2] };
}

/**
 * The shot a tap makes: d = how far the ring was from the target (|scale − 1|), w = the focus
 * window. Inner third Perfect, middle Sharp, outer Clear; outside the window an animal is blurry
 * (null) and a plant still a Clear shot.
 */
export function shotTier(d, w, plant) {
  if (d < w / 3) return 'perfect';
  if (d < (2 * w) / 3) return 'sharp';
  if (d < w || plant) return 'clear';
  return null;
}

/** Bonuses this shot earns: {moment, zoom, light} → ['moment', 'closeup', 'light'] (plants: light only). */
export function bonusesFor({ moment, zoom, light }, plant, rules) {
  const allowed = plant ? rules.PLANT.BONUSES : Object.keys(rules.BONUSES);
  const got = [];
  if (moment) got.push('moment');
  if (zoom >= rules.CLOSEUP_ZOOM) got.push('closeup');
  if (light) got.push('light');
  return got.filter((b) => allowed.includes(b));
}

/** Good light: the sun is up (or only just below the horizon) and behind you, so the animal is lit. */
export const goodLight = ({ sunAltitude, sunBehindDeg }, rules) => sunAltitude > rules.LIGHT_MIN_ALT && sunBehindDeg < rules.LIGHT_ANGLE;

/**
 * How fast the photographer walks around the animal, 0…1: |orbit speed| / NERVOUS.MOVE_FULL_DEG_S,
 * capped at 1. degPerS: degrees of orbit per second (the drag's yaw change, smoothed by the screen).
 */
export const orbitMoving = (degPerS, rules) => Math.min(1, Math.abs(degPerS) / rules.NERVOUS.MOVE_FULL_DEG_S);

/**
 * Nervousness after dt seconds, 0…1. It rises while close (zoom past CLOSE_FROM) and while moving
 * (moving 0…1, see orbitMoving), each less (× BERRY) with a berry; it settles only while neither close
 * nor moving.
 */
export function nervousnessStep(nervous, { zoom, berried, moving = 0 }, dt, rules) {
  const N = rules.NERVOUS;
  const close = Math.max(0, (zoom - N.CLOSE_FROM) / (1 - N.CLOSE_FROM));
  const move = Math.min(1, Math.max(0, moving || 0));
  const calm = berried ? N.BERRY : 1;
  const next = nervous + (close * N.CLOSE_RATE * calm + move * N.MOVE_RATE * calm - N.SETTLE_RATE * (1 - close) * (1 - move)) * dt;
  return Math.min(1, Math.max(0, next));
}

/**
 * Chance an animal startles as the shutter clicks (that shot is lost, nothing is recorded; try
 * again): base by rarity × shot tier × film × berry × buddy calm × nervousness (×ESCAPE_CALM calm …
 * ×ESCAPE_NERVOUS nervous). Plants: 0.
 * @param {{rarity:number, tier:string, filmEscape:number, berried:boolean, calm:number, nervous:number, plant:boolean}} o
 * @param {object} rules      CONFIG.SNAP
 * @param {number} berryEscape CONFIG.BERRY_EFFECT.ESCAPE
 */
export function escapeChance({ rarity, tier, filmEscape = 1, berried, calm = 1, nervous, plant }, rules, berryEscape) {
  if (plant) return 0;
  const N = rules.NERVOUS;
  return (
    rules.ESCAPE_BASE[rarity] *
    rules.TIERS[tier].escape *
    filmEscape *
    (berried ? berryEscape : 1) *
    calm *
    (N.ESCAPE_CALM + (N.ESCAPE_NERVOUS - N.ESCAPE_CALM) * nervous)
  );
}

/**
 * What a photo pays: base XP by rarity (×2 for a new species) + the tier + each bonus; pollen
 * scales with the tier and every bonus adds to it.
 * @param {number} basePoints  SPAWNS.POINTS[rarity]
 */
export function photoRewards({ rarity, first, tier, bonuses }, rules, basePoints) {
  const T = rules.TIERS[tier];
  const base = (basePoints || 10) * (first ? 2 : 1);
  const xp = base + T.xp + bonuses.reduce((n, b) => n + rules.BONUSES[b].xp, 0);
  const pollen = Math.round((rules.POLLEN[rarity] || 25) * (T.pollen + bonuses.reduce((n, b) => n + rules.BONUSES[b].pollen, 0)));
  return { base, xp, pollen };
}

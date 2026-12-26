// The photo game's rules (Observe): how the focus ring closes in, which shot a tap makes, how likely it is that the photo comes out sharp, which
// bonuses count, how nervous the animal gets, and what a photo pays. Pure functions over CONFIG.SNAP (`rules`);
// core/photo/photo-session.js runs one encounter with them, app/photo/photo.js pays the rewards. Port 1:1. Which entries are plants
// (the calm mode): core/wildlife/groups.js isStill.
//
// The animal stays put (build 13): it keeps its heading and never runs out of frame. Two things decide a photo: your timing (shotTier), and whether it
// holds still (chanceOf). The colour of the ring is that chance, so whatever makes it better or worse you see at once: one thing to watch.

import { clamp } from '../base/maths.js';

/**
 * The ring's size next to the line's (1 = on it), `phase` 0…1 of the way through one time closing in. Round an animal it comes from outside, at one
 * pace; round a plant the corners go in and out, starting out of focus.
 */
export function ringAt(phase, plant, { RING, PLANT }) {
  return plant ? 1 + PLANT.SWING * (1 - 4 * Math.abs(phase - 0.5)) : RING.FROM + (RING.TO - RING.FROM) * phase;
}

/** How many seconds one time closing in takes: its heartbeat. */
export function beatOf({ rarity, approach, nervous }, plant, { RING, APPROACH, PLANT }) {
  return plant ? PLANT.FOCUS_PULL_S : (RING.BEAT_S[rarity] / APPROACH[approach].RING) * (1 - RING.HURRY * nervous);
}

/** In focus while the ring is less than this from the line. */
export const windowOf = (rarity, plant, { RING, PLANT }) => (plant ? PLANT.WINDOW : RING.WINDOW[rarity]);

/**
 * The shot a tap makes: d = how far the ring was from the line (|scale − 1|), w = the focus window. null = a miss; not for a plant. By hand it's Perfect
 * or Great, or a miss.
 */
export function shotTier(d, w, { plant = false, hand = false }, { RING: { PARTS } }) {
  if (d < w * PARTS.perfect) return 'perfect';
  if (d < w * PARTS.sharp) return 'sharp';
  return plant || (d < w && !hand) ? 'clear' : null;
}

/**
 * How likely it is that it holds still while the shutter is open, 0…1 (CHANCE). Without a tier: what you know before you tap, the colour of the ring.
 * @param {{rarity:number, shy:number, plant:boolean, nervous:number, calm:number, daylight:string, film:{sure:number, dark:number},
 *          light:boolean, moment:boolean, scented:boolean, hand:boolean, tier?:string}} o
 *   calm: your buddy calms its own kind (core/walking/buddy.js); film: ITEMS[id].film; light: goodLight()
 */
export function chanceOf({ rarity, shy, plant, nervous, calm, daylight, film, light, moment, scented, hand, tier }, { CHANCE: C, TIERS }) {
  if (plant) return 1;
  const mood = C.MOOD[0] + (C.MOOD[1] - C.MOOD[0]) * nervous;
  const dark = 1 - (1 - C.DARK[daylight]) * film.dark;
  const times = mood * dark * calm * film.sure * (light ? C.LIGHT : 1) * (moment ? C.MOMENT : 1) * (scented ? C.SCENT : 1) * (hand ? C.HAND : 1) * (tier ? TIERS[tier].sure : 1);
  return 1 - (1 - C.START[rarity] / (1 + C.SHY * (shy - 1))) ** times;
}

/** The colour of the ring at this chance: this `share` of the way from one crayon to the next, {from, to, share}. */
export function hueOfChance(chance, { CHANCE: { HUES } }) {
  const i = HUES.findIndex(([at]) => chance <= at);
  if (i <= 0) return { from: HUES.at(i)[1], to: HUES.at(i)[1], share: 0 }; // before the first, or past the last
  const [[a, from], [b, to]] = [HUES[i - 1], HUES[i]];
  return { from, to, share: (chance - a) / (b - a) };
}

/**
 * What becomes of the photo. It's certain as soon as you took it; the screen only tells it step by step.
 * @param {number} roll  luck, 0…1
 * @returns {{sharp:boolean, steps:number}} steps: how many it takes until it's sharp, or how many it gets before it turns out that it moved
 */
export function develop(roll, chance, { CHANCE: { STEPS, CERTAIN } }) {
  if (roll < chance) return { sharp: true, steps: chance < CERTAIN ? STEPS : 1 };
  return { sharp: false, steps: Math.min(STEPS - 1, Math.floor((STEPS * (1 - roll)) / (1 - chance))) }; // the nearer it was, the further it gets
}

/** Bonuses this shot earns: {ease, moment, zoom, light, hand} → ['ease', 'moment', 'closeup', 'light', 'hand'] (plants: some of them). */
export function bonusesFor({ ease, moment, zoom, light, hand }, plant, rules) {
  const got = { ease, moment, closeup: zoom >= rules.CLOSEUP_ZOOM, light, hand };
  return Object.keys(rules.BONUSES).filter((b) => got[b] && (!plant || rules.PLANT.BONUSES.includes(b)));
}

/** Good light: the sun is up (or only just below the horizon) and behind you, so the animal is lit. */
export const goodLight = ({ sunAltitude, sunBehindDeg }, rules) => sunAltitude > rules.LIGHT_MIN_ALT && sunBehindDeg < rules.LIGHT_ANGLE;

/**
 * How fast the photographer walks around the animal, 0…1: |orbit speed| / NERVOUS.MOVE_FULL_DEG_S,
 * capped at 1. degPerS: degrees of orbit per second (the drag's yaw change, smoothed by the screen).
 */
export const orbitMoving = (degPerS, rules) => Math.min(1, Math.abs(degPerS) / rules.NERVOUS.MOVE_FULL_DEG_S);

/** Is it at ease: is its heart still green? */
export const atEase = (nervous, rules) => nervous <= rules.NERVOUS.METER[0];

/**
 * Nervousness after dt seconds, 0…1. It rises while close (zoom past CLOSE_FROM) and while moving (moving 0…1, see
 * orbitMoving), for some animals more than for others (APPROACH) and less while you smell of the place; it settles only while neither
 * close nor moving.
 */
export function nervousnessStep(nervous, { zoom, moving = 0, approach, scented = false }, dt, rules) {
  const N = rules.NERVOUS;
  const { CLOSE, MOVE } = rules.APPROACH[approach];
  const close = Math.max(0, (zoom - N.CLOSE_FROM) / (1 - N.CLOSE_FROM));
  const move = clamp(moving);
  const rise = (close * N.CLOSE_RATE * CLOSE + move * N.MOVE_RATE * MOVE) * (scented ? rules.SCENT.NERVES : 1);
  return clamp(nervous + (rise - N.SETTLE_RATE * (1 - close) * (1 - move)) * dt);
}

/**
 * What a photo pays: base XP by rarity (×2 for a new species) + the tier + each bonus; pollen
 * scales with the tier and every bonus adds to it. All of that more for a shy one, and on film with a fine grain.
 * @param {{rarity:number, shy:number, first:boolean, tier:string, bonuses:string[], film:string}} o  film: ITEMS id
 * @param {object} config  CONFIG
 */
export function photoRewards({ rarity, shy, first, tier, bonuses, film }, { SNAP, SPAWNS, SHYNESS, ITEMS }) {
  const T = SNAP.TIERS[tier];
  const times = SHYNESS.PAY[shy - 1] * ITEMS[film].film.pay;
  const xp = SPAWNS.POINTS[rarity] * (first ? 2 : 1) + T.xp + bonuses.reduce((n, b) => n + SNAP.BONUSES[b].xp, 0);
  const pollen = SNAP.POLLEN[rarity] * (T.pollen + bonuses.reduce((n, b) => n + SNAP.BONUSES[b].pollen, 0));
  return { xp: Math.round(xp * times), pollen: Math.round(pollen * times) };
}

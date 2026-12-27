// The photo game's rules, over CONFIG.SNAP (`rules`). Two things decide a photo: how well you took it (shotOf), and whether the animal holds
// still (chanceOf): that chance is the colour of the ring.

import { along, clamp } from '../base/maths.js';

/** The ring's size next to the line's (1: on it). phase: 0…1 of one time closing in */
export function ringAt(phase, plant, { RING, PLANT }) {
  return plant ? 1 + PLANT.SWING * (1 - 4 * Math.abs(phase - 0.5)) : RING.FROM + (RING.TO - RING.FROM) * phase;
}

/** How many seconds one time closing in takes. nervous: 0…1 */
export function beatOf({ rarity, approach, nervous }, plant, { RING, APPROACH, PLANT }) {
  return plant ? PLANT.FOCUS_PULL_S : (RING.BEAT_S[rarity] / APPROACH[approach].RING) * (1 - RING.HURRY * nervous);
}

/** In focus while the ring is less than this from the line. */
export const windowOf = (rarity, plant, { RING, PLANT }) => (plant ? PLANT.WINDOW : RING.WINDOW[rarity]);

/**
 * The shot you took. A tap is as good as its timing, and can miss (not of a plant). A circle is as good as it's round, and never misses.
 * @param {number} d  how far the ring was from the line (|its size − 1|)
 * @param {number} w  windowOf()
 * @param {{plant?:boolean, circle?:number|null}} how  circle: its grade, 0…1; null: a tap
 * @returns {{tier:string|null, beat:boolean, sure:number}}  tier: null when you missed; beat: a circle closed as the ring landed; sure: for chanceOf
 */
export function shotOf(d, w, { plant = false, circle = null }, { TIERS, RING: { PARTS }, CIRCLE: { FROM, SURE, BEAT } }) {
  const timed = d < w * PARTS.sharp;
  if (circle === null) {
    const tier = d < w * PARTS.perfect ? 'perfect' : timed ? 'sharp' : plant || d < w ? 'clear' : null;
    return { tier, beat: false, sure: tier ? TIERS[tier].sure : 0 };
  }
  const { from, to, share } = along(SURE, circle);
  const tier = circle >= FROM.perfect ? 'perfect' : circle >= FROM.sharp ? 'sharp' : 'clear';
  return { tier, beat: timed, sure: (from + (to - from) * share) * (timed ? BEAT : 1) };
}

/**
 * How likely it is that the photo is sharp, 0…1. Without `sure`: the colour of the ring, before you take it.
 * shy: 1–5; nervous: 0…1; calm: calmFactor() of core/walking/buddy.js; film: ITEMS[id].film; light: goodLight(); tries: how many films came to nothing
 * since your last sharp photo of its species; sure: shotOf()
 */
export function chanceOf({ rarity, shy, plant, nervous, calm, daylight, film, light, moment, scented, tries = 0, sure = 1 }, { CHANCE: C }) {
  if (plant) return 1;
  const mood = C.MOOD[0] + (C.MOOD[1] - C.MOOD[0]) * nervous;
  const dark = 1 - (1 - C.DARK[daylight]) * film.dark;
  const times = mood * dark * calm * film.sure * (light ? C.LIGHT : 1) * (moment ? C.MOMENT : 1) * (scented ? C.SCENT : 1) * C.AGAIN ** tries * sure;
  return 1 - (1 - C.START[rarity] / (1 + C.SHY * (shy - 1))) ** times;
}

/**
 * What becomes of the photo.
 * @param {number} roll  luck, 0…1
 * @returns {{sharp:boolean, steps:number}}  steps: how many it takes to develop, or how many it gets before you see that it moved
 */
export function develop(roll, chance, { CHANCE: { STEPS, CERTAIN } }) {
  if (roll < chance) return { sharp: true, steps: chance < CERTAIN ? STEPS : 1 };
  return { sharp: false, steps: Math.min(STEPS - 1, Math.floor((STEPS * (1 - roll)) / (1 - chance))) }; // the nearer it was, the further it gets
}

/** The ids of the bonuses a shot gets, in the order of BONUSES. zoom, circle: 0…1 */
export function bonusesFor({ ease, moment, zoom, light, circle, beat }, plant, rules) {
  const got = { ease, moment, closeup: zoom >= rules.CLOSEUP_ZOOM, light, hand: circle >= rules.CIRCLE.FROM.hand, beat };
  return Object.keys(rules.BONUSES).filter((b) => got[b] && (!plant || rules.PLANT.BONUSES.includes(b)));
}

/** Is the sun high enough, and behind you? sunBehindDeg: how many degrees it's off straight behind you */
export const goodLight = ({ sunAltitude, sunBehindDeg }, rules) => sunAltitude > rules.LIGHT_MIN_ALT && sunBehindDeg < rules.LIGHT_ANGLE;

/** How fast you walk round the animal, 0…1. */
export const orbitMoving = (degPerS, rules) => Math.min(1, Math.abs(degPerS) / rules.NERVOUS.MOVE_FULL_DEG_S);

export const atEase = (nervous, rules) => nervous <= rules.NERVOUS.METER[0];

/** Nervousness (0…1) after dt seconds. The closer you are and the faster you move (0…1), the more it rises and the less it settles. */
export function nervousnessStep(nervous, { zoom, moving = 0, approach, scented = false }, dt, rules) {
  const N = rules.NERVOUS;
  const { CLOSE, MOVE } = rules.APPROACH[approach];
  const close = Math.max(0, (zoom - N.CLOSE_FROM) / (1 - N.CLOSE_FROM));
  const move = clamp(moving);
  const rise = (close * N.CLOSE_RATE * CLOSE + move * N.MOVE_RATE * MOVE) * (scented ? rules.SCENT.NERVES : 1);
  return clamp(nervous + (rise - N.SETTLE_RATE * (1 - close) * (1 - move)) * dt);
}

/**
 * What a photo pays: XP, and what goes in your bag.
 * @param {object} shot  first: your first of the species; plant: more pollen, and it leaves its scent on you; guest: of your wild corner; film: its id
 * @returns {{xp:number, items:{pollen:number, scent:number}}}
 */
export function photoRewards({ rarity, shy, first, plant = false, guest = false, tier, bonuses, film }, { SNAP, SPAWNS, SHYNESS, ITEMS }) {
  const T = SNAP.TIERS[tier];
  const times = SHYNESS.PAY[shy - 1] * ITEMS[film].film.pay;
  const xp = SPAWNS.XP[rarity] * (first ? SPAWNS.FIRST_XP : 1) + T.xp + bonuses.reduce((n, b) => n + SNAP.BONUSES[b].xp, 0);
  const pollen = guest ? 0 : SNAP.POLLEN[rarity] * (T.pollen + bonuses.reduce((n, b) => n + SNAP.BONUSES[b].pollen, 0)) * (plant ? SNAP.PLANT.POLLEN : 1);
  return { xp: Math.round(xp * times), items: { pollen: Math.round(pollen * times), scent: plant ? SNAP.PLANT.SCENT[tier] : 0 } };
}

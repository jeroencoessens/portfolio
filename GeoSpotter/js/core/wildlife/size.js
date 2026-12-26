// How big one is. Every encounter has a size and a build of its own, seeded like its skin (core/wildlife/skins.js), so everyone
// measures the same heron at the same spot. Pure; port 1:1. Numbers: CONFIG.SIZES; how big a species gets: data/wildlife/species-info.js.
//
//   • size  – 0 (the smallest a grown one gets) … 1 (the largest): the average of three rolls, so most are average and a
//             tiny one or a giant is something to remember.
//   • build – 0 (slim) … 1 (sturdy): one roll. It only shifts the weight a little.
//
// A size is something to collect and to compare: it pays no extra XP, like the skins.

import { hash32, hashString, unit } from '../base/hash.js';

const SIZE_SALTS = [32, 33, 34]; // the other salts: .claude/rules/world.md
const BUILD_SALT = 35;

const thousandths = (x) => Math.floor(x * 1000 + 0.5) / 1000;

/** The size and build of an encounter (a spawn or roamer instance id): {size, build}, both 0–1. */
export function sizeOf(worldSeed, instance) {
  const id = hashString(instance);
  const roll = (salt) => unit(hash32(worldSeed, id, salt));
  return { size: thousandths(SIZE_SALTS.reduce((sum, salt) => sum + roll(salt), 0) / SIZE_SALTS.length), build: thousandths(roll(BUILD_SALT)) };
}

/** Tiny, Small, Average, Large or Giant: an entry of SIZES.CLASSES ({id, label, max}). */
export const sizeClass = (size, rules) => rules.CLASSES.find((c) => size <= c.max) || rules.CLASSES[rules.CLASSES.length - 1];

/**
 * What the tape measure and the scales say.
 * @param {{size:[string, number, number], weight?:[number, number]}} info  the species (data/wildlife/species-info.js)
 * @returns {{cm:number, g:number|null}}  g is null when the species' weight isn't listed
 */
export function measure(info, { size, build }, rules) {
  const between = ([min, max], share) => min + (max - min) * share;
  const heavy = rules.BUILD_SHARE * build + (1 - rules.BUILD_SHARE) * size;
  return { cm: between(info.size.slice(1), size), g: info.weight ? between(info.weight, heavy) : null };
}

// --- in words -------------------------------------------------------------------------------------------------

// Up to this many cm (or g): in which unit, and with how many decimals.
const LENGTHS = [
  { below: 2, factor: 10, unit: 'mm', decimals: 1 },
  { below: 20, factor: 1, unit: 'cm', decimals: 1 },
  { below: 100, factor: 1, unit: 'cm', decimals: 0 },
  { below: 1000, factor: 0.01, unit: 'm', decimals: 2 },
  { below: Infinity, factor: 0.01, unit: 'm', decimals: 1 },
];
const WEIGHTS = [
  { below: 100, factor: 1, unit: 'g', decimals: 1 },
  { below: 1000, factor: 1, unit: 'g', decimals: 0 },
  { below: 10000, factor: 0.001, unit: 'kg', decimals: 2 },
  { below: 100000, factor: 0.001, unit: 'kg', decimals: 1 },
  { below: Infinity, factor: 0.001, unit: 'kg', decimals: 0 },
];

const unitFor = (value, units) => units.find((u) => value < u.below);
const rounded = (value, { factor, decimals }) => Math.floor(value * factor * 10 ** decimals + 0.5) / 10 ** decimals;
const text = (value, units) => {
  const u = unitFor(value, units);
  return `${rounded(value, u).toFixed(u.decimals)} ${u.unit}`;
};
const rangeText = ([min, max], units) => {
  const u = unitFor(max, units);
  return `${rounded(min, u)} to ${rounded(max, u)} ${u.unit}`;
};

/** 13.4 → "13.4 cm", 0.64 → "6.4 mm", 142 → "1.42 m". */
export const lengthText = (cm) => text(cm, LENGTHS);
/** 17.3 → "17.3 g", 4320 → "4.32 kg". */
export const weightText = (g) => text(g, WEIGHTS);
/** [12.5, 14] → "12.5 to 14 cm". */
export const lengthRange = (range) => rangeText(range, LENGTHS);
export const weightRange = (range) => rangeText(range, WEIGHTS);

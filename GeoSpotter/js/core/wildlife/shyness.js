// How shy one is: the level of an encounter, from 1 (bold) to 5 (very shy). Seeded like its skin and its size, so everyone meets the same bold
// pigeon at the same spot. Where animals are used to people they let you come closer, so most of a town's are bold and more of a forest's are shy: that's
// how it is outside too (they flee at a shorter distance). A shyer one is harder to get sharp (core/photo/photo.js chanceOf) and pays more.
// Pure; port 1:1. Numbers: CONFIG.SHYNESS.

import { hash32, hashString, pickWeighted, unit } from '../base/hash.js';

const SHY_SALT = 36; // the other salts: .claude/rules/world.md

/** The shyest you meet at your own level: you grow into them. */
export const shyestAt = (level, { FROM_LEVEL }) => FROM_LEVEL.filter((from) => level >= from).length;

/**
 * How shy this encounter is for you.
 * @param {string} instance  of the spawn or roamer
 * @param {{biome:string, level:number}} o  where it lives; your own level
 */
export function shynessOf(worldSeed, instance, { biome, level }, rules) {
  const odds = rules.ODDS[biome];
  return Math.min(shyestAt(level, rules), pickWeighted(odds.map((_, i) => i + 1), odds, unit(hash32(worldSeed, hashString(instance), SHY_SALT))));
}

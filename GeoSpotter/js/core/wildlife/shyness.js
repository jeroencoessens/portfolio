// How shy one is, from 1 (bold) to 5 (very shy): seeded, by where it lives, but never shyer than your level lets you meet.

import { hash32, hashString, pickWeighted, unit } from '../base/hash.js';

const SHY_SALT = 36; // the list of salts: .claude/rules/world.md

/** The shyest you can meet at your level. */
export const shyestAt = (level, { FROM_LEVEL }) => FROM_LEVEL.filter((from) => level >= from).length;

/**
 * @param {string} instance  the id of a spawn or roamer
 * @param {{biome:string, level:number}} o  where it lives; your level
 * @param {object} rules  CONFIG.SHYNESS
 */
export function shynessOf(worldSeed, instance, { biome, level }, rules) {
  const odds = rules.ODDS[biome];
  return Math.min(shyestAt(level, rules), pickWeighted(odds.map((_, i) => i + 1), odds, unit(hash32(worldSeed, hashString(instance), SHY_SALT))));
}

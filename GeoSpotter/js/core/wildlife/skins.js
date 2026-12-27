// The looks of a species. A skin is seeded, the same for everyone. A shiny hides the skin for one player: it goes by that player's own seed (a random
// uint32, made once), so it's still one after a reload.

import { hash32, hashString, pickWeighted, unit } from '../base/hash.js';

const SKIN_SALT = 7; // the list of salts: .claude/rules/world.md
const SHINY_SALT = 8;

/** instance: the id of a spawn or roamer. */
export function skinOf(worldSeed, instance, rules) {
  const list = rules.LIST;
  return pickWeighted(list, list.map((s) => s.weight), unit(hash32(worldSeed, hashString(instance), SKIN_SALT))).id;
}

/** playerSeed: the player's own random uint32. */
export const isShiny = (playerSeed, instance, rules) => unit(hash32(playerSeed, hashString(instance), SHINY_SALT)) < rules.SHINY_CHANCE;

export const SHINY = 'shiny';

export const usualLook = (rules) => rules.LIST[0].id;

/** Without a skin it's the usual one. */
export const lookOf = (skin, shiny, rules) => (shiny ? SHINY : skin || usualLook(rules));

/** The usual one first, the shiny last. */
export const allLooks = (rules) => [...rules.LIST.map((s) => s.id), SHINY];

/** Once in how many encounters. */
export function lookOdds(look, rules) {
  if (look === SHINY) return Math.round(1 / rules.SHINY_CHANCE);
  return Math.round(rules.LIST.reduce((sum, s) => sum + s.weight, 0) / skinById(look, rules).weight);
}

/** An unknown id is the first one. */
export const skinById = (id, rules) => rules.LIST.find((s) => s.id === id) || rules.LIST[0];

export const lookName = (look, rules) => (look === SHINY ? 'Shiny' : skinById(look, rules).label);

/** The main colour of its model. */
export const coatOf = (entry) => entry.coat?.main || entry.tint;

const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgbHex = (rgb) => `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;

/** All '#rrggbb'. A shiny is the complement; a skin blends the tint towards its colour, per channel, rounded half up (C#'s Math.Round isn't). */
export function skinTint(tint, skinId, shiny, rules) {
  const rgb = hexRgb(tint);
  if (shiny) return rgbHex(rgb.map((c) => 255 - c));
  const s = skinById(skinId, rules);
  if (!s.color || !s.mix) return rgbHex(rgb);
  const to = hexRgb(s.color);
  return rgbHex(rgb.map((c, i) => Math.floor(c + (to[i] - c) * s.mix + 0.5)));
}

/** look: one of allLooks(). */
export const lookTint = (tint, look, rules) => skinTint(tint, look, look === SHINY, rules);

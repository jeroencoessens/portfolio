// Collectible looks (owner, 10 Dec 2026). Every catalogue entry (animals, and plants, trees and
// fungi too) comes in five colour skins. Pure; port 1:1. Numbers and colours: CONFIG.SKINS.
//
//   • The skin is SEEDED per encounter: hash(world seed, instance id, salt 7) picks from SKINS.LIST
//     by weight, so everyone sees the same skin at the same spot (spawns and roamers carry it).
//   • A shiny is NOT seeded: hash(player seed, instance id, salt 8) < SKINS.SHINY_CHANCE, where the
//     player seed is a random uint32 made once per device and saved. Stable for this player and
//     encounter (reopening can't re-roll it), unpredictable for anyone else. A shiny replaces the
//     skin's look for that player.
//   • The look is a tint: a skin blends the species tint toward its colour by `mix` (per RGB
//     channel, rounded half up); a shiny is the tint's complement (255 − each channel).
//
// Skins are a collection (core/collection.js records them); they pay no extra XP for now.

import { hash32, hashString, pickWeighted, unit } from './hash.js';

const SKIN_SALT = 7; // the spawn salts are 0–6
const SHINY_SALT = 8;

/** The seeded skin id of an encounter (a spawn or roamer instance id). */
export function skinOf(worldSeed, instance, rules) {
  const list = rules.LIST;
  return pickWeighted(list, list.map((s) => s.weight), unit(hash32(worldSeed, hashString(instance), SKIN_SALT))).id;
}

/** Is this encounter shiny for this player? playerSeed: the device's random uint32. */
export const isShiny = (playerSeed, instance, rules) => unit(hash32(playerSeed, hashString(instance), SHINY_SALT)) < rules.SHINY_CHANCE;

/** A skin's entry in SKINS.LIST (an unknown id is the first, Classic). */
export const skinById = (id, rules) => rules.LIST.find((s) => s.id === id) || rules.LIST[0];

const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgbHex = (rgb) => `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;

/**
 * The tint a look gives, as '#rrggbb'. tint: the species tint ('#rrggbb'). A shiny is the complement;
 * a skin blends toward its colour: round(c + (to − c) × mix) per channel (round half up, i.e.
 * floor(x + 0.5): C#'s Math.Round would round half to even). Classic (mix 0) keeps the tint.
 */
export function skinTint(tint, skinId, shiny, rules) {
  const rgb = hexRgb(tint);
  if (shiny) return rgbHex(rgb.map((c) => 255 - c));
  const s = skinById(skinId, rules);
  if (!s.color || !s.mix) return rgbHex(rgb);
  const to = hexRgb(s.color);
  return rgbHex(rgb.map((c, i) => Math.floor(c + (to[i] - c) * s.mix + 0.5)));
}

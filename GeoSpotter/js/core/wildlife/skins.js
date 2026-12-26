// Collectible looks (owner, 10 Dec 2026). Every catalogue entry (animals, and plants, trees and
// fungi too) comes in five colour skins. Pure; port 1:1. Numbers and colours: CONFIG.SKINS.
//
//   • The skin is SEEDED per encounter: hash(world seed, instance id, salt 7) picks from SKINS.LIST
//     by weight, so everyone sees the same skin at the same spot (spawns and roamers carry it).
//   • A shiny is NOT seeded: hash(player seed, instance id, salt 8) < SKINS.SHINY_CHANCE, where the
//     player seed is a random uint32 made once per device and saved. Stable for this player and
//     encounter (reopening can't re-roll it), unpredictable for anyone else. A shiny replaces the
//     skin's look for that player.
//   • The look is a tint: a skin blends the animal's own colour toward the skin's by `mix` (per RGB
//     channel, rounded half up); a shiny is its complement (255 − each channel). The model wears that
//     over its coat (coatOf); the round icons and dots of the interface over the species' `tint`.
//
// What a player sees of an encounter is its LOOK: one of the skins, or 'shiny' (which hides the skin). So a species has
// SKINS.LIST.length + 1 looks to collect (core/collection/collection.js keeps the best photo of each). They pay no extra XP for now.

import { hash32, hashString, pickWeighted, unit } from '../base/hash.js';

const SKIN_SALT = 7; // the spawn salts are 0–6
const SHINY_SALT = 8;

/** The seeded skin id of an encounter (a spawn or roamer instance id). */
export function skinOf(worldSeed, instance, rules) {
  const list = rules.LIST;
  return pickWeighted(list, list.map((s) => s.weight), unit(hash32(worldSeed, hashString(instance), SKIN_SALT))).id;
}

/** Is this encounter shiny for this player? playerSeed: the device's random uint32. */
export const isShiny = (playerSeed, instance, rules) => unit(hash32(playerSeed, hashString(instance), SHINY_SALT)) < rules.SHINY_CHANCE;

/** The look of a shiny, next to the skins' own ids. */
export const SHINY = 'shiny';

/** The look most of them have: the first skin (Classic). */
export const usualLook = (rules) => rules.LIST[0].id;

/** What you see: a shiny hides its skin; no skin given is the usual one. */
export const lookOf = (skin, shiny, rules) => (shiny ? SHINY : skin || usualLook(rules));

/** Every look a species has, the usual one first and the shiny last. */
export const allLooks = (rules) => [...rules.LIST.map((s) => s.id), SHINY];

/** How rare a look is: once in how many encounters (2, 5, 20… or 256 for a shiny). */
export function lookOdds(look, rules) {
  if (look === SHINY) return Math.round(1 / rules.SHINY_CHANCE);
  return Math.round(rules.LIST.reduce((sum, s) => sum + s.weight, 0) / skinById(look, rules).weight);
}

/** A skin's entry in SKINS.LIST (an unknown id is the first, Classic). */
export const skinById = (id, rules) => rules.LIST.find((s) => s.id === id) || rules.LIST[0];

/** What a look is called: Classic, Golden… Shiny. */
export const lookName = (look, rules) => (look === SHINY ? 'Shiny' : skinById(look, rules).label);

/** The colour an animal or plant wears by itself: its coat's, or its tint when it has none (data/wildlife/catalog.js). */
export const coatOf = (entry) => entry.coat?.main || entry.tint;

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

/** The tint of one of allLooks(). */
export const lookTint = (tint, look, rules) => skinTint(tint, look, look === SHINY, rules);

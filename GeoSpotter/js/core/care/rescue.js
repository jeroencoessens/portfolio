// Where an animal waits to be rescued, which one it is, where it goes, and what letting it go pays.

import { hash32, hashString, pickWeighted, unit } from '../base/hash.js';
import { homeHere, livesHere } from '../world/regions.js';
import { groupHas } from '../wildlife/groups.js';
import { byId, weightOf } from '../wildlife/habitat.js';

const PATIENT_SALT = 7; // the other salts: .claude/rules/world.md

/** Is an animal waiting here? kind: of POI_KINDS, or none. 'liberated': one waits until you free it; 'sanctuary': one a day */
export function rescueWaiting(kind, { done, sanctuaryReady }) {
  if (kind?.rescue === 'liberated') return !done;
  if (kind?.rescue === 'sanctuary') return sanctuaryReady;
  return false;
}

/** Only a cleared area doesn't always have one. source: 'liberated' | 'sanctuary' | 'cleared'; rules: CONFIG.MOVEMENT.CARE */
export const rescueHappens = (source, rules, rand = Math.random) => source !== 'cleared' || rand() < rules.CLEAR_CHANCE;

/**
 * Who can be waiting, sorted by id: the farm animals of `from.animals` (ids), and the wild patients (GROUPS[g].patient) that live in these
 * regions and fit `from.wildlife` ({art, biomes}). When that's nobody: every wild patient that lives here.
 */
export function patientPool({ catalog, regions, groups, from = {} }) {
  const all = byId(catalog);
  const wild = all.filter((e) => groupHas(groups, e, 'patient') && livesHere(e, regions));
  const { animals = [], wildlife: w = null } = from;
  const listed = all.filter((e) => animals.includes(e.id) || (w && wild.includes(e) && w.art.includes(e.art) && e.biomes.some((b) => w.biomes.includes(b))));
  return listed.length ? listed : wild;
}

/**
 * One of patientPool, common and local ones more often; null: nobody lives here. A liberated place always has the same one, seeded by its id.
 * @param {object} o  as patientPool; from: an entry of POI_KINDS or FARMS.TYPES; spawns: CONFIG.SPAWNS
 */
export function patientFor({ catalog, regions, groups, spawns, source, from, placeId = null, rand = Math.random }) {
  const pool = patientPool({ catalog, regions, groups, from });
  if (!pool.length) return null;
  const u = source === 'liberated' && placeId ? unit(hash32(hashString(placeId), PATIENT_SALT)) : rand();
  return pickWeighted(pool, pool.map((e) => weightOf(e, homeHere(e, regions)?.ring ?? 1, spawns)), u); // farm animals live in no region
}

/**
 * Into your care, or when that's full to a sanctuary, which pays FULL_XP. A sanctuary's own animal then stays there until you have room.
 * @param {import('./care.js').Care} care
 */
export function takeIn(care, entry, { source, placeId = null, now = new Date() }) {
  const patient = care.admit(entry, now);
  if (patient && source === 'sanctuary') care.takeToday(placeId, now);
  return { patient, xp: patient || source === 'sanctuary' ? 0 : care.R.FULL_XP };
}

/** rules: CONFIG.MOVEMENT.CARE */
export const releaseRewards = ({ rarity }, rules) => ({ xp: rules.RELEASE_XP[rarity], items: { pollen: rules.RELEASE_POLLEN[rarity] } });

// Rescue & recovery rules (the patients and care slots live in core/movement.js): whether an
// animal waits at a rescue place, which animal it is, and what releasing one pays. Pure; port 1:1.
//   • a captive place (rescue: 'liberated'): until you liberate it, always the same animal there
//   • a sanctuary (rescue: 'sanctuary'): one patient a day, on your first visit
//   • a cleared area: sometimes (CARE.CLEAR_CHANCE)

import { byId, hash32, hashString, livesIn, pickWeighted, unit } from './spawns.js';
import { groupHas } from './groups.js';

/**
 * Is an animal waiting at this place?
 * @param {object} kind  POI_KINDS entry
 * @param {{done:boolean, sanctuaryReady:boolean}} s  done = the place's action was performed
 */
export function rescueWaiting(kind, { done, sanctuaryReady }) {
  if (kind?.rescue === 'liberated') return !done;
  if (kind?.rescue === 'sanctuary') return sanctuaryReady;
  return false;
}

/** Does this source hand over a patient now? A cleared area only sometimes; the others always. */
export const rescueHappens = (source, care, rand = Math.random) => source !== 'cleared' || rand() < care.CLEAR_CHANCE;

/**
 * Which animal: one of the groups that can be patients (GROUPS[g].patient) living in this realm,
 * weighted by rarity. A liberated place always hands over the same animal (seeded by its id).
 */
export function patientFor({ catalog, realm, groups, rarityWeight, source, placeId = null, rand = Math.random }) {
  const pool = byId(catalog).filter((e) => groupHas(groups, e, 'patient') && livesIn(e, realm));
  if (!pool.length) return null;
  const u = source === 'liberated' && placeId ? unit(hash32(hashString(placeId), 7)) : rand();
  return pickWeighted(pool, pool.map((e) => rarityWeight[e.rarity] || 1), u);
}

/** What releasing a recovered animal pays: XP by rarity, pollen, and sometimes a seed packet. */
export function releaseRewards(entry, care, rand = Math.random) {
  const items = { pollen: care.RELEASE_POLLEN[entry.rarity] || 100 };
  if (rand() < care.RELEASE_SEED_CHANCE) items.seed = 1;
  return { xp: care.RELEASE_XP[entry.rarity] || 100, items };
}

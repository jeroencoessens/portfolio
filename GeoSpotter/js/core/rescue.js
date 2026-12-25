// Rescue & recovery rules (the patients and care slots live in core/movement.js): whether an animal waits at a rescue place,
// which animal it is, what a place gives, and what releasing one pays. Pure; port 1:1.
//   • a captive place, a farm or a symbolic scene (rescue: 'liberated'): until you liberate it, always
//     the same animal there
//   • a sanctuary (rescue: 'sanctuary'): one patient a day, on your first visit
//   • a cleared area: sometimes (CARE.CLEAR_CHANCE)

import { hash32, hashString, pickWeighted, unit } from './hash.js';
import { homeHere, livesHere } from './regions.js';
import { byId, weightOf } from './spawns.js';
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
 * Who can be waiting: `from.animals` (farm animals by id) plus the wild patients (GROUPS[g].patient) that live in these
 * regions (core/regions.js), narrowed to `from.wildlife` ({art, biomes}). A place that names neither, or whose wildlife
 * doesn't live here, has any wild patient that does.
 */
export function patientPool({ catalog, regions, groups, from = {} }) {
  const all = byId(catalog);
  const wild = all.filter((e) => groupHas(groups, e, 'patient') && livesHere(e, regions));
  const { animals = [], wildlife: w = null } = from;
  const listed = all.filter((e) => animals.includes(e.id) || (w && wild.includes(e) && w.art.includes(e.art) && e.biomes.some((b) => w.biomes.includes(b))));
  return listed.length ? listed : wild;
}

/**
 * Which animal: one of the pool, common and local ones more often. A liberated place always hands over the same
 * animal (seeded by its id).
 * @param {object} o  patientPool's inputs, plus:
 *   from = where it comes from: the place's POI_KINDS entry, or a farm's FARMS.TYPES entry; spawns = CONFIG.SPAWNS
 */
export function patientFor({ catalog, regions, groups, spawns, source, from, placeId = null, rand = Math.random }) {
  const pool = patientPool({ catalog, regions, groups, from });
  if (!pool.length) return null;
  const u = source === 'liberated' && placeId ? unit(hash32(hashString(placeId), 7)) : rand();
  return pickWeighted(pool, pool.map((e) => weightOf(e, homeHere(e, regions)?.ring ?? 1, spawns)), u); // a farm animal lives nowhere, so none is closer
}

/**
 * Where a rescued animal goes: into your care, or, when that's full, straight to a sanctuary, which pays
 * CARE.FULL_XP. A sanctuary's own patient of the day then just stays there until you have room.
 * @param {import('./movement.js').Movement} movement
 * @returns {{patient: object|null, xp: number}}
 */
export function takeIn(movement, entry, { source, placeId = null, care, now = Date.now() }) {
  const patient = movement.admit(entry, source, now);
  if (patient && source === 'sanctuary') movement.takeToday(placeId, new Date(now));
  return { patient, xp: patient || source === 'sanctuary' ? 0 : care.FULL_XP };
}

/**
 * What a place gives: its `drops`, and with the first of its kind each day also its `daily`. A zoo has dozens of cages, and a
 * lost roll from every one of them would show you the whole world in an afternoon.
 * @param {string} kindId  its key in POI_KINDS
 * @param {import('./movement.js').Movement} movement  remembers that you had today's
 */
export function dropsHere(kindId, kinds, movement, now = new Date()) {
  const { drops, daily } = kinds[kindId];
  if (!daily || !movement.hasToday(kindId, now)) return drops;
  movement.takeToday(kindId, now);
  return { ...drops, ...daily };
}

/** What releasing a recovered animal pays: XP and pollen by rarity. */
export const releaseRewards = ({ rarity }, care) => ({ xp: care.RELEASE_XP[rarity], items: { pollen: care.RELEASE_POLLEN[rarity] } });

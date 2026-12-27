// Lost rolls: frames of wildlife from another part of the world (CONFIG.ROLLS). What's on one follows from the player's seed, how many were opened
// before, the place and what you know, so starting over gives the same roll.

import { hash32, pickWeighted, unit } from '../base/hash.js';
import { isFrom, livesHere } from '../world/regions.js';
import { groupHas } from '../wildlife/groups.js';
import { byId } from '../wildlife/habitat.js';
import { sizeOf } from '../wildlife/size.js';
import { SHINY } from '../wildlife/skins.js';
import { finishOf } from './finish.js';

const ROLL_SALT = 40; // the other salts: .claude/rules/world.md
const BACKDROP = 100; // the salt of a frame's own seed: this plus how many were picked before it

/** Where a roll can be from: anywhere but the part of the world you're in (realm). */
export const placesFor = (realm, rules) => rules.PLACES.filter((p) => p.id !== realm);

/** The species that can be on a roll from a place, sorted by id. table: REGIONS (data/world/regions.js) */
export const poolOf = (place, catalog, groups, table) =>
  byId(catalog.filter((e) => !groupHas(groups, e, 'farmed') && (place.id === 'night' ? !e.time.includes('day') : !e.lives.includes('*') && isFrom(e, place.id, table))));

/** …each with its weight. o: see whatsOnIt */
const contentsOf = ({ place, regions, catalog, groups, rules, table }) =>
  poolOf(place, catalog, groups, table).map((entry) => ({ entry, weight: rules.WEIGHT[entry.rarity] * (livesHere(entry, regions) ? 1 : rules.FAR_AWAY) }));

/** opened: how many you opened before. */
export const rollSeed = (playerSeed, opened) => hash32(playerSeed, opened, ROLL_SALT);

/**
 * The frames of a roll, the finest last. The first one picked is new to you, as long as the place has anything new.
 * @param {object} o  place: one of PLACES; regions: where you are (core/world/regions.js regionsAt); known: species id → the looks you have;
 *   seed: rollSeed(); groups, skins, rules: CONFIG.GROUPS, SKINS and ROLLS; table: REGIONS
 * @param {object[]} [contents]  contentsOf(o), for who makes many
 * @returns {{entry:object, look:string, finish:number, biome:string, daylight:string, size:number, build:number, seed:number, number:number}[]}
 *   seed: of its backdrop; number: its place on the roll, from 1
 */
export function whatsOnIt(o, contents = contentsOf(o)) {
  const { place, known, seed, skins, rules } = o;
  let n = 0;
  const luck = () => unit(hash32(seed, n++)); // so the order of the picks counts
  const pick = (items, weigh) => pickWeighted(items, items.map(weigh), luck());
  const missing = (e) => skins.LIST.filter((s) => !known[e.id]?.includes(s.id));

  const pool = [...contents];
  const strangers = pool.filter(({ entry }) => !known[entry.id]);
  const fresh = strangers.length ? strangers : pool.filter(({ entry }) => missing(entry).length);
  const frames = [];
  while (frames.length < rules.FRAMES && pool.length) {
    const isNew = !frames.length && fresh.length > 0;
    const picked = pick(isNew ? fresh : pool, (one) => one.weight);
    pool.splice(pool.indexOf(picked), 1);
    const { entry } = picked;
    const shiny = luck() < rules.SHINY_CHANCE && !(isNew && known[entry.id]?.includes(SHINY)); // or it wouldn't be new
    const look = shiny ? SHINY : pick(isNew ? missing(entry) : skins.LIST, (s) => s.weight).id;
    const better = Number(luck() < rules.STEP_UP);
    frames.push({
      entry,
      look,
      finish: finishOf(entry, look, better, rules),
      biome: entry.biomes.includes(place.biome) ? place.biome : pick(entry.biomes, () => 1),
      daylight: entry.time.includes(place.daylight) ? place.daylight : pick(entry.time, () => 1),
      ...sizeOf(seed, `roll:${frames.length}`),
      seed: hash32(seed, BACKDROP + frames.length),
    });
  }
  return frames.sort((a, b) => a.finish - b.finish).map((f, i) => ({ ...f, number: i + 1 })); // stable: equals stay in the order they were picked
}

/** The share of each finish on the rolls of a place, for you (0…1), counted over so many rolls. o: as in whatsOnIt, without a seed */
export function rollOdds(o, rolls = 600) {
  const count = o.rules.FINISHES.map(() => 0);
  const contents = contentsOf(o);
  for (let seed = 0; seed < rolls; seed++) for (const { finish } of whatsOnIt({ ...o, seed }, contents)) count[finish]++;
  const all = count.reduce((sum, n) => sum + n, 0) || 1;
  return count.map((n) => n / all);
}

const wordsOf = (text) => text.toLowerCase().split(/[^a-z]+/);
const SMALL_WORDS = ['and', 'the']; // they don't give a name away

/**
 * What you guess a species by: its shortest fact without a word that begins like one of its name ("wolves", for a wolf).
 * tools/check.py sees to it that there is one. info: of data/wildlife/species-info.js
 */
export function clueOf(entry, info) {
  const stems = wordsOf(entry.name).filter((w) => w.length > 2 && !SMALL_WORDS.includes(w)).map((w) => w.slice(0, Math.max(3, w.length - 1)));
  const facts = [...info.facts, entry.fact].filter((fact) => !wordsOf(fact).some((w) => stems.some((stem) => w.startsWith(stem))));
  return facts.sort((a, b) => a.length - b.length)[0];
}

/** What the spares of a roll give back. pollen: CONFIG.SNAP.POLLEN */
export const sparePollen = (frames, pollen) => frames.reduce((sum, f) => sum + (f.news === 'spare' ? pollen[f.entry.rarity] : 0), 0);

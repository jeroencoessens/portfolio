// Lost rolls of film: five frames of wildlife from another part of the world (docs/FILM-PACKS.md). Pure and seeded; port 1:1.
// Numbers: CONFIG.ROLLS.
//
//   • What's on one follows from hash(player seed, how many you opened before, salt 40), the place you choose and what you've
//     seen so far. So starting over doesn't give you another roll.
//   • There's something new on every roll, as long as its place has anything new for you.
//   • The finish of a frame says how rare it is (core/film/finish.js); now and then it's one better.
//
// What you see on a roll you haven't met: the collection keeps the two apart (core/collection/collection.js addRoll).

import { hash32, pickWeighted, unit } from '../base/hash.js';
import { isFrom, livesHere } from '../world/regions.js';
import { groupHas } from '../wildlife/groups.js';
import { byId } from '../wildlife/habitat.js';
import { sizeOf } from '../wildlife/size.js';
import { SHINY } from '../wildlife/skins.js';
import { finishOf } from './finish.js';

const ROLL_SALT = 40; // the other salts: .claude/rules/world.md
const BACKDROP = 100; // the frames' own seeds: this plus their place on the roll

/** Where the rolls you find were lost: everywhere but the part of the world you're in. */
export const placesFor = (realm, rules) => rules.PLACES.filter((p) => p.id !== realm);

/** Every species that can be on a roll from this place, by id. table = REGIONS (data/world/regions.js). */
export const poolOf = (place, catalog, groups, table) =>
  byId(catalog.filter((e) => !groupHas(groups, e, 'farmed') && (place.id === 'night' ? !e.time.includes('day') : !e.lives.includes('*') && isFrom(e, place.id, table))));

/** Every species that can be on a roll, with how often it comes up. o: see whatsOnIt. */
const contentsOf = ({ place, regions, catalog, groups, rules, table }) =>
  poolOf(place, catalog, groups, table).map((entry) => ({ entry, weight: rules.WEIGHT[entry.rarity] * (livesHere(entry, regions) ? 1 : rules.FAR_AWAY) }));

/** The seed of the roll you open next. opened: how many you opened before. */
export const rollSeed = (playerSeed, opened) => hash32(playerSeed, opened, ROLL_SALT);

/**
 * What's on a roll.
 * @param {object} o
 * @param {object} o.place  one of PLACES
 * @param {{id:string, ring:number}[]} o.regions  the regions you're in (core/world/regions.js): what doesn't live there comes up more often
 * @param {Record<string, string[]>} o.known  species id → the looks you have (core/collection/collection.js looksKnown)
 * @param {number} o.seed  rollSeed()
 * @param {{catalog:object[], groups:object, skins:object, rules:object, table:object}} o  the catalogue, CONFIG.GROUPS, SKINS and ROLLS, and REGIONS
 * @param {{entry:object, weight:number}[]} [contents]  contentsOf(o), for who makes many
 * @returns {{entry:object, look:string, finish:number, biome:string, daylight:string, size:number, build:number, seed:number, number:number}[]}
 *   its frames, the rarest one last. number: its place on the roll, 1–5; seed: of its backdrop
 */
export function whatsOnIt(o, contents = contentsOf(o)) {
  const { place, known, seed, skins, rules } = o;
  let n = 0;
  const luck = () => unit(hash32(seed, n++));
  const pick = (items, weigh) => pickWeighted(items, items.map(weigh), luck());
  const missing = (e) => skins.LIST.filter((s) => !known[e.id]?.includes(s.id));

  const pool = [...contents];
  const strangers = pool.filter(({ entry }) => !known[entry.id]);
  const fresh = strangers.length ? strangers : pool.filter(({ entry }) => missing(entry).length); // the first frame is one of these
  const frames = [];
  while (frames.length < rules.FRAMES && pool.length) {
    const isNew = !frames.length && fresh.length > 0;
    const picked = pick(isNew ? fresh : pool, (one) => one.weight);
    pool.splice(pool.indexOf(picked), 1);
    const { entry } = picked;
    const shiny = luck() < rules.SHINY_CHANCE && !(isNew && known[entry.id]?.includes(SHINY)); // new is new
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
  return frames.sort((a, b) => a.finish - b.finish).map((f, i) => ({ ...f, number: i + 1 })); // a stable sort: equals stay in order
}

/** How often each finish comes up on the rolls of a place, for you: counted, so it's true whatever the rules are. Shares of 1. */
export function rollOdds(o, rolls = 600) {
  const count = o.rules.FINISHES.map(() => 0);
  const contents = contentsOf(o);
  for (let seed = 0; seed < rolls; seed++) for (const { finish } of whatsOnIt({ ...o, seed }, contents)) count[finish]++;
  const all = count.reduce((sum, n) => sum + n, 0) || 1;
  return count.map((n) => n / all);
}

const wordsOf = (text) => text.toLowerCase().split(/[^a-z]+/);
const SMALL_WORDS = ['and', 'the']; // they give nothing away: "Queen of the Andes"

/**
 * What you guess by while a frame is still a negative: the shortest fact about the species that doesn't give its name away
 * ("wolves" would, for a wolf). Every species that can be on a roll has one (tools/check.py).
 * @param {{facts:string[]}} info  of the species, from data/wildlife/species-info.js
 */
export function clueOf(entry, info) {
  const stems = wordsOf(entry.name).filter((w) => w.length > 2 && !SMALL_WORDS.includes(w)).map((w) => w.slice(0, Math.max(3, w.length - 1)));
  const facts = [...info.facts, entry.fact].filter((fact) => !wordsOf(fact).some((w) => stems.some((stem) => w.startsWith(stem))));
  return facts.sort((a, b) => a.length - b.length)[0];
}

/** What the spares of a roll give back: as much pollen as a photo of that species. pollen: CONFIG.SNAP.POLLEN. */
export const sparePollen = (frames, pollen) => frames.reduce((sum, f) => sum + (f.news === 'spare' ? pollen[f.entry.rarity] : 0), 0);

// Lost rolls of film: five frames of wildlife from another part of the world (docs/FILM-PACKS.md). Pure and seeded; port 1:1.
// Numbers: CONFIG.ROLLS.
//
//   • What's on one follows from hash(player seed, how many you opened before, salt 40), the place you choose and what you've
//     seen so far. So starting over doesn't give you another roll.
//   • There's something new on every roll, as long as its place has anything new for you.
//   • The finish of a frame says how rare it is: the rarity of the species, now and then one better, and a shiny is always the
//     last one. A Perfect shot of your own is one better too, so the frames in the collection follow the same rule.
//
// What you see on a roll you haven't met: the collection keeps the two apart (core/collection.js addRoll).

import { groupHas, homeOf } from './groups.js';
import { hash32, hashString, pickWeighted, unit } from './hash.js';
import { markerDrops } from './movement.js';
import { isFrom, livesHere } from './regions.js';
import { sizeOf } from './size.js';
import { SHINY } from './skins.js';
import { byId } from './spawns.js';

const ROLL_SALT = 40; // the other salts: .claude/rules/world.md
const BACKDROP = 100; // the frames' own seeds: this plus their place on the roll

/** Where the rolls you find were lost: everywhere but the part of the world you're in. */
export const placesFor = (realm, rules) => rules.PLACES.filter((p) => p.id !== realm);

/** Every species that can be on a roll from this place, by id. table = REGIONS (data/regions.js). */
export const poolOf = (place, catalog, groups, table) =>
  byId(catalog.filter((e) => !groupHas(groups, e, 'farmed') && (place.id === 'night' ? !e.time.includes('day') : !e.lives.includes('*') && isFrom(e, place.id, table))));

/** Every species that can be on a roll, with how often it comes up. o: see whatsOnIt. */
const contentsOf = ({ place, regions, catalog, groups, rules, table }) =>
  poolOf(place, catalog, groups, table).map((entry) => ({ entry, weight: rules.WEIGHT[entry.rarity] * (livesHere(entry, regions) ? 1 : rules.FAR_AWAY) }));

/** The seed of the roll you open next. opened: how many you opened before. */
export const rollSeed = (playerSeed, opened) => hash32(playerSeed, opened, ROLL_SALT);

/** The finish of a frame: an index of FINISHES. better: a Perfect shot of your own, or a lucky one on a roll. */
export function finishOf(entry, look, better, rules) {
  const last = rules.FINISHES.length - 1;
  return look === SHINY ? last : Math.min(last - 1, rules.FINISH_OF[entry.rarity] + (better ? 1 : 0));
}

/**
 * What's on a roll.
 * @param {object} o
 * @param {object} o.place  one of PLACES
 * @param {{id:string, ring:number}[]} o.regions  the regions you're in (core/regions.js): what doesn't live there comes up more often
 * @param {Record<string, string[]>} o.known  species id → the looks you have (core/collection.js looksKnown)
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
    const better = luck() < rules.STEP_UP;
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

/** The finish of a look you have (core/collection.js picturesOf): your photo's or the found frame's, whichever is better. −1: neither. */
export const bestFinish = (entry, look, { photo, perfect, found }, rules) =>
  Math.max(photo ? finishOf(entry, look, perfect, rules) : -1, found ? found.finish : -1);

/**
 * A look in the collection as a frame. The animal, the place and the light are your photo's, or the found frame's as long as you
 * have no photo of it. With neither it's a portrait: you only know the species from caring for one.
 * @param {{photo?:object, perfect?:boolean, found?:object}} have  core/collection.js picturesOf
 */
export function frameOf(entry, look, have, { rules, groups }) {
  const { photo, found } = have;
  const shown = photo || found || {};
  return {
    entry,
    look,
    finish: photo || found ? bestFinish(entry, look, have, rules) : finishOf(entry, look, false, rules),
    biome: shown.biome || homeOf(groups, entry),
    daylight: shown.daylight || entry.time[0],
    size: shown.size,
    build: shown.build,
    seed: photo?.view?.seed ?? found?.seed ?? hashString(`${entry.id}/${look}`),
  };
}

const wordsOf = (text) => text.toLowerCase().split(/[^a-z]+/);
const SMALL_WORDS = ['and', 'the']; // they give nothing away: "Queen of the Andes"

/**
 * What you guess by while a frame is still a negative: the shortest fact about the species that doesn't give its name away
 * ("wolves" would, for a wolf). Every species that can be on a roll has one (tools/check.py).
 * @param {{facts:string[]}} info  of the species, from data/species-info.js
 */
export function clueOf(entry, info) {
  const stems = wordsOf(entry.name).filter((w) => w.length > 2 && !SMALL_WORDS.includes(w)).map((w) => w.slice(0, Math.max(3, w.length - 1)));
  const facts = [...info.facts, entry.fact].filter((fact) => !wordsOf(fact).some((w) => stems.some((stem) => w.startsWith(stem))));
  return facts.sort((a, b) => a.length - b.length)[0];
}

/** What the spares of a roll give back: as much pollen as a photo of that species. pollen: CONFIG.SNAP.POLLEN. */
export const sparePollen = (frames, pollen) => frames.reduce((sum, f) => sum + (f.news === 'spare' ? pollen[f.entry.rarity] : 0), 0);

/** Metres to go until the next signpost with a roll. movement: core/movement.js data; rules: CONFIG.MOVEMENT. */
export function metresToRoll({ totalM, markers }, rules) {
  for (let i = 0; i < rules.MARKER_DROPS.length; i++) {
    const at = markers.nextAtM + i * 1000;
    if (markerDrops(Math.round(at / 1000), rules).roll) return at - totalM;
  }
  return Infinity;
}

// The collection: which species you've met, and the best photo you took of each of its looks (core/wildlife/skins.js), with where,
// when and how it was taken. "No duplicates" is its whole idea: meeting the same look again only adds to its count, unless
// the new photo is better. Engine-agnostic like progress.js; persistence goes through a {load, save} adapter. Event: 'changed'.
//
// Next to that: the frames you found on lost rolls (core/film/rolls.js). Those you've SEEN, not met: you know the animal's name,
// but it counts as met, and can be your buddy, only when you photograph (or care for) one yourself. knows() = met or seen.
//
// The pictures themselves are kept elsewhere (services/collection/photo-store.js), under the species and look; what's here is enough
// to take the same picture again.

import { Emitter } from '../base/events.js';
import { looksFromSkins } from '../progress/old-saves.js';
import { bestFinish } from '../film/finish.js';
import { lookOf } from '../wildlife/skins.js';

const KEEP_INSTANCES_MS = 2 * 24 * 3600 * 1000; // forget collected spawn instances after 2 days
const TIER_SCORE = { clear: 1, sharp: 2, perfect: 3 };

/** How good a photo is: the tier (1–3) plus one per bonus. 0 = no photo. */
export const shotScore = (shot) => (TIER_SCORE[shot?.tier] || 0) + (shot?.bonuses?.length || 0);

/** Only what's known: a save holds no empty fields. */
const known = (fields) => Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined && v !== null));

/** About 11 m: enough to know the corner of the park, and small to save. */
const nearby = (degrees) => (Number.isFinite(degrees) ? Math.floor(degrees * 1e4 + 0.5) / 1e4 : null);

const direction = (degrees) => ((Math.round(degrees) % 360) + 360) % 360;

/**
 * What it takes to take a photo again (`view`), rounded because it goes in the save.
 * @param {{facing:number, yaw:number, zoom:number, seed:number, zone:string, ground:string|null, sun:{azimuth:number, altitude:number}}} o
 *   facing: the direction you looked in when you met it: it decides how the animal stands; yaw, zoom: where you had
 *   walked to around it and how close you were, when you took the photo; seed: of everything around it
 */
export const viewOf = ({ facing, yaw, zoom, seed, zone, ground, sun }) =>
  known({
    facing: direction(facing),
    yaw: direction(yaw),
    zoom: Math.round(zoom * 100) / 100,
    seed,
    zone,
    ground,
    sun: { azimuth: Math.round(sun.azimuth), altitude: Math.round(sun.altitude) },
  });

const blank = () => ({
  // species id → {count, firstAt, firstBiome, firstSeason, firstRealm, lastAt, atEase?, smallest?, largest?, shots?, complete?, withBuddy?, released?}
  //   count: photos taken (0 = only met in care) · atEase: how many of those times it didn't mind you · smallest, largest: sizes
  //   0–1 (core/wildlife/size.js) · shots: every bonus you ever got with it (since build 27: shotsOf) · complete: its whole shot list
  species: {},
  // species id → look → {count, firstAt, lastAt, photo, perfect?}   (lastAt: since build 26)
  //   photo: {at, tier, bonuses, circle, film, buddy, shy, size, build, biome, realm, season, daylight, weather, tempC, lat, lng, area, view}
  //   tier is missing only for looks from before build 17, area until its name is known; circle: how round it was, in percents, if you drew one;
  //   view: how to take it again (viewOf)
  //   perfect: you once took a Perfect shot of it, also when another photo scored higher: its frame is a finish better for good
  looks: {},
  instances: {}, // spawn instance id → time collected (that encounter is gone for you)
  // species id → {firstAt, place, looks}: what you know of it from lost rolls (place: where the first one was lost)
  //   looks: look → {at, place, finish, biome, daylight, size, build, seed}: the best frame of it (core/film/finish.js)
  found: {},
  rolls: 0, // opened so far
});

export class Collection extends Emitter {
  /** @param {{store: {load():object, save(data:object):void}|null, skins: object, rolls: object}} o  CONFIG.SKINS and CONFIG.ROLLS */
  constructor({ store, skins, rolls }) {
    super();
    this.store = store;
    this.skins = skins;
    this.rolls = rolls;
    const saved = looksFromSkins(store?.load()) || {}; // here, so whatever was saved last is never read without its looks
    const { species, looks, instances, found } = saved;
    this.data = { ...blank(), ...known({ species, looks, instances, found, rolls: saved.rolls }) };
    // Distance per biome used to be saved here; core/walking/movement.js owns it now (read once to migrate).
    this.legacyWalked = saved.walked || null;
  }

  /** Have you met it: photographed one, or cared for one? */
  has(speciesId) {
    return !!this.data.species[speciesId];
  }

  /** Do you know what it looks like: have you met it, or seen it on a lost roll? */
  knows(speciesId) {
    return this.has(speciesId) || !!this.data.found[speciesId];
  }

  /** When you first met or saw it. */
  firstAt(speciesId) {
    return Math.min(this.data.species[speciesId]?.firstAt ?? Infinity, this.data.found[speciesId]?.firstAt ?? Infinity);
  }

  /** When you last photographed it, or found a frame of it that you didn't have. */
  lastAt(speciesId) {
    return Math.max(this.data.species[speciesId]?.lastAt ?? 0, ...this.#pictures(speciesId).map(({ at }) => at));
  }

  /** The look of it that you got last, or null: you have no picture of it. */
  latestLook(speciesId) {
    return this.#pictures(speciesId).sort((a, b) => b.at - a.at)[0]?.look ?? null;
  }

  /** When you got each of its looks, on a photo of your own or on a lost roll: [{look, at}]. */
  #pictures(speciesId) {
    const photos = Object.entries(this.looks(speciesId)).map(([look, { lastAt, photo }]) => ({ look, at: lastAt ?? photo.at }));
    return [...photos, ...Object.entries(this.foundOf(speciesId)?.looks || {}).map(([look, { at }]) => ({ look, at }))];
  }

  /** Every species you know. */
  get knownIds() {
    return Object.keys({ ...this.data.species, ...this.data.found });
  }

  /** A species' record ({count, firstAt, …}), or null. */
  record(speciesId) {
    return this.data.species[speciesId] || null;
  }

  /** When you photographed this encounter (it's gone for you), or undefined. */
  collectedAt(instanceId) {
    return this.data.instances[instanceId];
  }

  isCollected(instanceId) {
    return this.collectedAt(instanceId) !== undefined;
  }

  /** The looks you've met of a species: look → {count, firstAt, lastAt, photo, perfect?}. */
  looks(speciesId) {
    return this.data.looks[speciesId] || {};
  }

  /** What you know of a species from lost rolls: {firstAt, place, looks}, or null. */
  foundOf(speciesId) {
    return this.data.found[speciesId] || null;
  }

  /** The pictures you have of a look: {photo?, perfect?, complete?, found?}: your own (complete: you have the whole shot list), and the frame from a lost roll. */
  picturesOf(speciesId, look) {
    const { photo, perfect } = this.looks(speciesId)[look] || {};
    return known({ photo, perfect, complete: photo && this.record(speciesId)?.complete, found: this.foundOf(speciesId)?.looks[look] });
  }

  /** What you have of a species' shot list: every bonus you ever got with it. A save from before build 27 only knows those of the photos you kept. */
  shotsOf(speciesId) {
    const { shots, atEase } = this.record(speciesId) || {};
    return shots || [...new Set([...(atEase ? ['ease'] : []), ...Object.values(this.looks(speciesId)).flatMap(({ photo }) => photo.bonuses || [])])];
  }

  /** The looks of a species you have a picture of. */
  looksOf(speciesId) {
    return Object.keys({ ...this.looks(speciesId), ...this.foundOf(speciesId)?.looks });
  }

  /** The same for every species you know: species id → looks. */
  looksKnown() {
    return Object.fromEntries(this.knownIds.map((id) => [id, this.looksOf(id)]));
  }

  /**
   * The look that stands for a species: your best photo of it, or the finest frame you found as long as you have no photo;
   * the newest of equals. {look, photo?, perfect?, complete?, found?}, or null (no picture: you only cared for one, or don't know it).
   */
  cover(speciesId) {
    const best = (looks, score) => {
      const [first] = Object.entries(looks).sort(([, a], [, b]) => score(b) - score(a) || b.at - a.at);
      return first ? { look: first[0], ...this.picturesOf(speciesId, first[0]) } : null;
    };
    const photos = Object.fromEntries(Object.entries(this.looks(speciesId)).map(([look, l]) => [look, l.photo]));
    return best(photos, shotScore) || best(this.foundOf(speciesId)?.looks || {}, (f) => f.finish);
  }

  /** How many species you met, and of how many photos the animal didn't mind you. */
  get totals() {
    const met = Object.values(this.data.species);
    return { species: met.filter((s) => s.count).length, atEase: met.reduce((n, s) => n + (s.atEase || 0), 0) };
  }

  /**
   * Record a photo of a spawn.
   * @param {object} entry  catalogue entry
   * @param {{instance:string, biome:string, skin?:string, shiny?:boolean, shy?:number, size?:number, build?:number, list?:string[]}} spawn
   *   skin: the encounter's seeded skin; shiny: this player's own roll; shy: core/wildlife/shyness.js (not for a plant); size, build: size.js;
   *   list: the shots there are to get of it (core/photo/hints.js shotList)
   * @param {object} ctx  the world then (core/world/world.js contextAt)
   * @param {{tier:string, bonuses:string[], circle?:number, film?:string, buddy?:string, lat?:number, lng?:number, view?:object}} shot
   *   film: the kind of film; buddy: the species that walked with you
   * @returns {{record:object, look:string, first:boolean, newLook:boolean, kept:boolean, fresh:string[]}|null}  null: you already have this one.
   *   first: a new species · newLook: a look you hadn't met · kept: this photo is now the look's photo · fresh: new on its shot list
   */
  observe(entry, spawn, ctx, shot, now = Date.now()) {
    if (this.isCollected(spawn.instance)) return null;
    this.data.instances[spawn.instance] = now;

    const before = this.data.species[entry.id];
    const record = before
      ? { ...before, count: before.count + 1, lastAt: now }
      : { count: 1, firstAt: now, firstBiome: spawn.biome, firstSeason: ctx.season, firstRealm: ctx.realm, lastAt: now };
    if (spawn.size !== undefined) {
      record.smallest = Math.min(record.smallest ?? 1, spawn.size);
      record.largest = Math.max(record.largest ?? 0, spawn.size);
    }
    if (shot.bonuses?.includes('ease')) record.atEase = (record.atEase || 0) + 1;
    const had = this.shotsOf(entry.id);
    const fresh = (shot.bonuses || []).filter((b) => !had.includes(b));
    record.shots = [...had, ...fresh];
    if (spawn.list?.every((b) => record.shots.includes(b))) record.complete = true;
    this.data.species[entry.id] = record;

    const look = lookOf(spawn.skin, spawn.shiny, this.skins);
    const was = this.looks(entry.id)[look];
    const kept = !was || shotScore(shot) > shotScore(was.photo);
    const { tier, bonuses, circle, film, buddy, view } = shot;
    const { realm, season, daylight, weather, tempC } = ctx;
    const { biome, shy, size, build } = spawn;
    const photo = kept
      ? known({ at: now, tier, bonuses, circle, film, buddy, shy, size, build, biome, realm, season, daylight, weather, tempC, lat: nearby(shot.lat), lng: nearby(shot.lng), view })
      : was.photo;
    const perfect = tier === 'perfect' || was?.perfect;
    this.data.looks[entry.id] = { ...this.looks(entry.id), [look]: known({ count: (was?.count || 0) + 1, firstAt: was?.firstAt ?? now, lastAt: now, photo, perfect }) };

    this.#changed(now);
    return { record, look, first: record.count === 1, newLook: !was, kept, fresh };
  }

  /**
   * Put the frames of a lost roll in the collection (core/film/rolls.js whatsOnIt). A look you already have in as fine a finish is a spare.
   * @param {{id:string}} place  where it was lost
   * @returns {object[]} the frames, each with its news: 'species' (you didn't know it) · 'look' (a new look of one you know) ·
   *   'better' (a finer finish than yours) · 'spare'
   */
  addRoll(frames, place, now = Date.now()) {
    const news = frames.map(({ entry, look, finish, biome, daylight, size, build, seed }) => {
      const had = bestFinish(entry, look, this.picturesOf(entry.id, look), this.rolls);
      const is = !this.knows(entry.id) ? 'species' : had < 0 ? 'look' : finish > had ? 'better' : 'spare';
      if (is === 'spare') return is;
      const kept = (this.data.found[entry.id] ??= { firstAt: now, place: place.id, looks: {} });
      kept.looks[look] = { at: now, place: place.id, finish, biome, daylight, size, build, seed };
      return is;
    });
    this.data.rolls++;
    this.#changed(now);
    return frames.map((f, i) => ({ ...f, news: news[i] }));
  }

  /**
   * The name of the place where a photo was taken: it comes from the map and may take a moment.
   * @param {number} at  the photo's time: if a better one has replaced it since, nothing happens
   * @param {{name:string, kind:string, city?:string|null}|null} area
   */
  setArea(speciesId, look, at, area, now = Date.now()) {
    const photo = this.looks(speciesId)[look]?.photo;
    if (!area || photo?.at !== at || photo.area) return false;
    photo.area = known({ name: area.name, kind: area.kind, city: area.city });
    this.#changed(now);
    return true;
  }

  /**
   * Was anything at this spawn point (cell "iy_ix") photographed since `since`? Spawn points re-roll
   * every 30 minutes; clearing an area counts the spot once, whatever stands there now.
   */
  collectedAtCellSince(cell, since) {
    const prefix = `${cell}:`;
    for (const [instance, at] of Object.entries(this.data.instances)) if (at >= since && instance.startsWith(prefix)) return true;
    return false;
  }

  /** Best friends: this species was photographed with your buddy (a heart on its frame). */
  tagWithBuddy(speciesId, now = Date.now()) {
    const rec = this.data.species[speciesId];
    if (!rec || rec.withBuddy) return;
    rec.withBuddy = true;
    this.#changed(now);
  }

  /** A rescued animal of this species went back to the wild (it joins the collection if it wasn't in yet). */
  markReleased(entry, biome = null, ctx = {}, now = Date.now()) {
    const rec = this.data.species[entry.id] || { count: 0, firstAt: now, firstBiome: biome, firstSeason: ctx.season, firstRealm: ctx.realm, lastAt: now };
    rec.released = (rec.released || 0) + 1;
    this.data.species[entry.id] = rec;
    this.#changed(now);
  }

  reset(now = Date.now()) {
    this.data = blank();
    this.#changed(now);
  }

  /** Save it, and tell. */
  #changed(now) {
    this.#save(now);
    this.emit('changed');
  }

  #save(now) {
    for (const [id, t] of Object.entries(this.data.instances)) if (now - t > KEEP_INSTANCES_MS) delete this.data.instances[id];
    this.store?.save(this.data);
  }
}

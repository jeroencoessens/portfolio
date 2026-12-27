// The collection: the species you've met, with your best photo of each of their looks (core/wildlife/skins.js), and the frames you found on
// lost rolls (core/film/rolls.js). has(): you met it, so photographed or cared for one; knows(): met, or seen on a roll. Event: 'changed'.

import { Emitter } from '../base/events.js';
import { bestFinish } from '../film/finish.js';
import { lookOf } from '../wildlife/skins.js';

const KEEP_INSTANCES_MS = 2 * 24 * 3600 * 1000; // after that a spawn you photographed is forgotten
const TIER_SCORE = { clear: 1, sharp: 2, perfect: 3 };

/** How good a photo is; 0: there is none. */
export const shotScore = (shot) => (TIER_SCORE[shot?.tier] || 0) + (shot?.bonuses?.length || 0);

/** Without null and undefined: a save has no empty fields. */
const known = (fields) => Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined && v !== null));

/** To about 11 m. Halves go up, here and in viewOf (C#'s Math.Round goes to the even one). */
const nearby = (degrees) => (Number.isFinite(degrees) ? Math.floor(degrees * 1e4 + 0.5) / 1e4 : null);

const direction = (degrees) => ((Math.round(degrees) % 360) + 360) % 360;

/**
 * What it takes to take a photo again (`view`), rounded for the save. Directions are in degrees.
 * facing: where you looked when you met it, which decides how the animal stands; yaw, zoom: where you stood for the photo;
 * seed: of everything around it; ground: or null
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
  // species id → {count, firstAt, lastAt, atEase?, smallest?, largest?, shots?, complete?, released?}
  //   count: photos (0: you only cared for one); atEase: how many of those At ease; smallest, largest: 0…1 (core/wildlife/size.js);
  //   shots: every bonus you ever got with it; complete: that's its whole shot list; released: how many you let go
  species: {},
  // species id → look → {count, firstAt, lastAt, photo, perfect?}
  //   perfect: one of its photos was a Perfect shot, also when it isn't the one that's kept
  //   photo: {at, tier, bonuses, circle, film, buddy, shy, size, build, biome, season, daylight, weather, tempC, lat, lng, area, view},
  //   without what isn't known. circle: how round you drew it, in percents; area: {name, kind, city?} (setArea); view: see viewOf.
  //   The picture itself isn't here
  looks: {},
  instances: {}, // spawn id → when you photographed it
  // species id → {firstAt, place, looks}, from lost rolls. place: where the first one was lost;
  //   looks: look → {at, place, finish, biome, daylight, size, build, seed}, the finest frame of it
  found: {},
  rolls: 0, // opened so far
  tries: {}, // species id → how many films came to nothing since your last sharp photo of it
});

export class Collection extends Emitter {
  /** skins, rolls: CONFIG.SKINS and CONFIG.ROLLS */
  constructor({ store, skins, rolls }) {
    super();
    this.store = store;
    this.skins = skins;
    this.rolls = rolls;
    this.data = { ...blank(), ...store?.load() };
  }

  has(speciesId) {
    return !!this.data.species[speciesId];
  }

  knows(speciesId) {
    return this.has(speciesId) || !!this.data.found[speciesId];
  }

  /** When you first met or saw it; Infinity: never. */
  firstAt(speciesId) {
    return Math.min(this.data.species[speciesId]?.firstAt ?? Infinity, this.data.found[speciesId]?.firstAt ?? Infinity);
  }

  /** When you last photographed it, or found a frame that wasn't a spare; 0: you don't know it. */
  lastAt(speciesId) {
    return Math.max(this.data.species[speciesId]?.lastAt ?? 0, ...this.#pictures(speciesId).map(({ at }) => at));
  }

  /** The look you got last; null: no picture of it. */
  latestLook(speciesId) {
    return this.#pictures(speciesId).sort((a, b) => b.at - a.at)[0]?.look ?? null;
  }

  /** [{look, at}]: when you last photographed each look, then when you found each frame. */
  #pictures(speciesId) {
    const photos = Object.entries(this.looks(speciesId)).map(([look, { lastAt }]) => ({ look, at: lastAt }));
    return [...photos, ...Object.entries(this.foundOf(speciesId)?.looks || {}).map(([look, { at }]) => ({ look, at }))];
  }

  get knownIds() {
    return Object.keys({ ...this.data.species, ...this.data.found });
  }

  /** null: you haven't met it. */
  record(speciesId) {
    return this.data.species[speciesId] || null;
  }

  /** When you photographed this spawn; undefined: you didn't, or it's forgotten (KEEP_INSTANCES_MS). */
  collectedAt(instanceId) {
    return this.data.instances[instanceId];
  }

  isCollected(instanceId) {
    return this.collectedAt(instanceId) !== undefined;
  }

  looks(speciesId) {
    return this.data.looks[speciesId] || {};
  }

  foundOf(speciesId) {
    return this.data.found[speciesId] || null;
  }

  /** {photo?, perfect?, complete?, found?}: your photo (complete: you also have the species' whole shot list) and the frame from a lost roll. */
  picturesOf(speciesId, look) {
    const { photo, perfect } = this.looks(speciesId)[look] || {};
    return known({ photo, perfect, complete: photo && this.record(speciesId)?.complete, found: this.foundOf(speciesId)?.looks[look] });
  }

  triesOf(speciesId) {
    return this.data.tries[speciesId] || 0;
  }

  /** A film came to nothing: you missed, or it moved. */
  tried(speciesId, now = Date.now()) {
    this.data.tries[speciesId] = this.triesOf(speciesId) + 1;
    this.#save(now);
  }

  shotsOf(speciesId) {
    return this.record(speciesId)?.shots || [];
  }

  /** The looks you have a picture of: your own, or from a lost roll. */
  looksOf(speciesId) {
    return Object.keys({ ...this.looks(speciesId), ...this.foundOf(speciesId)?.looks });
  }

  /** species id → looksOf(), for every species you know. */
  looksKnown() {
    return Object.fromEntries(this.knownIds.map((id) => [id, this.looksOf(id)]));
  }

  /**
   * The look that stands for a species: that of your best photo, or without one of the finest frame you found; the newest of equals.
   * @returns {object|null}  as picturesOf, with its `look`; null: you have no picture of it
   */
  cover(speciesId) {
    const best = (looks, score) => {
      const [first] = Object.entries(looks).sort(([, a], [, b]) => score(b) - score(a) || b.at - a.at);
      return first ? { look: first[0], ...this.picturesOf(speciesId, first[0]) } : null;
    };
    const photos = Object.fromEntries(Object.entries(this.looks(speciesId)).map(([look, l]) => [look, l.photo]));
    return best(photos, shotScore) || best(this.foundOf(speciesId)?.looks || {}, (f) => f.finish);
  }

  /** How many species you met, and of how many you have a photo At ease. */
  get totals() {
    const met = Object.values(this.data.species);
    return { species: met.length, atEase: met.filter((s) => s.atEase).length };
  }

  /**
   * Record a photo of a spawn.
   * @param {{instance, biome, skin?, shiny?, shy?, size?, build?, list?}} spawn  instance: its id; list: shotList of core/photo/hints.js
   * @param {object} ctx  the world then (core/world/world.js contextAt)
   * @param {{tier, bonuses, circle?, film?, buddy?, lat?, lng?, view?}} shot  film, buddy: ids; view: viewOf()
   * @returns {{record, look, first, newLook, kept, fresh}|null}  first: your first photo of the species; newLook: of this look; kept: it's the look's
   *   photo now; fresh: the bonuses you didn't have of the species yet; null: you photographed this one already
   */
  observe(entry, spawn, ctx, shot, now = Date.now()) {
    if (this.isCollected(spawn.instance)) return null;
    this.data.instances[spawn.instance] = now;
    delete this.data.tries[entry.id];

    const before = this.data.species[entry.id];
    const record = { firstAt: now, ...before, count: (before?.count || 0) + 1, lastAt: now };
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
    const { season, daylight, weather, tempC } = ctx;
    const { biome, shy, size, build } = spawn;
    const photo = kept
      ? known({ at: now, tier, bonuses, circle, film, buddy, shy, size, build, biome, season, daylight, weather, tempC, lat: nearby(shot.lat), lng: nearby(shot.lng), view })
      : was.photo;
    const perfect = tier === 'perfect' || was?.perfect;
    this.data.looks[entry.id] = { ...this.looks(entry.id), [look]: known({ count: (was?.count || 0) + 1, firstAt: was?.firstAt ?? now, lastAt: now, photo, perfect }) };

    this.#changed(now);
    return { record, look, first: record.count === 1, newLook: !was, kept, fresh };
  }

  /**
   * Put the frames of a lost roll (core/film/rolls.js whatsOnIt) in the collection.
   * @param {{id:string}} place  where it was lost
   * @returns {object[]}  the frames with their `news`: 'species' (you didn't know it), 'look' (a new one of a species you know),
   *   'better' (a finer finish than yours) or 'spare' (yours is as fine: not kept)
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

  /** Where a photo was taken: that name comes later, from the map. at: the photo's time; one that replaced it since doesn't get the name */
  setArea(speciesId, look, at, area, now = Date.now()) {
    const photo = this.looks(speciesId)[look]?.photo;
    if (!area || photo?.at !== at || photo.area) return false;
    photo.area = known({ name: area.name, kind: area.kind, city: area.city });
    this.#changed(now);
    return true;
  }

  /** Did you photograph anything at this spawn point since then? cell: "iy_ix", what the id of a spawn there starts with ("iy_ix:…"). */
  collectedAtCellSince(cell, since) {
    const prefix = `${cell}:`;
    for (const [instance, at] of Object.entries(this.data.instances)) if (at >= since && instance.startsWith(prefix)) return true;
    return false;
  }

  /** You let one go: from then on you've met it, also without a photo. */
  markReleased(entry, now = Date.now()) {
    const rec = this.data.species[entry.id] || { count: 0, firstAt: now, lastAt: now };
    rec.released = (rec.released || 0) + 1;
    this.data.species[entry.id] = rec;
    this.#changed(now);
  }

  reset(now = Date.now()) {
    this.data = blank();
    this.#changed(now);
  }

  #changed(now) {
    this.#save(now);
    this.emit('changed');
  }

  #save(now) {
    for (const [id, t] of Object.entries(this.data.instances)) if (now - t > KEEP_INSTANCES_MS) delete this.data.instances[id];
    this.store?.save(this.data);
  }
}

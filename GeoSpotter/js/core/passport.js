// Stamps: the field passport. Engine-agnostic like collection.js; this is the same idea for places.
//   • place stamps – every real place you visit, liberate or bear witness at gets a stamp (once;
//                    later visits only count up); symbolic scenes don't
//   • area stamps  – the first stamp or photo in a neighbourhood, village or town adds that
//                    area's postmark; the area remembers the places stamped and species
//                    photographed there ("documented")
// Area names come from services/area-names.js. Persistence goes through a {load, save} adapter. Event: 'changed'.

import { Emitter } from './events.js';

const blank = () => ({
  places: {}, // place id → {name, kind, area: areaId|null, firstAt, lastAt, count, lat?, lng?}: where it is only until its area is known
  areas: {}, // area id → {name, kind, city, firstAt, lastAt, places: [placeId], species: [speciesId]}
});

export class Passport extends Emitter {
  constructor({ store }) {
    super();
    this.store = store;
    this.data = { ...blank(), ...(store?.load() || {}) };
  }

  hasPlace(placeId) {
    return !!this.data.places[placeId];
  }

  get placeCount() {
    return Object.keys(this.data.places).length;
  }

  get areaCount() {
    return Object.keys(this.data.areas).length;
  }

  /**
   * Stamp a place you just claimed. Its area follows (setArea): the name comes from the map's tiles, which may take a moment.
   * @param {{id:string, name:string, kind:string, lat:number, lng:number}} place
   * @returns {boolean} its first stamp?
   */
  stampPlace({ id, name, kind, lat, lng }, now = Date.now()) {
    const had = this.data.places[id];
    const stamp = had ? { ...had, lastAt: now, count: had.count + 1 } : { name, kind, area: null, firstAt: now, lastAt: now, count: 1 };
    this.data.places[id] = stamp.area ? stamp : { ...stamp, lat, lng };
    this.#save();
    this.emit('changed', {});
    return !had;
  }

  /** The stamps whose area isn't known yet, and where they are: [{id, lat, lng}]. */
  get unnamed() {
    return Object.entries(this.data.places)
      .filter(([, p]) => !p.area && p.lat !== undefined)
      .map(([id, { lat, lng }]) => ({ id, lat, lng }));
  }

  /** File a stamped place under its area. Returns true if the area is new. */
  setArea(placeId, area, now = Date.now()) {
    const record = this.data.places[placeId];
    if (!record || !area) return false;
    record.area ||= area.id;
    delete record.lat;
    delete record.lng;
    const newArea = this.#touchArea(area, now, (a) => !a.places.includes(placeId) && a.places.push(placeId));
    this.#save();
    this.emit('changed', {});
    return newArea;
  }

  /** You photographed a species in this area. now: when that was; the area's name may come long after. Returns true if the area is new. */
  document(speciesId, area, now = Date.now()) {
    if (!area) return false;
    const newArea = this.#touchArea(area, now, (a) => !a.species.includes(speciesId) && a.species.push(speciesId));
    this.#save();
    this.emit('changed', {});
    return newArea;
  }

  /** The areas where you photographed a species, the first one first: [{id, name, kind, city, …}]. */
  areasWith(speciesId) {
    return Object.entries(this.data.areas)
      .filter(([, a]) => a.species.includes(speciesId))
      .map(([id, a]) => ({ id, ...a }));
  }

  /** Create or update an area; returns true if it's new. */
  #touchArea(area, now, update) {
    const isNew = !this.data.areas[area.id];
    const a = (this.data.areas[area.id] ??= { name: area.name, kind: area.kind, city: area.city || null, firstAt: now, lastAt: now, places: [], species: [] });
    a.firstAt = Math.min(a.firstAt, now);
    a.lastAt = Math.max(a.lastAt, now);
    update(a);
    return isNew;
  }

  reset() {
    this.data = blank();
    this.#save();
    this.emit('changed', {});
  }

  #save() {
    this.store?.save(this.data);
  }
}

// Stamps: the field passport. Engine-agnostic like collection.js; this is the same idea for places.
//   • place stamps – every real place you visit, liberate or bear witness at gets a stamp (once;
//                    later visits only count up); symbolic scenes don't
//   • area stamps  – the first stamp or photo in a neighbourhood, village or town adds that
//                    area's postmark; the area remembers the places stamped and species
//                    photographed there ("documented")
// Area names come from services/area-names.js. Persistence goes through a {load, save} adapter. Event: 'changed'.

import { Emitter } from './events.js';

const blank = () => ({
  places: {}, // place id → {name, kind, area: areaId|null, firstAt, lastAt, count}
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
   * Stamp a place you just claimed. Its area may be named later (setArea): the name comes from map tiles.
   * @param {{id:string, name:string, kind:string}} place
   * @param {{id:string, name:string, kind:string, city:string|null}|null} [area]
   * @returns {{first:boolean, newArea:boolean, record:object}}
   */
  stampPlace(place, area = null, now = Date.now()) {
    const prev = this.data.places[place.id];
    const record = prev
      ? { ...prev, count: prev.count + 1, lastAt: now, area: prev.area || area?.id || null }
      : { name: place.name, kind: place.kind, area: area?.id || null, firstAt: now, lastAt: now, count: 1 };
    this.data.places[place.id] = record;
    const newArea = this.#touchArea(area, now, (a) => !a.places.includes(place.id) && a.places.push(place.id));
    this.#save();
    this.emit('changed', {});
    return { first: !prev, newArea, record };
  }

  /** File a stamped place under its area. Returns true if the area is new. */
  setArea(placeId, area, now = Date.now()) {
    const record = this.data.places[placeId];
    if (!record || !area) return false;
    record.area ||= area.id;
    const newArea = this.#touchArea(area, now, (a) => !a.places.includes(placeId) && a.places.push(placeId));
    this.#save();
    this.emit('changed', {});
    return newArea;
  }

  /** You photographed a species in this area. now: when that was; the area's name may come long after. */
  document(speciesId, area, now = Date.now()) {
    if (!area) return { newArea: false };
    const newArea = this.#touchArea(area, now, (a) => !a.species.includes(speciesId) && a.species.push(speciesId));
    this.#save();
    this.emit('changed', {});
    return { newArea };
  }

  /** The areas where you photographed a species, the first one first: [{id, name, kind, city, …}]. */
  areasWith(speciesId) {
    return Object.entries(this.data.areas)
      .filter(([, a]) => a.species.includes(speciesId))
      .map(([id, a]) => ({ id, ...a }));
  }

  /** Create or update an area; returns true if it's new. */
  #touchArea(area, now, update) {
    if (!area) return false;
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

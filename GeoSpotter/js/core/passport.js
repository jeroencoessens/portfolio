// Stamps: the field passport. Engine-agnostic like collection.js (the sticker book for species);
// this is the same idea for places.
//   • place stamps – every real place you visit, liberate or bear witness at gets a stamp (once;
//                    later visits only count up)
//   • area stamps  – the first stamp or photo in a neighbourhood, village or town adds that
//                    area's postmark; the area remembers the places stamped and species
//                    photographed there ("documented")
// Area names come from services/area-names.js. Persistence goes through a {load, save} adapter.
//
// Events: 'stamped' {place, first, newArea}, 'documented' {speciesId, area, newArea}, 'changed'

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
   * Stamp a place you just claimed.
   * @param {{id:string, name:string, kind:string}} place
   * @param {{id:string, name:string, kind:string, city:string|null}|null} area
   * @returns {{first:boolean, newArea:boolean, record:object}}
   */
  stampPlace(place, area, now = Date.now()) {
    const prev = this.data.places[place.id];
    const record = prev
      ? { ...prev, count: prev.count + 1, lastAt: now, area: prev.area || area?.id || null }
      : { name: place.name, kind: place.kind, area: area?.id || null, firstAt: now, lastAt: now, count: 1 };
    this.data.places[place.id] = record;
    const newArea = this.#touchArea(area, now, (a) => !a.places.includes(place.id) && a.places.push(place.id));
    this.#save();
    this.emit('stamped', { place: record, first: !prev, newArea });
    this.emit('changed', {});
    return { first: !prev, newArea, record };
  }

  /** You photographed a species in this area. */
  document(speciesId, area, now = Date.now()) {
    if (!area) return { newArea: false };
    const newArea = this.#touchArea(area, now, (a) => !a.species.includes(speciesId) && a.species.push(speciesId));
    this.#save();
    this.emit('documented', { speciesId, area, newArea });
    this.emit('changed', {});
    return { newArea };
  }

  /** Create or update an area; returns true if it's new. */
  #touchArea(area, now, update) {
    if (!area) return false;
    const isNew = !this.data.areas[area.id];
    const a = (this.data.areas[area.id] ??= { name: area.name, kind: area.kind, city: area.city || null, firstAt: now, lastAt: now, places: [], species: [] });
    a.lastAt = now;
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

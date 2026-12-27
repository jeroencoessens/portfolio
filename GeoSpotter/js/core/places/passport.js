// The field passport: a stamp for every place you claimed, and for every area where you claimed a place or took a photo. Event: 'changed'.

import { Emitter } from '../base/events.js';

const blank = () => ({
  places: {}, // id → {name, kind, area: id | null, firstAt, lastAt, count, lat?, lng?}; lat, lng: only until its area is known
  areas: {}, // id → {name, kind, city, firstAt, lastAt, places: ids, species: ids}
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

  /** True for its first stamp. Its area comes later (setArea): the name of that may take a moment. */
  stampPlace({ id, name, kind, lat, lng }, now = Date.now()) {
    const had = this.data.places[id];
    const stamp = had ? { ...had, lastAt: now, count: had.count + 1 } : { name, kind, area: null, firstAt: now, lastAt: now, count: 1 };
    this.data.places[id] = stamp.area ? stamp : { ...stamp, lat, lng };
    this.#changed();
    return !had;
  }

  /** The places whose area isn't known yet: [{id, lat, lng}]. */
  get unnamed() {
    return Object.entries(this.data.places)
      .filter(([, p]) => !p.area && p.lat !== undefined)
      .map(([id, { lat, lng }]) => ({ id, lat, lng }));
  }

  /** The area a stamped place is in. True if it's a new one. */
  setArea(placeId, area, now = Date.now()) {
    const record = this.data.places[placeId];
    if (!record || !area) return false;
    record.area ||= area.id;
    delete record.lat;
    delete record.lng;
    const newArea = this.#touchArea(area, now, (a) => !a.places.includes(placeId) && a.places.push(placeId));
    this.#changed();
    return newArea;
  }

  /** You photographed a species in this area. now: when that was; the area's name may come long after. True if it's a new one. */
  document(speciesId, area, now = Date.now()) {
    if (!area) return false;
    const newArea = this.#touchArea(area, now, (a) => !a.species.includes(speciesId) && a.species.push(speciesId));
    this.#changed();
    return newArea;
  }

  /** The areas where you photographed a species, in the order you got them. */
  areasWith(speciesId) {
    return Object.entries(this.data.areas)
      .filter(([, a]) => a.species.includes(speciesId))
      .map(([id, a]) => ({ id, ...a }));
  }

  /** True if it's new. */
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
    this.#changed();
  }

  #changed() {
    this.store?.save(this.data);
    this.emit('changed');
  }
}

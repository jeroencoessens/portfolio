// The animals in your care, and what you took today of what there is once a day. Saved with your walks (core/walking/movement.js).
// Event: 'recovered' {patient}

import { dayKey } from '../base/days.js';
import { Emitter } from '../base/events.js';

export const isWell = ({ doneM, needM }) => doneM >= needM;

export class Care extends Emitter {
  /** An empty save. patients: {uid, speciesId, needM, doneM}[], in metres walked; daily: id → the day you took it (dayKey). */
  static blank = () => ({ patients: [], daily: {} });

  /** rules: CONFIG.MOVEMENT.CARE; data: as blank(); changed: (now: Date) saves it, and tells */
  constructor(rules, data, changed) {
    super();
    this.R = rules;
    this.data = data;
    this.changed = changed;
  }

  get readyCount() {
    return this.data.patients.filter(isWell).length;
  }

  get room() {
    return Math.max(0, this.R.PLACES - this.data.patients.length); // an older save can have more than PLACES
  }

  /** Is it still there today? id: of a sanctuary, or of a kind of place with a `daily` (POI_KINDS). */
  hasToday(id, now = new Date()) {
    return this.data.daily[id] !== dayKey(now);
  }

  takeToday(id, now = new Date()) {
    this.data.daily[id] = dayKey(now);
    this.changed(now);
  }

  tidy(now) {
    const today = dayKey(now);
    for (const [id, day] of Object.entries(this.data.daily)) if (day !== today) delete this.data.daily[id];
  }

  /** Take in an animal of the catalogue. Returns the patient; null: no room. */
  admit(entry, now = new Date()) {
    if (!this.room) return null;
    const p = { uid: `${entry.id}:${now.getTime()}`, speciesId: entry.id, needM: this.R.NEED_M[entry.rarity], doneM: 0 };
    this.data.patients.push(p);
    this.changed(now);
    return p;
  }

  /** Let it go. Returns the patient; null: not well yet, or not here. */
  release(uid, now = new Date()) {
    const p = this.#patient(uid);
    if (!p || !isWell(p)) return null;
    this.data.patients = this.data.patients.filter((x) => x !== p);
    this.changed(now);
    return p;
  }

  /** A meal is as good as walking MEAL_M. Returns the patient; null: well already, or not here. */
  feed(uid, now = new Date()) {
    const p = this.#patient(uid);
    if (!p || isWell(p)) return null;
    this.#recover(p, this.R.MEAL_M);
    this.changed(now);
    return p;
  }

  /** Returns whether one is well again now. */
  walked(metres) {
    let well = false;
    for (const p of this.data.patients) if (!isWell(p) && this.#recover(p, metres)) well = true;
    return well;
  }

  #patient(uid) {
    return this.data.patients.find((p) => p.uid === uid);
  }

  #recover(p, metres) {
    p.doneM = Math.min(p.needM, p.doneM + metres);
    if (!isWell(p)) return false;
    this.emit('recovered', { patient: p });
    return true;
  }
}

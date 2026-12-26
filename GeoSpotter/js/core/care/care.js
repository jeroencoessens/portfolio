// The animals in your care: each in a place of its own, getting better with every km you walk (and sooner with a meal), until you let it
// go. What there is once a day (a sanctuary's animal, a zoo's extra) is remembered here too. Engine-agnostic.
//
// It's part of what walking saves (core/walking/movement.js makes it, tells it what you walked, and tells when it changed).
// Events: 'recovered' {patient}

import { dayKey } from '../base/days.js';
import { Emitter } from '../base/events.js';

/** The permanent places: 'home', 'home2', … */
const homeSlots = (n) => Array.from({ length: n }, (_, i) => ({ id: i ? `home${i + 1}` : 'home', permanent: true }));

export class Care extends Emitter {
  /** An empty save. daily: id → the day you took it (hasToday). rules = CONFIG.MOVEMENT.CARE */
  static blank = (rules) => ({ slots: homeSlots(rules.HOME_SLOTS), patients: [], released: 0, nextSlot: 1, daily: {} });

  /**
   * @param {object} rules  CONFIG.MOVEMENT.CARE
   * @param {(now: Date) => void} changed  save it, and tell
   */
  constructor(rules, changed) {
    super();
    this.R = rules;
    this.changed = changed;
  }

  /** What's saved of it. Saves from before there were HOME_SLOTS permanent places get the missing ones. */
  load(data) {
    this.data = data;
    const missing = homeSlots(this.R.HOME_SLOTS).filter((h) => !data.slots.some((s) => s.id === h.id));
    if (!missing.length) return;
    data.slots = [...data.slots.filter((s) => s.permanent), ...missing, ...data.slots.filter((s) => !s.permanent)];
    this.#fillSlots();
  }

  /** Patients that are recovering (have a place), in the order they came in. */
  get inCare() {
    return this.data.patients.filter((p) => p.slot);
  }

  get waiting() {
    return this.data.patients.filter((p) => !p.slot);
  }

  get readyCount() {
    return this.inCare.filter((p) => p.doneM >= p.needM).length;
  }

  /** How many more could recover at the same time. */
  get room() {
    return this.data.slots.length - this.inCare.length;
  }

  /** Some things are there once per local day: each sanctuary's animal, and what a kind of place gives extra (POI_KINDS[k].daily). Is this one still there? */
  hasToday(id, now = new Date()) {
    return this.data.daily?.[id] !== dayKey(now);
  }

  /** You took it. */
  takeToday(id, now = new Date()) {
    (this.data.daily ||= {})[id] = dayKey(now);
    this.changed(now);
  }

  /** Of what there is once a day only today's is worth keeping. */
  tidy(now) {
    const today = dayKey(now);
    for (const [id, day] of Object.entries(this.data.daily || {})) if (day !== today) delete this.data.daily[id];
  }

  /**
   * Take in a rescued animal. Returns the patient, or null if care is full (core/care/rescue.js takeIn: a sanctuary takes it in instead).
   * @param {{id:string, rarity:number}} entry  catalogue entry
   */
  admit(entry, source, now = Date.now()) {
    if (this.data.patients.length >= this.R.MAX_PATIENTS) return null;
    const p = { uid: `${entry.id}:${now}`, speciesId: entry.id, needM: this.R.NEED_M[entry.rarity], doneM: 0, source, at: now, slot: null };
    this.data.patients.push(p);
    this.#fillSlots();
    this.changed(new Date(now));
    return p;
  }

  /** A foster place (from a level-up or the 25 km weekly goal): good for FOSTER_USES recoveries. */
  addFosterSlot(now = new Date()) {
    this.data.slots.push({ id: `foster${this.data.nextSlot++}`, permanent: false, uses: this.R.FOSTER_USES });
    this.#fillSlots();
    this.changed(now);
  }

  /** Release a recovered patient. Returns it, or null if it isn't ready. */
  release(uid, now = new Date()) {
    const D = this.data;
    const p = this.inCare.find((x) => x.uid === uid);
    if (!p || p.doneM < p.needM) return null;
    D.patients = D.patients.filter((x) => x !== p);
    const slot = D.slots.find((s) => s.id === p.slot);
    if (slot && !slot.permanent && --slot.uses <= 0) D.slots = D.slots.filter((s) => s !== slot);
    D.released++;
    this.#fillSlots();
    this.changed(now);
    return p;
  }

  /** A meal for a patient with a place: as good as walking MEAL_M for it. Returns the patient, or null (not in care, or well again). */
  feed(uid, now = new Date()) {
    const p = this.inCare.find((x) => x.uid === uid);
    if (!p || p.doneM >= p.needM) return null;
    this.#recover(p, this.R.MEAL_M);
    this.changed(now);
    return p;
  }

  /** You walked so far: everyone with a place recovers. True if one is well again now. */
  walked(metres) {
    let well = false;
    for (const p of this.inCare) if (p.doneM < p.needM && this.#recover(p, metres)) well = true;
    return well;
  }

  /** True if it's well again now. */
  #recover(p, metres) {
    p.doneM = Math.min(p.needM, p.doneM + metres);
    if (p.doneM < p.needM) return false;
    this.emit('recovered', { patient: p });
    return true;
  }

  #fillSlots() {
    const used = new Set(this.data.patients.map((p) => p.slot).filter(Boolean));
    for (const p of this.waiting) {
      const free = this.data.slots.find((s) => !used.has(s.id));
      if (!free) break;
      p.slot = free.id;
      used.add(free.id);
    }
  }
}

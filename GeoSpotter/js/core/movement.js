// Movement rewards, web phase (docs/MOVEMENT-REWARDS.md §9 step 1). Engine-agnostic.
//
// Distance walked WITH THE GAME OPEN is credited by speed band (walk/run 100 %, bike 50 %,
// vehicle 0) and feeds:
//   • trail markers   – a small reward every km (daily cap)
//   • weekly goals    – 5 / 25 / 50 km, Monday 00:00 local
//   • calendar        – credited metres per local day; lifetime and per-biome badges
//   • the buddy       – bond hearts per km (×2 in its favourite biome); levels unlock perks
//   • care            – rescued patients recover with your km (a meal helps), then you release them
// With the game closed nothing can be counted in a browser; a native app would feed the same
// `credit()` from HealthKit / Health Connect.
//
// Events: 'marker' {km}, 'weekly' {km}, 'heart' {speciesId, hearts, level, levelUp},
//         'gift' {speciesId}, 'recovered' {patient}, 'badge' {id, km, biome?}, 'changed'
// Persistence goes through a {load, save} adapter.

import { Emitter } from './events.js';

/** Speed band from metres per second. rules = CONFIG.MOVEMENT.BANDS */
export function speedBand(mps, rules) {
  if (!(mps >= 0)) return 'walk';
  if (mps <= rules.WALK_MAX) return 'walk';
  if (mps <= rules.RUN_MAX) return 'run';
  if (mps <= rules.BIKE_MAX) return 'bike';
  return 'vehicle';
}

const pad = (n) => String(n).padStart(2, '0');
/** Local calendar day, e.g. "2026-12-04". */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** The local Monday that starts this week, as a day key. */
export function weekKey(d = new Date()) {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return dayKey(m);
}

/** What the signpost at a kilometre gives: the drops take turns. rules = CONFIG.MOVEMENT */
export const markerDrops = (km, rules) => rules.MARKER_DROPS[(km - 1) % rules.MARKER_DROPS.length];

/** Bond level (0–4) for a number of hearts. */
export const bondLevel = (hearts, levels) => levels.filter((h) => hearts >= h).length;

/** The permanent care slots: 'home', 'home2', … */
const homeSlots = (n) => Array.from({ length: n }, (_, i) => ({ id: i ? `home${i + 1}` : 'home', permanent: true }));

/** An empty save. Trail markers continue from the km already walked. */
function blank(rules, totalM, now) {
  return {
    totalM, // credited lifetime metres
    biomes: {}, // credited metres per biome
    days: {}, // local day key → credited metres (calendar)
    week: { key: weekKey(now), m: 0, claimed: [] }, // this week's metres and goals reached (km)
    markers: { nextAtM: Math.floor(totalM / 1000) * 1000 + 1000, day: dayKey(now), count: 0 },
    badges: [], // 'km10', 'biome:forest'…
    buddyId: null,
    bonds: {}, // speciesId → {hearts, progressM: metres since the last heart, km: metres together, giftAtM: those at the last gift}
    care: { slots: homeSlots(rules.CARE.HOME_SLOTS), patients: [], released: 0, nextSlot: 1, daily: {} }, // daily: id → the day you took it (hasToday)
  };
}

export class Movement extends Emitter {
  /**
   * @param {{rules: object, store?: {load:Function, save:Function}, seedBiomes?: Record<string, number>|null, now?: Date}} o
   *   rules = CONFIG.MOVEMENT; seedBiomes = metres per biome from an older save, used when there is no save yet
   */
  constructor({ rules, store, seedBiomes = null, now = new Date() }) {
    super();
    this.R = rules;
    this.store = store;
    let s = store?.load();
    const seeded = !s && !!seedBiomes && Object.keys(seedBiomes).length > 0;
    if (seeded) s = { biomes: { ...seedBiomes }, totalM: Object.values(seedBiomes).reduce((a, b) => a + b, 0) };
    s ||= {};
    this.data = { ...blank(rules, s.totalM || 0, now), ...s };
    this.#addHomeSlots();
    this.dirty = false;
    if (seeded) this.#save(now);
  }

  /** Saves from before there were HOME_SLOTS permanent care slots get the missing ones. */
  #addHomeSlots() {
    const C = this.data.care;
    const missing = homeSlots(this.R.CARE.HOME_SLOTS).filter((h) => !C.slots.some((s) => s.id === h.id));
    if (!missing.length) return;
    C.slots = [...C.slots.filter((s) => s.permanent), ...missing, ...C.slots.filter((s) => !s.permanent)];
    this.#fillSlots();
  }

  // --- read-outs ---------------------------------------------------------------------------

  /** Credited metres today (local day). */
  todayM(now = new Date()) {
    return this.data.days[dayKey(now)] || 0;
  }

  /** Credited metres this week (since Monday 00:00 local). */
  weekM(now = new Date()) {
    return this.data.week.key === weekKey(now) ? this.data.week.m : 0;
  }

  /** Weekly goals (km) already reached this week. */
  weekReached(now = new Date()) {
    return this.data.week.key === weekKey(now) ? this.data.week.claimed : [];
  }

  // --- buddy -----------------------------------------------------------------------------

  get buddyBond() {
    return this.data.buddyId ? this.#bond(this.data.buddyId) : null;
  }

  /** The buddy's bond level, 0–4 (0 = no perks yet, or no buddy). */
  get buddyLevel() {
    const b = this.buddyBond;
    return b ? bondLevel(b.hearts, this.R.BUDDY.LEVELS) : 0;
  }

  #bond(id) {
    return (this.data.bonds[id] ??= { hearts: 0, progressM: 0, km: 0, giftAtM: 0 });
  }

  setBuddy(speciesId, now = new Date()) {
    this.data.buddyId = speciesId;
    if (speciesId) this.#bond(speciesId);
    this.#save(now);
    this.emit('changed', {});
  }

  // --- care --------------------------------------------------------------------------------

  /** Patients that are recovering (have a slot), in the order they came in. */
  get inCare() {
    return this.data.care.patients.filter((p) => p.slot);
  }

  get waiting() {
    return this.data.care.patients.filter((p) => !p.slot);
  }

  get readyCount() {
    return this.data.care.patients.filter((p) => p.slot && p.doneM >= p.needM).length;
  }

  /** Some things are there once per local day: each sanctuary's animal, and what a kind of place gives extra (POI_KINDS[k].daily). Is this one still there? */
  hasToday(id, now = new Date()) {
    return this.data.care.daily?.[id] !== dayKey(now);
  }

  /** You took it. */
  takeToday(id, now = new Date()) {
    (this.data.care.daily ||= {})[id] = dayKey(now);
    this.#save(now);
  }

  /**
   * Take in a rescued animal. Returns the patient, or null if care is full (a sanctuary takes it in
   * instead, and the rescue pays CARE.FULL_XP: app/care.js).
   * @param {{id:string, rarity:number}} entry  catalogue entry
   */
  admit(entry, source, now = Date.now()) {
    const C = this.data.care;
    if (C.patients.length >= this.R.CARE.MAX_PATIENTS) return null;
    const p = { uid: `${entry.id}:${now}`, speciesId: entry.id, needM: this.R.CARE.NEED_M[entry.rarity], doneM: 0, source, at: now, slot: null };
    C.patients.push(p);
    this.#fillSlots();
    this.#save(new Date(now));
    this.emit('changed', {});
    return p;
  }

  /** A foster slot (from a level-up or the 25 km weekly goal): good for USES recoveries. */
  addFosterSlot(now = new Date()) {
    const C = this.data.care;
    C.slots.push({ id: `foster${C.nextSlot++}`, permanent: false, uses: this.R.CARE.FOSTER_USES });
    this.#fillSlots();
    this.#save(now);
    this.emit('changed', {});
  }

  /** Release a recovered patient. Returns it, or null if it isn't ready. */
  release(uid, now = new Date()) {
    const C = this.data.care;
    const p = C.patients.find((x) => x.uid === uid);
    if (!p || !p.slot || p.doneM < p.needM) return null;
    C.patients = C.patients.filter((x) => x !== p);
    const slot = C.slots.find((s) => s.id === p.slot);
    if (slot && !slot.permanent && --slot.uses <= 0) C.slots = C.slots.filter((s) => s !== slot);
    C.released++;
    this.#fillSlots();
    this.#save(now);
    this.emit('changed', {});
    return p;
  }

  /** A meal for a patient with a slot: as good as walking CARE.MEAL_M for it. Returns the patient, or null (not in care, or well again). */
  feed(uid, now = new Date()) {
    const p = this.inCare.find((x) => x.uid === uid);
    if (!p || p.doneM >= p.needM) return null;
    this.#recover(p, this.R.CARE.MEAL_M);
    this.#save(now);
    this.emit('changed', {});
    return p;
  }

  #recover(p, metres) {
    p.doneM = Math.min(p.needM, p.doneM + metres);
    if (p.doneM >= p.needM) this.emit('recovered', { patient: p });
  }

  #fillSlots() {
    const C = this.data.care;
    const used = new Set(C.patients.map((p) => p.slot).filter(Boolean));
    for (const p of C.patients) {
      if (p.slot) continue;
      const free = C.slots.find((s) => !used.has(s.id));
      if (!free) break;
      p.slot = free.id;
      used.add(free.id);
    }
  }

  // --- crediting ------------------------------------------------------------------------------

  /**
   * Credit a stretch of real movement: a few metres at a time while you play. A native app's health data counts the same: a
   * lot at once (which brings one gift of the buddy, not a pile), and maybe from a while ago (then it's on that day's page of
   * the calendar, but last week's walk doesn't count for this week's goals).
   * @param {number} metres
   * @param {{band:string, biome?:string|null, buddy?:{rarity:number, favourite:string}|null}} o
   */
  credit(metres, { band = 'walk', biome = null, buddy = null }, now = new Date()) {
    const R = this.R;
    const m = metres * R.BAND_CREDIT[band];
    if (!(m > 0)) return;
    const D = this.data;
    const day = dayKey(now);
    D.totalM += m;
    if (biome) D.biomes[biome] = (D.biomes[biome] || 0) + m;
    D.days[day] = (D.days[day] || 0) + m;

    // Weekly goals.
    const week = weekKey(now);
    if (week > D.week.key) D.week = { key: week, m: 0, claimed: [] };
    if (week === D.week.key) D.week.m += m;
    for (const km of R.WEEKLY_KM) {
      if (D.week.m >= km * 1000 && !D.week.claimed.includes(km)) {
        D.week.claimed.push(km);
        this.emit('weekly', { km });
      }
    }

    // Trail markers: one per km of lifetime distance, at most MARKERS_PER_DAY a day.
    if (day > D.markers.day) D.markers = { ...D.markers, day, count: 0 };
    while (D.totalM >= D.markers.nextAtM) {
      const km = Math.round(D.markers.nextAtM / 1000);
      D.markers.nextAtM += 1000;
      if (D.markers.count < R.MARKERS_PER_DAY) {
        D.markers.count++;
        this.emit('marker', { km });
      }
    }

    // Buddy bond.
    if (D.buddyId && buddy) {
      const b = this.#bond(D.buddyId);
      b.km += m;
      b.progressM += m * (biome && biome === buddy.favourite ? R.BUDDY.FAVOURITE_MULTIPLIER : 1);
      const per = R.BUDDY.M_PER_HEART[buddy.rarity];
      while (b.progressM >= per) {
        b.progressM -= per;
        const before = bondLevel(b.hearts++, R.BUDDY.LEVELS);
        const level = bondLevel(b.hearts, R.BUDDY.LEVELS);
        this.emit('heart', { speciesId: D.buddyId, hearts: b.hearts, level, levelUp: level > before });
      }
      if (bondLevel(b.hearts, R.BUDDY.LEVELS) >= 1 && b.km - b.giftAtM >= R.BUDDY.GIFT_EVERY_M) {
        b.giftAtM = b.km;
        this.emit('gift', { speciesId: D.buddyId });
      }
    }

    // Care: patients with a slot recover.
    for (const p of this.inCare) if (p.doneM < p.needM) this.#recover(p, m);

    // Badges.
    for (const km of R.BADGES_KM) {
      const id = `km${km}`;
      if (D.totalM >= km * 1000 && !D.badges.includes(id)) {
        D.badges.push(id);
        this.emit('badge', { id, km });
      }
    }
    if (biome && D.biomes[biome] >= R.BIOME_BADGE_KM * 1000 && !D.badges.includes(`biome:${biome}`)) {
      D.badges.push(`biome:${biome}`);
      this.emit('badge', { id: `biome:${biome}`, km: R.BIOME_BADGE_KM, biome });
    }
    this.dirty = true;
  }

  /** Save if anything changed (call every few seconds; crediting happens per few metres). */
  flush(now = new Date()) {
    if (this.dirty) this.#save(now);
  }

  reset(now = new Date()) {
    this.data = blank(this.R, 0, now);
    this.#save(now);
    this.emit('changed', {});
  }

  /** `now` decides what's still "today" (tests and ports pass their own clock). */
  #save(now) {
    // Keep about a year of calendar days, and of what there is once a day only today's.
    const keys = Object.keys(this.data.days).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - 400))) delete this.data.days[k];
    const today = dayKey(now);
    for (const [id, day] of Object.entries(this.data.care.daily || {})) if (day !== today) delete this.data.care.daily[id];
    this.dirty = false;
    this.store?.save(this.data);
  }
}

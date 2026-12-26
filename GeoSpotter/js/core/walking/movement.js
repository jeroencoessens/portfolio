// What walking brings (docs/MOVEMENT-REWARDS.md). Engine-agnostic.
//
// Distance walked WITH THE GAME OPEN is credited by speed band (walk/run 100 %, bike 50 %,
// vehicle 0) and feeds:
//   • trail markers   – a small reward every km (daily cap)
//   • weekly goals    – 5 / 25 / 50 km, Monday 00:00 local
//   • calendar        – credited metres per local day; lifetime and per-biome badges
//   • the buddy       – bond hearts per km (×2 in its favourite biome); levels unlock perks
//   • care            – rescued animals recover with your km (core/care/care.js, part of the same save)
// With the game closed nothing can be counted in a browser; a native app would feed the same
// `credit()` from HealthKit / Health Connect.
//
// Events: 'marker' {km}, 'weekly' {km}, 'heart' {speciesId, hearts, level, levelUp},
//         'gift' {speciesId}, 'badge' {id, km, biome?}, 'changed' (also when it's about care)
// Persistence goes through a {load, save} adapter.

import { dayKey, weekKey } from '../base/days.js';
import { Emitter } from '../base/events.js';
import { Care } from '../care/care.js';

/** What the signpost at a kilometre gives: the drops take turns. rules = CONFIG.MOVEMENT */
export const markerDrops = (km, rules) => rules.MARKER_DROPS[(km - 1) % rules.MARKER_DROPS.length];

/** Metres to go until the next signpost with a lost roll of film. rules = CONFIG.MOVEMENT */
export function metresToRoll({ totalM, markers }, rules) {
  for (let i = 0; i < rules.MARKER_DROPS.length; i++) {
    const at = markers.nextAtM + i * 1000;
    if (markerDrops(Math.round(at / 1000), rules).roll) return at - totalM;
  }
  return Infinity;
}

/** Bond level (0–4) for a number of hearts. */
export const bondLevel = (hearts, levels) => levels.filter((h) => hearts >= h).length;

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
    care: Care.blank(rules.CARE),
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
    this.care = new Care(rules.CARE, (when) => this.#changed(when));
    this.care.load(this.data.care);
    this.dirty = false;
    if (seeded) this.#save(now);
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
    this.#changed(now);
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
    let paid = false;
    const pay = (event, what) => {
      paid = true;
      this.emit(event, what);
    };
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
        pay('weekly', { km });
      }
    }

    // Trail markers: one per km of lifetime distance, at most MARKERS_PER_DAY a day.
    if (day > D.markers.day) D.markers = { ...D.markers, day, count: 0 };
    while (D.totalM >= D.markers.nextAtM) {
      const km = Math.round(D.markers.nextAtM / 1000);
      D.markers.nextAtM += 1000;
      if (D.markers.count < R.MARKERS_PER_DAY) {
        D.markers.count++;
        pay('marker', { km });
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
        pay('heart', { speciesId: D.buddyId, hearts: b.hearts, level, levelUp: level > before });
      }
      if (bondLevel(b.hearts, R.BUDDY.LEVELS) >= 1 && b.km - b.giftAtM >= R.BUDDY.GIFT_EVERY_M) {
        b.giftAtM = b.km;
        pay('gift', { speciesId: D.buddyId });
      }
    }

    if (this.care.walked(m)) paid = true;

    // Badges.
    for (const km of R.BADGES_KM) {
      const id = `km${km}`;
      if (D.totalM >= km * 1000 && !D.badges.includes(id)) {
        D.badges.push(id);
        pay('badge', { id, km });
      }
    }
    if (biome && D.biomes[biome] >= R.BIOME_BADGE_KM * 1000 && !D.badges.includes(`biome:${biome}`)) {
      D.badges.push(`biome:${biome}`);
      pay('badge', { id: `biome:${biome}`, km: R.BIOME_BADGE_KM, biome });
    }
    if (paid) this.#changed(now); // at once, or it could pay again after a restart
    else this.dirty = true;
  }

  /** Save what you walked (call every few seconds; crediting happens per few metres). */
  flush(now = new Date()) {
    if (this.dirty) this.#save(now);
  }

  reset(now = new Date()) {
    this.data = blank(this.R, 0, now);
    this.care.load(this.data.care);
    this.#changed(now);
  }

  /** Save it, and tell. */
  #changed(now) {
    this.#save(now);
    this.emit('changed');
  }

  /** `now` decides what's still "today" (tests and ports pass their own clock). */
  #save(now) {
    // Keep about a year of calendar days.
    const keys = Object.keys(this.data.days).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - 400))) delete this.data.days[k];
    this.care.tidy(now);
    this.dirty = false;
    this.store?.save(this.data);
  }
}

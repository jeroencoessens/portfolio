// What walking brings, by CONFIG.MOVEMENT (`rules`): signposts, weekly goals, a calendar, badges, your buddy's bond, and what it does for the animals
// in your care (core/care/care.js, in the same save).
// Events: 'marker' {km}, 'weekly' {km}, 'heart' {speciesId, hearts, level, levelUp}, 'gift' {speciesId}, 'badge' {id, km, biome?},
//   'changed' (also in care, but not for metres alone: those wait for flush())

import { dayKey, weekKey } from '../base/days.js';
import { Emitter } from '../base/events.js';
import { Care } from '../care/care.js';
import { hasPerk } from './buddy.js';

const KEEP_DAYS = 400; // of the calendar: about a year

/** What the signpost at this km gives. */
export const markerDrops = (km, rules) => rules.MARKER_DROPS[(km - 1) % rules.MARKER_DROPS.length];

/** Metres to the next signpost with a lost roll; Infinity: none has one. */
export function metresToRoll({ totalM, markers }, rules) {
  for (let i = 0; i < rules.MARKER_DROPS.length; i++) {
    const at = markers.nextAtM + i * 1000;
    if (markerDrops(Math.round(at / 1000), rules).roll) return at - totalM;
  }
  return Infinity;
}

/** 0: none yet. levels: how many hearts each takes */
export const bondLevel = (hearts, levels) => levels.filter((h) => hearts >= h).length;

/** An empty save. The signposts go on from what was walked already (totalM). */
function blank(rules, totalM, now) {
  return {
    totalM, // all metres that counted…
    biomes: {}, // …by biome
    days: {}, // …by day (dayKey)
    week: { key: weekKey(now), m: 0, claimed: [] }, // claimed: the goals you reached, in km
    markers: { nextAtM: Math.floor(totalM / 1000) * 1000 + 1000, day: dayKey(now), count: 0 },
    badges: [], // 'km10', 'biome:forest'
    buddyId: null,
    bonds: {}, // species id → {hearts, progressM: since the last heart, km: together, but in METRES, giftAtM: `km` at the last gift}
    care: Care.blank(),
  };
}

export class Movement extends Emitter {
  constructor({ rules, store, now = new Date() }) {
    super();
    this.R = rules;
    this.store = store;
    const saved = store?.load() || {};
    this.data = { ...blank(rules, saved.totalM || 0, now), ...saved };
    this.care = new Care(rules.CARE, this.data.care, (when) => this.#changed(when));
    this.dirty = false;
  }

  todayM(now = new Date()) {
    return this.data.days[dayKey(now)] || 0;
  }

  weekM(now = new Date()) {
    return this.data.week.key === weekKey(now) ? this.data.week.m : 0;
  }

  /** The goals you reached this week, in km. */
  weekReached(now = new Date()) {
    return this.data.week.key === weekKey(now) ? this.data.week.claimed : [];
  }

  get buddyBond() {
    return this.data.buddyId ? this.#bond(this.data.buddyId) : null;
  }

  /** 0: no perks yet, or no buddy. */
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

  /**
   * You moved: a few metres, or a lot at once and from days ago (an app that reads health data). Then the buddy brings one gift, not a pile, and
   * last week's walk doesn't count for this week's goals.
   * @param {number} metres
   * @param {{band:string, biome?:string|null, buddy?:{rarity:number, favourite:string}|null}} o  buddy: buddyInfo() of core/walking/buddy.js
   * @param {Date} [now]  when it was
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

    const week = weekKey(now);
    if (week > D.week.key) D.week = { key: week, m: 0, claimed: [] };
    if (week === D.week.key) D.week.m += m;
    for (const km of R.WEEKLY_KM) {
      if (D.week.m >= km * 1000 && !D.week.claimed.includes(km)) {
        D.week.claimed.push(km);
        pay('weekly', { km });
      }
    }

    // Past MARKERS_PER_DAY a signpost is gone, not kept for tomorrow.
    if (day > D.markers.day) D.markers = { ...D.markers, day, count: 0 };
    while (D.totalM >= D.markers.nextAtM) {
      const km = Math.round(D.markers.nextAtM / 1000);
      D.markers.nextAtM += 1000;
      if (D.markers.count < R.MARKERS_PER_DAY) {
        D.markers.count++;
        pay('marker', { km });
      }
    }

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
      if (hasPerk('gifts', this.buddyLevel, R.BUDDY) && b.km - b.giftAtM >= R.BUDDY.GIFT_EVERY_M) {
        b.giftAtM = b.km;
        pay('gift', { speciesId: D.buddyId });
      }
    }

    if (this.care.walked(m)) paid = true;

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

  /** Save the metres since the last time: call it every few seconds. */
  flush(now = new Date()) {
    if (this.dirty) this.#save(now);
  }

  reset(now = new Date()) {
    this.data = blank(this.R, 0, now);
    this.care.data = this.data.care;
    this.#changed(now);
  }

  #changed(now) {
    this.#save(now);
    this.emit('changed');
  }

  #save(now) {
    const days = Object.keys(this.data.days).sort();
    for (const day of days.slice(0, Math.max(0, days.length - KEEP_DAYS))) delete this.data.days[day];
    this.care.tidy(now);
    this.dirty = false;
    this.store?.save(this.data);
  }
}

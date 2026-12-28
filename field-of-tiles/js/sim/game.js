/**
 * The rules of the game, without any graphics. The view calls update() every
 * frame with the player's position and listens to events. Tests and the
 * balance forecast run this same class.
 *
 * Numbers come from config/economy.js and are read at the moment they are
 * needed, so the Economy Lab can change them while you play.
 */
import { KIND } from './worldgen.js';
import { STATE } from './states.js';
import { Missions } from './missions.js';
import { Wildlife } from './wildlife.js';
import { Guardians } from './guardians.js';
import { Lessons } from './lessons.js';
import { Atlas } from './atlas.js';
import { Tutorial } from './tutorial.js';
import { Wild } from './wild.js';
import { Days } from './days.js';
import { Talks } from './talks.js';
import { dayOf } from './clock.js';
import { hash01 } from './rng.js';
import { BUILDINGS, RESCUED, RESIDENTS, SOLID, START, WILD } from '../config/content.js';

const PEOPLE = new Set(['PARTNER', 'ADVISOR']);

export class Game {
  /**
   * @param {object} o
   * @param {import('./hexasphere.js').Hexasphere} o.sphere
   * @param {ReturnType<import('./worldgen.js').generateWorld>} o.world
   * @param {typeof import('../config/economy.js').UNITY_ECONOMY} o.econ
   * @param {() => number} [o.random]
   * @param {import('./clock.js').Clock} [o.clock] real time, for wild places and daily things. The forecast plays without
   * @param {{lat:number, lon:number}} [o.start] where on Earth the player wants to begin. Without it that is Germany, as in Unity
   */
  constructor({ sphere, world, econ, random = Math.random, clock = null, start }) {
    Object.assign(this, { sphere, world, econ, random, clock });
    this.start = Number.isFinite(start?.lat) && Number.isFinite(start?.lon) ? { lat: start.lat, lon: start.lon } : null;
    this.listeners = new Map();
    const n = sphere.count;

    /** STATE per tile. */
    this.state = new Uint8Array(n);
    /** Highest partner level that covers a tile. 0 = outside your reach. */
    this.reach = new Uint8Array(n);
    /** 1 where an Advisor reaches. */
    this.advisorReach = new Uint8Array(n);
    /** Steps left on farms that have been worked on. */
    this.hits = new Map();
    /** What the player built: tile -> type. Crops from world generation are not listed. */
    this.buildings = new Map();
    /** tile -> { tile, reach, resource, advisor, left, delay, timer, hadMission, residents } */
    this.partners = new Map();
    for (let i = 0; i < n; i++) {
      const k = world.kind[i];
      if (k === KIND.FARM || k === KIND.HUB) this.state[i] = STATE.FARMED;
      else if (k === KIND.CROPS) this.state[i] = STATE.BUILT;
    }

    this.resources = { SIGNUPS: 0, VOTES: 0, CREDITS: 0, PITY: econ.tutorial.startPity };
    this.powers = { SIGNUPS: 0, VOTES: 0 };
    this.bought = {}; // "FOREST:SIGNUPS" -> times bought
    this.rescued = Object.fromEntries(RESCUED.map((a) => [a, 0]));
    this.vehicles = new Set();
    this.freed = 0;
    this.incomeTimer = 0;
    this.playTime = 0;
    this.sampleDay = '';

    this.here = 0; // the tile the player stands on
    this.touching = []; // [{ tile, distance }] nearest first, distance 1 = the edge of the tile
    this.contact = new Map(); // tile -> seconds since its last step
    this.autoTimer = 0; // seconds until auto-walk costs something again

    this.lessons = new Lessons(this);
    this.missions = new Missions(this);
    this.wildlife = new Wildlife(this);
    this.guardians = new Guardians(this);
    const home = this.#startTile();
    this.atlas = new Atlas(this, home); // the cities make room for your first Partner
    this.tutorial = new Tutorial(this, home);
    this.wild = new Wild(this);
    this.days = new Days(this);
    this.talks = new Talks(this);
  }

  // ── Events ────────────────────────────────────────────────────────────

  on(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(listener);
    return this;
  }

  emit(type, data = {}) {
    for (const l of this.listeners.get(type) ?? []) l(data);
  }

  // ── Questions ─────────────────────────────────────────────────────────

  isLand(t) {
    return this.world.kind[t] !== KIND.WATER;
  }
  isHub(t) {
    return this.world.kind[t] === KIND.HUB && this.state[t] < STATE.FREED;
  }
  /** The halls of a freed hub stay until something else is built there. */
  hubStands(t) {
    return this.world.kind[t] === KIND.HUB && this.state[t] !== STATE.BUILT;
  }
  /** Free ground: wild, barren or liberated. */
  isOpen(t) {
    return this.isLand(t) && (this.state[t] === STATE.NONE || this.state[t] === STATE.FREED) && !this.atlas?.at(t);
  }
  /** Can something be built here? In your reach that takes freed land, outside it any open land will do. */
  isSite(t) {
    return this.isOpen(t) && (!this.reach[t] || this.state[t] === STATE.FREED || !this.econ.build.onlyFreed);
  }
  /** Which animals are kept here. Fixed per tile, so you rescue the ones you see. */
  farmAnimal(t) {
    return this.talks.animals.get(t) ?? RESCUED[Math.floor(hash01(t, 5) * RESCUED.length)];
  }
  typeAt(t) {
    return this.state[t] === STATE.BUILT ? (this.buildings.get(t) ?? 'CROPS') : null;
  }
  /** How far you stay away from the middle of this tile, or undefined. */
  solidAt(t) {
    return SOLID[this.hubStands(t) ? 'hub' : this.atlas.at(t) ? 'city' : this.typeAt(t)];
  }
  /** Can the residents here be won over right now? */
  canChange(t) {
    return this.state[t] === STATE.FARMED && this.reach[t] > 0 && (this.world.kind[t] !== KIND.HUB || this.advisorReach[t] === 1);
  }
  hitsLeft(t) {
    return this.state[t] === STATE.FARMED ? Math.min(this.hits.get(t) ?? Infinity, this.econ.farm.hits) : 0;
  }
  /** Steps it still takes. Signup power skips a few on a fresh farm. */
  #stepsLeft(t) {
    const { hits, maxFirstHitBonus } = this.econ.farm;
    const left = this.hitsLeft(t);
    return left === hits ? Math.max(1, left - Math.min(Math.max(this.powers.SIGNUPS, 0), maxFirstHitBonus)) : left;
  }
  /** Tiles within touching distance for which `test` is true, nearest first. */
  touched(test) {
    return this.touching.filter((c) => c.distance <= this.econ.farm.contact && test(c.tile)).map((c) => c.tile);
  }
  /** Farms you are winning over right now. */
  workingOn() {
    return this.touched((t) => this.canChange(t));
  }
  /** Tiles you can liberate from here. */
  readyNear() {
    return this.touched((t) => this.state[t] === STATE.READY);
  }
  /** Those your insight pays for, the nearest first. At least one, so the button can show what it costs. */
  payable() {
    const ready = this.readyNear();
    const { pityCost, allowDebt } = this.econ.liberation;
    if (allowDebt || !this.tutorial.done || !(pityCost > 0)) return ready;
    return ready.slice(0, Math.max(1, Math.floor(this.resources.PITY / pityCost)));
  }
  /** The partner you are handing your support to, or undefined. */
  partnerNear() {
    const near = this.touching.find((c) => c.distance <= this.econ.partner.contact && this.partners.has(c.tile));
    return near && this.partners.get(near.tile);
  }
  /** Closest tile for which `test` is true, or undefined. */
  nearest(from, test, steps = 12) {
    return test(from) ? from : this.sphere.within(from, steps).find(test);
  }
  get totalFarms() {
    return this.world.counts.farms;
  }
  get progress() {
    return this.totalFarms ? this.freed / this.totalFarms : 1;
  }

  /**
   * Where the first Partner goes: close to the place the player chose and in the same region. More farms
   * around it are worth a few steps, but whoever chooses Iceland does not want to begin in Greenland.
   */
  #startTile() {
    const { sphere, world, wildlife, guardians } = this;
    const everywhere = 3 * sphere.divisions; // steps
    const { lat, lon } = this.start ?? START;
    const from = this.nearest(sphere.tileAtLatLon(lat, lon), (t) => this.isLand(t), everywhere);
    const region = (t) => wildlife.regionOf(t).region.id;
    const farms = (t, steps) => sphere.within(t, steps).filter((m) => world.kind[m] === KIND.FARM).length;
    const good = (t) => this.isOpen(t) && farms(t, 1) >= 2 && farms(t, 2) >= 5;
    if (!this.start) return this.nearest(from, good, everywhere) ?? from; // so older planets stay as they were
    const fair = (t) => this.isOpen(t) && farms(t, 1) >= 1 && farms(t, 4) >= 3;
    const some = (t) => this.isOpen(t) && farms(t, 1) >= 1; // enough for the tutorial
    const free = (t) => region(t) === region(from) && !guardians.list.some((g) => g.tile === t);
    const found = [good, fair, some].map((test, i) => {
      const tile = this.nearest(from, (t) => test(t) && free(t), 40);
      return { tile, cost: tile === undefined ? Infinity : sphere.angleBetween(from, tile) / sphere.spacing + i * 2 };
    });
    return found.reduce((a, b) => (b.cost < a.cost ? b : a)).tile ?? this.nearest(from, good, everywhere) ?? from;
  }

  // ── Resources ─────────────────────────────────────────────────────────

  give(type, amount, tile = -1, reason = '') {
    if (!amount) return;
    this.resources[type] += amount;
    this.emit('resource', { type, amount, tile, reason });
  }

  /** What this many steps on a farm bring in, so rewards keep their value while you grow. */
  worth(steps) {
    return Math.round(steps * (this.econ.farm.signupsPerHit + this.powers.SIGNUPS));
  }

  // ── Time ──────────────────────────────────────────────────────────────

  /**
   * @param {number} dt seconds
   * @param {{tile:number, touching?:{tile:number,distance:number}[], flying?:boolean, autoWalking?:boolean}} player
   */
  update(dt, player) {
    this.playTime += dt;
    this.here = player.tile;
    this.touching = player.flying ? [] : (player.touching ?? [{ tile: player.tile, distance: 0 }]);
    this.#touchTiles(dt);
    this.#earn(dt);
    this.missions.update(dt);
    this.wildlife.update(dt);
    this.days.update(dt);
    this.wild.update(dt);
    this.talks.update(dt, player.flying);
    if (player.autoWalking) {
      this.autoTimer -= dt;
      if (this.autoTimer <= 0) {
        this.autoTimer = 1;
        this.give('PITY', -this.econ.pity.autoWalkPerSecond, -1, 'walk');
      }
    }
  }

  #touchTiles(dt) {
    const { farm, partner } = this.econ;
    for (const p of this.partners.values()) if (p.delay > 0) p.delay -= dt;
    for (const { tile, distance } of this.touching) {
      const state = this.state[tile];
      if (this.partners.has(tile)) {
        if (distance <= partner.contact) this.#invest(this.partners.get(tile), dt);
        continue;
      }
      if (distance > farm.contact || (state !== STATE.FARMED && state !== STATE.BUILT)) continue;
      // The first step on a farm comes sooner. When you leave, the clock stops until you are back.
      const start = state === STATE.FARMED ? farm.hitInterval - farm.firstHitDelay : 0;
      let t = (this.contact.get(tile) ?? start) + dt;
      for (let guard = 0; t >= farm.hitInterval - 1e-9 && this.state[tile] === state && guard < 20; guard++) {
        t -= Math.max(0.01, farm.hitInterval);
        if (state === STATE.FARMED) this.work(tile);
        else this.give('PITY', this.econ.pity.perTick + (this.typeAt(tile) === 'CROPS' ? this.lessons.value('eastasia') : 0), tile, 'peace');
      }
      if (this.state[tile] === state) this.contact.set(tile, t);
      else this.contact.delete(tile);
    }
  }

  #earn(dt) {
    if (!Object.keys(this.incomeRates()).length) {
      this.incomeTimer = 0;
      return;
    }
    this.incomeTimer += dt;
    if (this.incomeTimer < this.econ.income.interval) return;
    this.incomeTimer = 0;
    for (const [type, amount] of Object.entries(this.payout())) this.give(type, amount, -1, 'income');
    this.emit('income');
  }

  /** Resource -> what comes in at every payout. */
  payout() {
    const { interval, perPartner } = this.econ.income;
    return Object.fromEntries(Object.entries(this.incomeRates()).map(([type, rate]) => [type, Math.floor(rate * interval + 1e-9) + perPartner * this.partners.size]));
  }

  /** Resource -> amount per second from everything built. */
  incomeRates() {
    const rates = {};
    for (const type of this.buildings.values()) {
      const rate = this.perSecond(type);
      if (rate) rates[this.econ.income[type].resource] = (rates[this.econ.income[type].resource] ?? 0) + rate;
    }
    return rates;
  }
  /** What one building of this type earns per second. */
  perSecond(type) {
    return (this.econ.income[type]?.perSecond ?? 0) * this.lessons.income(type);
  }

  // ── Farms ─────────────────────────────────────────────────────────────

  /** One step on a farm tile, by standing on it or tapping it. */
  work(tile) {
    if (this.state[tile] !== STATE.FARMED) return;
    this.contact.set(tile, 0);
    const { farm, hub, pity } = this.econ;
    if (!this.canChange(tile)) {
      this.give('PITY', pity.perTick, tile, 'pity');
      this.emit('blocked', { tile, hub: this.reach[tile] > 0 });
      return;
    }
    const now = this.#stepsLeft(tile) - 1;
    const reward = this.isHub(tile) ? hub : farm;
    if (now > 0) {
      this.hits.set(tile, now);
      this.give('SIGNUPS', reward.signupsPerHit + this.powers.SIGNUPS, tile, 'gather');
      this.emit('worked', { tile, left: now });
      return;
    }
    this.hits.delete(tile);
    this.state[tile] = STATE.READY;
    this.give('SIGNUPS', reward.signupsWhenReady + this.powers.SIGNUPS, tile, 'gather');
    this.emit('ready', { tile });
  }

  /** Farms that need no more convincing. What the steps would have brought in comes at once. @returns how many */
  convince(tiles) {
    const willing = tiles.filter((t) => this.canChange(t) && !this.isHub(t));
    const { signupsPerHit, signupsWhenReady } = this.econ.farm;
    for (const tile of willing) {
      const steps = this.#stepsLeft(tile);
      this.hits.delete(tile);
      this.contact.delete(tile);
      this.state[tile] = STATE.READY;
      this.give('SIGNUPS', (steps - 1) * signupsPerHit + signupsWhenReady + steps * this.powers.SIGNUPS, tile, 'gather');
      this.emit('ready', { tile });
    }
    return willing.length;
  }

  /** @param {'now'|'action'|'talk'} how pay with insight, do something in the real world, or find the right words */
  canLiberate(tiles, how = 'now') {
    if (!tiles.length) return false;
    const { pityCost, allowDebt } = this.econ.liberation;
    return how !== 'now' || allowDebt || !this.tutorial.done || this.resources.PITY >= pityCost * tiles.length;
  }

  liberate(tiles, how = 'now') {
    const ready = tiles.filter((t) => this.state[t] === STATE.READY);
    if (!this.canLiberate(ready, how)) {
      if (ready.length) this.emit('short');
      return 0;
    }
    const { liberation: rules } = this.econ;
    for (const tile of ready) {
      const hub = this.isHub(tile);
      this.state[tile] = STATE.FREED;
      this.freed++;
      const animal = this.farmAnimal(tile);
      const amount = hub ? rules.hubAnimals : rules.animals;
      this.rescued[animal] += amount;
      if (this.tutorial.done) {
        if (how === 'now') this.give('PITY', -rules.pityCost, tile, 'liberate');
        else if (how === 'action') {
          this.give('VOTES', rules.activismVotes, tile, 'action');
          this.give('CREDITS', rules.activismCredits, tile, 'action');
        }
        this.give('VOTES', (hub ? rules.hubVotes : rules.votes) + this.powers.VOTES, tile, 'liberate');
      }
      this.emit('freed', { tile, animal, amount, hub });
      this.missions.progress('LIBERATE');
      if (this.tutorial.done) this.wildlife.onFreed(tile);
    }
    this.guardians.onFreed();
    return ready.length;
  }

  // ── Building ──────────────────────────────────────────────────────────

  /** What can be built here, with prices. */
  buildOptions(tile) {
    const { lessons, econ: { build, tutorial } } = this;
    let list;
    if (this.tutorial.current) {
      list = this.tutorial.current === 'partner'
        ? [{ type: 'PARTNER', resource: 'PITY', cost: tutorial.partnerCost, growth: 0 }]
        : [{ type: 'FOREST', resource: 'SIGNUPS', cost: tutorial.forestCost, growth: 0 }];
    } else if (this.reach[tile] > 0) {
      list = Object.entries(build.inside).map(([type, o]) => ({ type, ...o })).filter((o) => this.clock || !(o.type in WILD));
    } else {
      list = Object.entries(build.outside).map(([resource, o]) => ({ type: 'PARTNER', resource, ...o }));
    }
    const onFreed = this.state[tile] === STATE.FREED ? (1 - build.freedDiscount) * (1 - lessons.value('northamerica')) : 1;
    return list.map((o) => {
      const discount = 1 - onFreed * (o.type === 'FOREST' ? 1 - lessons.value('southamerica') : 1);
      const level = this.tutorial.current ? 0 : (this.bought[`${o.type}:${o.resource}`] ?? 0);
      const price = Math.max(1, Math.floor(o.cost * (1 + o.growth) ** level * (1 - discount) + 1e-9));
      const room = !(o.type in WILD) || this.wild.room > 0;
      return { type: o.type, resource: o.resource, price, level, discount, room, affordable: room && this.resources[o.resource] >= price };
    });
  }

  build(tile, type, resource) {
    if (!this.isSite(tile)) return false;
    const option = this.buildOptions(tile).find((o) => o.type === type && o.resource === resource);
    if (!option?.affordable) return false;
    this.give(resource, -option.price, tile, 'build');
    if (!this.tutorial.current) {
      const key = `${type}:${resource}`;
      this.bought[key] = (this.bought[key] ?? 0) + 1;
    }
    if (PEOPLE.has(type)) this.foundPartner(tile, type === 'ADVISOR' ? 'VOTES' : 'SIGNUPS', type === 'ADVISOR');
    else this.#place(tile, type);
    if (type in WILD) this.wild.plant(tile, type);
    this.emit('built', { tile, type });
    this.missions.progress('BUILD');
    if (this.tutorial.done) this.wildlife.onBuilt(tile, type);
    return true;
  }

  #place(tile, type) {
    this.state[tile] = STATE.BUILT;
    this.buildings.set(tile, type);
  }

  // ── Partners ──────────────────────────────────────────────────────────

  levelCost(level) {
    const { baseCost, growth, freeLevels, maxCost } = this.econ.partner;
    return Math.min(maxCost, Math.floor(baseCost * growth ** Math.max(0, level - freeLevels)));
  }

  foundPartner(tile, resource, advisor) {
    const { startReach, firstDelay } = this.econ.partner;
    this.#place(tile, advisor ? 'ADVISOR' : 'PARTNER');
    this.hits.delete(tile);
    const p = {
      tile, resource, advisor, reach: startReach, left: this.levelCost(startReach), delay: firstDelay, timer: 0, hadMission: advisor, residents: [],
    };
    this.partners.set(tile, p);
    this.#spread(p);
    return p;
  }

  #spread(p) {
    const changed = [];
    for (const t of this.sphere.within(p.tile, p.reach)) {
      if (!this.isLand(t)) continue;
      const opened = !this.reach[t] || (p.advisor && !this.advisorReach[t]);
      this.reach[t] = Math.max(this.reach[t], p.reach);
      if (p.advisor) this.advisorReach[t] = 1;
      if (opened) changed.push(t);
    }
    this.emit('reach', { partner: p, tiles: changed });
  }

  /** Largest coin that fits, as in Unity: 1000, 250, 100, 10 or 1. */
  handover(have, left) {
    for (const step of [1000, 250, 100, 10]) if (have > step && left > step) return step;
    return 1;
  }

  #invest(p, dt) {
    if (p.delay > 0 || (this.tutorial.current && this.tutorial.current !== 'invest')) return;
    const { transferInterval } = this.econ.partner;
    p.timer += dt;
    for (let guard = 0; p.timer >= transferInterval && guard < 50; guard++) {
      p.timer -= Math.max(0.005, transferInterval);
      const have = this.resources[p.resource];
      if (have < 1) {
        p.timer = 0;
        return;
      }
      const amount = Math.min(this.handover(have, p.left), p.left);
      p.left -= amount;
      this.give(p.resource, -amount, p.tile, 'invest');
      this.emit('invest', { partner: p, amount });
      if (p.left <= 0) {
        this.grow(p);
        return;
      }
    }
  }

  /** @param {boolean} quiet skip rewards and missions (used when the tutorial is skipped) */
  grow(p, quiet = false) {
    const learning = !this.tutorial.done || quiet;
    p.reach++;
    p.left = this.levelCost(p.reach);
    p.delay = quiet ? 0 : this.econ.partner.levelDelay;
    p.timer = 0;
    this.powers[p.resource] += this.econ.partner.powerPerLevel;
    p.residents.push(RESIDENTS[Math.floor(this.random() * RESIDENTS.length)]);
    this.#spread(p);
    if (!learning) {
      this.give(p.resource === 'SIGNUPS' ? 'VOTES' : 'CREDITS', this.powers[p.resource], p.tile, 'levelup');
      if (!p.hadMission) this.#giveMission(p);
    }
    this.emit('levelup', { partner: p, quiet });
  }

  #giveMission(p) {
    const m = this.econ.missions;
    p.hadMission = true;
    const build = this.random() < m.buildChance;
    this.missions.add(build ? 'BUILD' : 'LIBERATE', build ? m.build : m.liberate, m.votes, p.tile);
  }

  /** A partner that finished its mission becomes an Advisor. It keeps using the same resource. */
  promote(tile) {
    const p = this.partners.get(tile);
    if (!p || p.advisor) return;
    p.advisor = true;
    this.buildings.set(tile, 'ADVISOR');
    this.#spread(p);
    this.emit('promoted', { partner: p });
  }

  // ── Shop ──────────────────────────────────────────────────────────────

  get today() {
    return dayOf(this.clock ? this.clock.now() : Date.now(), this.econ.daily.startHour);
  }

  canTrade(id, today = this.today) {
    const t = this.econ.trades[id];
    if (t.daily && this.sampleDay === today) return false;
    return Object.entries(t.give).every(([type, n]) => this.resources[type] >= n);
  }

  trade(id, today = this.today) {
    if (!this.canTrade(id, today)) return false;
    const t = this.econ.trades[id];
    if (t.daily) this.sampleDay = today;
    for (const [type, n] of Object.entries(t.give)) this.give(type, -n, -1, 'trade');
    for (const [type, n] of Object.entries(t.get)) this.give(type, n, -1, 'trade');
    this.emit('traded', { id });
    return true;
  }

  // ── Saving ────────────────────────────────────────────────────────────

  toSave() {
    const tiles = [];
    for (let i = 0; i < this.state.length; i++) {
      const s = this.state[i];
      if (s === STATE.READY || s === STATE.FREED) tiles.push([i, s]);
      else if (s === STATE.FARMED && this.hits.has(i)) tiles.push([i, s, this.hits.get(i)]);
    }
    return {
      seed: this.world.seed,
      divisions: this.sphere.divisions,
      thresholds: this.world.thresholds,
      start: this.start,
      here: this.here,
      playTime: Math.round(this.playTime),
      resources: { ...this.resources },
      powers: { ...this.powers },
      bought: { ...this.bought },
      rescued: { ...this.rescued },
      freed: this.freed,
      sampleDay: this.sampleDay,
      tiles,
      buildings: [...this.buildings],
      partners: [...this.partners.values()].map(({ timer, delay, ...p }) => p),
      missions: this.missions.toSave(),
      wildlife: this.wildlife.toSave(),
      guardians: this.guardians.toSave(),
      looks: this.guardians.looks,
      tutorial: this.tutorial.toSave(),
      ahead: this.clock?.ahead ?? 0,
      wild: this.wild.toSave(),
      days: this.days.toSave(),
      talks: this.talks.toSave(),
      lessons: this.lessons.toSave(),
      walker: this.walker?.toSave(), // set by the page, so you return to the exact spot
    };
  }

  load(data) {
    Object.assign(this.resources, data.resources);
    if (!this.econ.liberation.allowDebt) this.resources.PITY = Math.max(0, this.resources.PITY); // an older planet starts without its debt
    Object.assign(this.powers, data.powers);
    Object.assign(this.rescued, data.rescued);
    this.bought = { ...data.bought };
    this.playTime = data.playTime ?? 0;
    this.sampleDay = data.sampleDay ?? '';
    this.here = data.here ?? this.here;
    const valid = (t) => Number.isInteger(t) && t >= 0 && t < this.state.length && this.isLand(t);
    for (const [t, s, left] of data.tiles ?? []) {
      if (!valid(t)) continue;
      this.state[t] = s;
      if (left) this.hits.set(t, left);
    }
    for (const [t, type] of data.buildings ?? []) if (valid(t) && type in BUILDINGS) this.#place(t, type);
    for (const saved of data.partners ?? []) {
      if (!valid(saved.tile) || !(saved.reach > 0) || !(saved.resource in this.powers)) continue;
      const p = { ...saved, delay: 0, timer: 0, residents: saved.residents ?? [] };
      this.partners.set(p.tile, p);
      this.#place(p.tile, p.advisor ? 'ADVISOR' : 'PARTNER');
      this.#spread(p);
    }
    this.freed = 0;
    for (let i = 0; i < this.state.length; i++) {
      const wasFarm = this.world.kind[i] === KIND.FARM || this.world.kind[i] === KIND.HUB;
      if (wasFarm && this.state[i] >= STATE.FREED) this.freed++;
    }
    this.missions.load(data.missions);
    this.wildlife.load(data.wildlife);
    this.guardians.load(data.guardians, data.looks);
    if (data.tutorial) this.tutorial.load(data.tutorial);
    if (this.clock) this.clock.ahead = Number(data.ahead) || 0;
    this.days.load(data.days);
    this.wild.load(data.wild);
    this.lessons.load(data.lessons);
    this.talks.load(data.talks);
    return this;
  }
}

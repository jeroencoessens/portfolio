/**
 * The rules of the game, without graphics.
 *
 * The page calls update() with the player's position and listens to events.
 * Numbers are read from `econ` at the moment they are needed.
 */
import { KIND } from './worldgen.js';
import { STATE } from './states.js';
import { Missions } from './missions.js';
import { Wildlife } from './wildlife.js';
import { Rolls } from './rolls.js';
import { Guardians } from './guardians.js';
import { Lessons } from './lessons.js';
import { Laws } from './laws.js';
import { Regions } from './regions.js';
import { Stars } from './stars.js';
import { Levels } from './levels.js';
import { Guide } from './guide.js';
import { Atlas } from './atlas.js';
import { Tutorial } from './tutorial.js';
import { Wild } from './wild.js';
import { Days } from './days.js';
import { Talks } from './talks.js';
import { Requests } from './requests.js';
import { Workshop } from './workshop.js';
import { dayOf } from './clock.js';
import { hash01 } from './rng.js';
import { BUILD_ORDER, PEOPLE, RESCUED, RESIDENTS, SOLID, START, STYLES, WILD } from '../config/content.js';

const START_STEPS = 4; // how far from the chosen place the first Partner can be

export class Game {
  /**
   * @param {object} o
   * @param {import('./hexasphere.js').Hexasphere} o.sphere
   * @param {ReturnType<import('./worldgen.js').generateWorld>} o.world
   * @param {typeof import('../config/economy.js').UNITY_ECONOMY} o.econ
   * @param {() => number} [o.random]
   * @param {import('./clock.js').Clock} [o.clock] without it, nothing happens in real time
   * @param {{lat:number, lon:number}} [o.start] where the player wants to begin
   * @param {number} [o.home] the tile of the first Partner, in a game from before
   */
  constructor({ sphere, world, econ, random = Math.random, clock = null, start, home }) {
    Object.assign(this, { sphere, world, econ, random, clock });
    this.start = Number.isFinite(start?.lat) && Number.isFinite(start?.lon) ? { lat: start.lat, lon: start.lon } : null;
    this.listeners = new Map();
    const n = sphere.count;

    /** STATE per tile. */
    this.state = new Uint8Array(n);
    /** Highest Partner level that covers a tile, 0 is outside your reach. */
    this.reach = new Uint8Array(n);
    /** 1 where an Advisor reaches. */
    this.advisorReach = new Uint8Array(n);
    /** Steps left on farms you worked on. */
    this.hits = new Map();
    /** What the player built: tile -> type. */
    this.buildings = new Map();
    /** tile -> style, where it is not the first one of STYLES. */
    this.styles = new Map();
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
    this.traded = {}; // trade -> the last day, for those you can make once a day
    this.supporter = false;

    this.here = 0; // where the player stands
    this.light = null; // there, for photos: see DAY in look.js, null is any
    this.touching = []; // [{ tile, distance }], nearest first. Distance 1 is the edge of the tile
    this.contact = new Map(); // tile -> seconds since its last step
    this.autoTimer = 0; // seconds until auto-walk costs insight again

    this.levels = new Levels(this);
    this.lessons = new Lessons(this);
    this.missions = new Missions(this);
    this.wildlife = new Wildlife(this);
    this.rolls = new Rolls(this);
    this.guardians = new Guardians(this);
    this.regions = new Regions(this);
    this.laws = new Laws(this);
    this.stars = new Stars(this);
    const first = Number.isInteger(home) && this.isLand(home) ? home : this.#startTile();
    this.atlas = new Atlas(this, first);
    this.tutorial = new Tutorial(this, first);
    this.wild = new Wild(this);
    this.days = new Days(this);
    this.talks = new Talks(this);
    this.requests = new Requests(this);
    this.workshop = new Workshop(this);
    this.guide = new Guide(this);
    this.levels.onOpen('missions', () => {
      const [first] = [...this.partners.values()].filter((p) => !p.hadMission).sort((a, b) => b.reach - a.reach);
      if (first) this.#giveMission(first);
    });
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
  /** Free ground: wild or freed. */
  isOpen(t) {
    return this.isLand(t) && (this.state[t] === STATE.NONE || this.state[t] === STATE.FREED) && !this.atlas?.at(t);
  }
  /** Can something be built here? */
  isSite(t) {
    return this.isOpen(t) && !this.guardians.at(t) &&
      (!this.reach[t] || this.state[t] === STATE.FREED || !this.econ.build.onlyFreed);
  }
  /** The animals kept here, fixed per tile. */
  farmAnimal(t) {
    return this.talks.animals.get(t) ?? RESCUED[Math.floor(hash01(t, 5) * RESCUED.length)];
  }
  typeAt(t) {
    return this.state[t] === STATE.BUILT ? (this.buildings.get(t) ?? 'CROPS') : null;
  }
  /** The same in the style you chose. */
  styleAt(t) {
    return this.styles.get(t) ?? this.typeAt(t);
  }
  /** Another one of yours every time, so a planet gets variety by itself. */
  nextStyle(type) {
    const styles = (STYLES[type] ?? [type]).filter((style) => !this.workshop.offer(style));
    return styles[this.count(type) % styles.length];
  }
  /** How many of these you have. */
  count(type) {
    return [...this.buildings.values()].filter((other) => other === type).length;
  }
  /** How far you stay away from the middle of this tile, or undefined. */
  solidAt(t) {
    return SOLID[this.hubStands(t) ? 'hub' : this.atlas.at(t) ? 'city' : this.typeAt(t)];
  }
  /** Can the residents here be won over right now? */
  canChange(t) {
    return this.state[t] === STATE.FARMED && this.reach[t] > 0 &&
      (this.world.kind[t] !== KIND.HUB || this.advisorReach[t] === 1 || this.laws.has('hubs', t));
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
  /** Tiles within touching distance that pass `test`, nearest first. */
  touched(test) {
    return this.touching.filter((c) => c.distance <= this.econ.farm.contact && test(c.tile)).map((c) => c.tile);
  }
  /** Farms you are winning over right now. */
  workingOn() {
    return this.touched((t) => this.canChange(t));
  }
  /** How many tiles away they hear what you do here: further under a stronger Partner. */
  hearing(tile) {
    const { waveEvery, waveMost } = this.econ.farm;
    return waveEvery > 0 && this.tutorial.done ? Math.min(waveMost, Math.floor(this.reach[tile] / waveEvery)) : 0;
  }
  /** Those tiles. */
  wave(tile) {
    const steps = this.hearing(tile);
    return steps > 0 ? this.sphere.within(tile, steps) : [];
  }
  /** Farms that take a step when you do: those you touch, and the ones around the closest. */
  listening() {
    const near = this.workingOn();
    return near.length ? [...new Set([...near, ...this.wave(near[0]).filter((t) => this.canChange(t))])] : near;
  }
  /** Tiles you can free from here. */
  readyNear() {
    const ready = (t) => this.state[t] === STATE.READY;
    const near = this.touched(ready);
    return near.length ? [...new Set([...near, ...this.wave(near[0]).filter(ready)])] : near;
  }
  /** Those your insight pays for, but at least one. */
  payable() {
    const ready = this.readyNear();
    const { pityCost, allowDebt } = this.econ.liberation;
    if (allowDebt || !this.tutorial.done || !(pityCost > 0)) return ready;
    return ready.slice(0, Math.max(1, Math.floor(this.resources.PITY / pityCost)));
  }
  /** The Partner you are handing support to, or undefined. */
  partnerNear() {
    const near = this.touching.find((c) => c.distance <= this.econ.partner.contact && this.partners.has(c.tile));
    return near && this.partners.get(near.tile);
  }
  /** Closest tile that passes `test`, or undefined. */
  nearest(from, test, steps = 12) {
    return test(from) ? from : this.sphere.within(from, steps).find(test);
  }
  get totalFarms() {
    return this.world.counts.farms;
  }
  get progress() {
    return this.totalFarms ? this.freed / this.totalFarms : 1;
  }
  get animalsFreed() {
    return Object.values(this.rescued).reduce((a, b) => a + b, 0);
  }

  /** Where the first Partner goes: near the chosen place and in the same region, where most farms are close by. */
  #startTile() {
    const { guardians, sphere, wildlife } = this;
    const everywhere = 3 * sphere.divisions;
    const { lat, lon } = this.start ?? START;
    const from = this.nearest(sphere.tileAtLatLon(lat, lon), (t) => this.isLand(t), everywhere);
    const region = wildlife.regionOf(from);
    const fits = (t) => this.isOpen(t) && !guardians.at(t) && this.farmsAround(t, 1) > 0;
    const near = [from, ...sphere.within(from, START_STEPS)].filter((t) => fits(t) && wildlife.regionOf(t) === region);
    if (!near.length) return this.nearest(from, fits, everywhere) ?? from;
    const score = (t) => 3 * this.farmsAround(t, 1) + 2 * this.farmsAround(t, 2) + this.farmsAround(t, 3) -
      2 * sphere.steps(from, t);
    return near.map((t) => [t, score(t)]).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  }
  /** How many farms there were at the start, up to this many steps away. */
  farmsAround(tile, steps) {
    return this.sphere.within(tile, steps).filter((t) => this.world.kind[t] === KIND.FARM).length;
  }

  // ── Resources ─────────────────────────────────────────────────────────

  give(type, amount, tile = -1, reason = '') {
    if (!amount) return;
    this.resources[type] += amount;
    this.emit('resource', { type, amount, tile, reason });
  }

  /** How much more than at the start missions and the shop give. */
  get bonus() {
    return 1 + this.econ.rewards.perPower * (this.powers.SIGNUPS + this.powers.VOTES);
  }

  /** What this many steps on a farm bring in at your current power. */
  worth(steps) {
    return Math.round(steps * (this.econ.farm.signupsPerHit + this.powers.SIGNUPS));
  }

  // ── Time ──────────────────────────────────────────────────────────────

  /**
   * @param {number} dt seconds
   * @param {{tile:number, touching?:{tile:number,distance:number}[], flying?:boolean, moving?:boolean,
   *   auto?:boolean, light?:string|null}} player auto = auto-walk steers
   */
  update(dt, player) {
    this.playTime += dt;
    this.here = player.tile;
    this.touching = player.flying ? [] : (player.touching ?? [{ tile: player.tile, distance: 0 }]);
    const { light = this.light } = player;
    if (light !== this.light) {
      this.light = light;
      this.emit('light');
    }
    this.#touchTiles(dt, player.auto);
    this.#earn(dt);
    this.missions.update(dt);
    this.wildlife.update(dt);
    this.days.update(dt);
    this.wild.update(dt);
    this.talks.update(dt, player.flying);
    this.guide.update(dt);
    if (player.auto && player.moving) {
      this.autoTimer -= dt;
      if (this.autoTimer <= 0) {
        this.autoTimer = 1;
        this.give('PITY', -this.econ.pity.autoWalkPerSecond, -1, 'walk');
      }
    }
  }

  #touchTiles(dt, auto) {
    const { farm, partner, pity } = this.econ;
    const [closest] = this.workingOn();
    for (const p of this.partners.values()) if (p.delay > 0) p.delay -= dt;
    for (const { tile, distance } of this.touching) {
      if (this.partners.has(tile)) {
        if (distance <= partner.contact) this.#invest(this.partners.get(tile), dt);
      } else if (distance <= farm.contact) {
        // The first step on a farm comes sooner.
        if (this.canChange(tile)) {
          this.#step(tile, dt, farm.hitInterval, farm.hitInterval - farm.firstHitDelay, tile === closest);
        } else if (this.teaches(tile) && (pity.whileAutoWalking || !auto)) this.#step(tile, dt, this.learnEvery);
      }
    }
  }

  /**
   * Time on a tile, with a step every `interval` seconds.
   * @param {number} start the time it begins with @param {boolean} wide the farms around hear it too
   */
  #step(tile, dt, interval, start = 0, wide = false) {
    const state = this.state[tile];
    let time = (this.contact.get(tile) ?? start) + dt;
    for (let guard = 0; time >= interval - 1e-9 && this.state[tile] === state && guard < 20; guard++) {
      time -= Math.max(0.01, interval);
      if (this.canChange(tile)) this.work(tile, wide);
      else this.#learn(tile);
    }
    if (this.state[tile] === state) this.contact.set(tile, time);
    else this.contact.delete(tile);
  }

  /** Is there something to learn here? At what was built, and at farms that do not listen yet. */
  teaches(tile) {
    const state = this.state[tile];
    return !this.partners.has(tile) && (state === STATE.BUILT || (state === STATE.FARMED && !this.canChange(tile)));
  }
  /** Seconds until the next insight here. Shorter while you have few signups, so a new Partner is close. */
  get learnEvery() {
    const { interval, lowSignups, lowInterval } = this.econ.pity;
    return this.resources.SIGNUPS < lowSignups ? Math.min(interval, lowInterval) : interval;
  }
  /** How much insight a step here brings. */
  insightAt(tile) {
    return this.econ.pity.perTick + (this.typeAt(tile) === 'CROPS' ? this.lessons.value('eastasia') : 0);
  }
  #learn(tile) {
    this.give('PITY', this.insightAt(tile), tile, 'learn');
    if (this.state[tile] === STATE.FARMED) this.#refuse(tile);
  }
  /** This farm does not listen yet. */
  #refuse(tile) {
    this.emit('blocked', { tile, hub: this.reach[tile] > 0 });
  }

  #earn(dt) {
    this.incomeTimer += dt;
    if (this.incomeTimer < this.econ.income.interval) return;
    this.incomeTimer = 0;
    const payout = Object.entries(this.payout());
    for (const [type, amount] of payout) this.give(type, amount, -1, 'income');
    if (payout.length) this.emit('income');
  }

  /** Resource -> amount per payout. */
  payout() {
    const { interval, perPartner, perPartnerInsight } = this.econ.income;
    const extra = (type) => (type === 'PITY' ? perPartnerInsight : perPartner) * this.partners.size;
    const rates = Object.entries(this.incomeRates());
    return Object.fromEntries(rates.map(([type, rate]) => [type, Math.floor(rate * interval + 1e-9) + extra(type)]));
  }

  /** How many of these your Partners look after. The others are only nice to look at. */
  care(type) {
    return this.partners.size * (this.econ.income[type]?.care ?? 0) || Infinity;
  }
  /** Kind of building -> what all of them earn per second. */
  earnings() {
    const kinds = {};
    for (const [tile, type] of this.buildings) {
      if (this.econ.income[type]) (kinds[type] ??= []).push(this.earns(type, tile).perSecond);
    }
    return Object.fromEntries(Object.entries(kinds).map(([type, all]) => {
      const best = all.sort((a, b) => b - a).slice(0, this.care(type));
      return [type, best.reduce((sum, perSecond) => sum + perSecond, 0)];
    }));
  }
  /** Resource -> amount per second. */
  incomeRates() {
    const rates = {};
    for (const [type, perSecond] of Object.entries(this.earnings())) {
      const { resource } = this.econ.income[type];
      rates[resource] = (rates[resource] ?? 0) + perSecond;
    }
    return rates;
  }
  /** What a building of this type earns on this tile. @returns {{resource:string, perSecond:number}} */
  earns(type, tile, level = this.workshop.level(type)) {
    const { lessons, laws, workshop } = this;
    const { resource, perSecond } = this.econ.income[type] ?? { perSecond: 0 };
    const factor = lessons.income(type) * laws.income(type, tile) * workshop.factor(level);
    return { resource, perSecond: perSecond * factor };
  }

  // ── Farms ─────────────────────────────────────────────────────────────

  /** One step on a farm. @param {boolean} wide the farms around take it too */
  work(tile, wide = false) {
    if (this.state[tile] !== STATE.FARMED) return;
    if (!this.canChange(tile)) {
      this.#refuse(tile);
      return;
    }
    this.contact.set(tile, 0);
    const touching = new Set(this.touching.map((c) => c.tile)); // those take their own steps
    const others = wide ? this.wave(tile).filter((t) => this.canChange(t) && !touching.has(t)) : [];
    if (others.length) this.emit('heard', { tile, steps: this.hearing(tile) });
    this.#advance([tile, ...others], tile, (t) => 1 + this.laws.headStart(t));
  }

  /** Farms that agree at once. The signups of the skipped steps are paid too. @returns {number} how many */
  convince(tiles) {
    const willing = tiles.filter((t) => this.canChange(t) && !this.isHub(t));
    this.#advance(willing, tiles[0], () => Infinity);
    return willing.length;
  }

  /** Steps on several farms at once. @param {number} from where it starts @param {(tile:number) => number} steps */
  #advance(tiles, from, steps) {
    const { farm, hub } = this.econ;
    let signups = 0;
    for (const tile of tiles) {
      const { signupsPerHit, signupsWhenReady } = this.isHub(tile) ? hub : farm;
      const before = this.#stepsLeft(tile), taken = Math.min(before, steps(tile)), left = before - taken;
      const gathered = taken * (signupsPerHit + this.powers.SIGNUPS) + (left ? 0 : signupsWhenReady - signupsPerHit);
      signups += Math.round(gathered * this.laws.support(tile));
      if (left) this.hits.set(tile, left);
      else {
        this.hits.delete(tile);
        this.contact.delete(tile);
        this.state[tile] = STATE.READY;
      }
      this.emit(left ? 'worked' : 'ready', { tile, from, left });
    }
    this.give('SIGNUPS', signups, from, 'gather');
  }

  /** @param {'now'|'action'|'gift'} how it is paid: with insight, or with something you did in real life */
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
    for (const tile of ready) this.#free(tile, how, ready[0]);
    this.guardians.onFreed();
    return ready.length;
  }

  /** @param {number} from where it starts */
  #free(tile, how, from) {
    const { liberation: rules } = this.econ;
    const hub = this.isHub(tile), animal = this.farmAnimal(tile), amount = hub ? rules.hubAnimals : rules.animals;
    this.state[tile] = STATE.FREED;
    this.freed++;
    this.rescued[animal] += amount;
    if (this.tutorial.done) {
      if (how === 'now') this.give('PITY', -rules.pityCost, tile, 'liberate');
      if (how === 'action') {
        this.give('VOTES', rules.activismVotes, tile, 'action');
        this.give('CREDITS', rules.activismCredits, tile, 'action');
      }
      this.give('VOTES', (hub ? rules.hubVotes : rules.votes) + this.powers.VOTES, tile, 'liberate');
    }
    this.emit('freed', { tile, from, animal, amount, hub });
    this.missions.progress('LIBERATE');
    if (this.tutorial.done) this.wildlife.onFreed(tile);
  }

  // ── Building ──────────────────────────────────────────────────────────

  /** How much less everything costs on land you freed, 0 to 1. */
  get freedDiscount() {
    return 1 - (1 - this.econ.build.freedDiscount) * (1 - this.lessons.value('northamerica'));
  }

  /** What can be built here, with prices. */
  buildOptions(tile) {
    const { lessons } = this;
    const learning = Boolean(this.tutorial.current); // then the price is fixed
    const freed = this.state[tile] === STATE.FREED && !learning ? this.freedDiscount : 0;
    return this.#choices(tile).map((o) => {
      const discount = 1 - (1 - freed) * (o.type === 'FOREST' ? 1 - lessons.value('southamerica') : 1);
      const level = learning ? 0 : (this.bought[`${o.type}:${o.resource}`] ?? 0);
      const price = Math.max(1, Math.floor(o.cost * (1 + o.growth) ** level * (1 - discount) + 1e-9));
      const room = !(o.type in WILD) || this.wild.room > 0;
      return {
        type: o.type, resource: o.resource, price, level, discount, room,
        affordable: room && this.resources[o.resource] >= price,
      };
    });
  }

  /** The same with the numbers from the economy file. */
  #choices(tile) {
    const { econ: { build, tutorial }, levels } = this;
    if (this.tutorial.current === 'partner') {
      return [{ type: 'PARTNER', resource: 'PITY', cost: tutorial.partnerCost, growth: 0 }];
    }
    if (this.tutorial.current) return [{ type: 'FOREST', resource: 'SIGNUPS', cost: tutorial.forestCost, growth: 0 }];
    if (!this.reach[tile]) {
      return Object.entries(build.outside).filter(([resource]) => levels.has(resource))
        .map(([resource, o]) => ({ type: 'PARTNER', resource, ...o }));
    }
    const possible = ({ type }) => levels.has(type) && (this.clock || !(type in WILD));
    return Object.entries(build.inside).map(([type, o]) => ({ type, ...o })).filter(possible);
  }

  /** What a first Partner on this tile would open: farms to free, and tiles to build on. */
  prospects(tile) {
    const { build, partner } = this.econ, around = this.sphere.within(tile, partner.startReach);
    const free = (t) => this.isSite(t) && (this.state[t] === STATE.FREED || !build.onlyFreed);
    return {
      farms: around.filter((t) => this.state[t] === STATE.FARMED && !this.isHub(t)).length,
      sites: around.filter(free).length,
    };
  }

  /** @param {string} [style] one of STYLES */
  build(tile, type, resource, style = type) {
    if (!this.isSite(tile) || !this.workshop.open(style, tile)) return false;
    const option = this.buildOptions(tile).find((o) => o.type === type && o.resource === resource);
    if (!option?.affordable) return false;
    this.give(resource, -option.price, tile, 'build');
    if (!this.tutorial.current) {
      const key = `${type}:${resource}`;
      this.bought[key] = (this.bought[key] ?? 0) + 1;
    }
    if (PEOPLE.has(type)) this.foundPartner(tile, type === 'ADVISOR' ? 'VOTES' : 'SIGNUPS', type === 'ADVISOR');
    else this.#place(tile, type, style);
    if (type in WILD) this.wild.plant(tile, type);
    this.emit('built', { tile, type });
    this.missions.progress('BUILD');
    if (this.tutorial.done) this.wildlife.onBuilt(tile, type, this.requests.onBuilt(tile));
    return true;
  }

  #place(tile, type, style = type) {
    this.state[tile] = STATE.BUILT;
    this.buildings.set(tile, type);
    if (style !== type && STYLES[type]?.includes(style)) this.styles.set(tile, style);
  }

  // ── Partners ──────────────────────────────────────────────────────────

  /** @param {number} [tile] a law there can make it cheaper */
  levelCost(level, tile) {
    const { baseCost, growth, freeLevels, maxCost } = this.econ.partner;
    const cost = Math.min(maxCost, Math.floor(baseCost * growth ** Math.max(0, level - freeLevels)));
    return tile === undefined ? cost : Math.ceil(cost * (1 - this.laws.value('change', tile)));
  }

  foundPartner(tile, resource, advisor) {
    const { startReach, firstDelay } = this.econ.partner;
    this.#place(tile, advisor ? 'ADVISOR' : 'PARTNER');
    this.hits.delete(tile);
    const left = this.levelCost(startReach, tile);
    const p = {
      tile, resource, advisor, reach: startReach, left, delay: firstDelay, timer: 0, hadMission: advisor, residents: [],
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
      if (!opened) continue;
      this.contact.delete(t);
      changed.push(t);
    }
    this.emit('reach', { partner: p, tiles: changed });
  }

  /** How much changes hands at once. */
  handover(have, left) {
    for (const step of [10000, 1000, 250, 100, 10]) if (have > step && left > step) return step;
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

  /** @param {boolean} quiet without rewards and missions */
  grow(p, quiet = false) {
    const learning = !this.tutorial.done || quiet;
    p.reach++;
    p.left = this.levelCost(p.reach, p.tile);
    p.delay = quiet ? 0 : this.econ.partner.levelDelay;
    p.timer = 0;
    this.powers[p.resource] += this.econ.partner.powerPerLevel;
    p.residents.push(RESIDENTS[Math.floor(this.random() * RESIDENTS.length)]);
    this.#spread(p);
    if (!learning) {
      if (p.resource === 'SIGNUPS') this.give('VOTES', this.powers.SIGNUPS, p.tile, 'levelup');
      else this.give('CREDITS', this.econ.partner.creditsGrow ? this.powers.VOTES : 1, p.tile, 'levelup');
      if (!p.hadMission && this.levels.has('missions')) this.#giveMission(p);
    }
    this.emit('levelup', { partner: p, quiet });
  }

  #giveMission(p) {
    const m = this.econ.missions;
    p.hadMission = true;
    const build = this.random() < m.buildChance;
    this.missions.add(build ? 'BUILD' : 'LIBERATE', build ? m.build : m.liberate, m.votes, p.tile);
  }

  /** The Partner becomes an Advisor and keeps using the same resource. */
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

  /** What a trade costs and brings right now. Everything but credits grows with your power. */
  offer(id) {
    const { give, get, daily } = this.econ.trades[id];
    const now = (list) => Object.fromEntries(Object.entries(list).map(([type, n]) =>
      [type, type === 'CREDITS' ? n : Math.round(n * this.bonus)]));
    return { give: now(give), get: now(get), daily };
  }

  /** Only once a day, and you had it. */
  isTaken(id, today = this.today) {
    return this.econ.trades[id].daily && this.traded[id] === today;
  }
  canTrade(id, today = this.today) {
    if (!this.econ.trades[id].on || !this.levels.has('shop') || this.isTaken(id, today)) return false;
    return Object.entries(this.offer(id).give).every(([type, n]) => this.resources[type] >= n);
  }

  trade(id, today = this.today) {
    if (!this.canTrade(id, today)) return false;
    const { give, get, daily } = this.offer(id);
    if (daily) this.traded[id] = today;
    for (const [type, n] of Object.entries(give)) this.give(type, -n, -1, 'trade');
    for (const [type, n] of Object.entries(get)) this.give(type, n, -1, 'trade');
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
      traded: { ...this.traded },
      supporter: this.supporter,
      tiles,
      buildings: [...this.buildings],
      styles: [...this.styles],
      partners: [...this.partners.values()].map(({ timer, delay, ...p }) => p),
      missions: this.missions.toSave(),
      wildlife: this.wildlife.toSave(),
      rolls: this.rolls.toSave(),
      guardians: this.guardians.toSave(),
      looks: this.guardians.looks,
      tutorial: this.tutorial.toSave(),
      ahead: this.clock?.ahead ?? 0,
      wild: this.wild.toSave(),
      days: this.days.toSave(),
      talks: this.talks.toSave(),
      lessons: this.lessons.toSave(),
      laws: this.laws.toSave(),
      requests: this.requests.toSave(),
      stars: this.stars.toSave(),
      workshop: this.workshop.toSave(),
      levels: this.levels.toSave(),
      guide: this.guide.toSave(),
      walker: this.walker?.toSave(), // set by the page
    };
  }

  load(data) {
    Object.assign(this.resources, data.resources);
    if (!this.econ.liberation.allowDebt) this.resources.PITY = Math.max(0, this.resources.PITY);
    Object.assign(this.powers, data.powers);
    Object.assign(this.rescued, data.rescued);
    this.bought = { ...data.bought };
    this.laws.load(data.laws);
    this.playTime = data.playTime ?? 0;
    this.traded = { SAMPLE: data.sampleDay, ...data.traded }; // `sampleDay` is from before there were more
    this.supporter = Boolean(data.supporter);
    this.here = data.here ?? this.here;
    const valid = (t) => Number.isInteger(t) && t >= 0 && t < this.state.length && this.isLand(t);
    for (const [t, s, left] of data.tiles ?? []) {
      if (!valid(t)) continue;
      this.state[t] = s;
      if (left) this.hits.set(t, left);
    }
    const styles = new Map(data.styles);
    for (const [t, type] of data.buildings ?? []) {
      if (valid(t) && BUILD_ORDER.includes(type)) this.#place(t, type, styles.get(t));
    }
    for (const saved of data.partners ?? []) {
      if (!valid(saved.tile) || !(saved.reach > 0) || !(saved.resource in this.powers)) continue;
      const p = { ...saved, delay: 0, timer: 0, residents: saved.residents ?? [] };
      this.partners.set(p.tile, p);
      this.#place(p.tile, p.advisor ? 'ADVISOR' : 'PARTNER');
      this.#spread(p);
    }
    this.regions.count();
    this.freed = Object.values(this.regions.freed).reduce((a, b) => a + b, 0);
    this.missions.load(data.missions);
    this.wildlife.load(data.wildlife);
    this.rolls.load(data.rolls);
    this.guardians.load(data.guardians, data.looks);
    if (data.tutorial) this.tutorial.load(data.tutorial);
    this.guide.load(data.guide, this.levels.load(data.levels));
    if (this.clock) this.clock.ahead = Number(data.ahead) || 0;
    this.days.load(data.days);
    this.wild.load(data.wild);
    this.lessons.load(data.lessons);
    this.talks.load(data.talks);
    this.requests.load(data.requests);
    this.stars.load(data.stars);
    this.workshop.load(data.workshop);
    return this;
  }
}

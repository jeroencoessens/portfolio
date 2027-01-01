/**
 * The rules of the game, without graphics. Every topic has a file of its own, this one brings them together.
 *
 * The page calls update() with the player's position and listens to events.
 * Numbers are read from `econ` at the moment they are needed.
 */
import { KIND } from './planet/worldgen.js';
import { STATE } from './planet/states.js';
import { dayOf } from './clock.js';
import { findHome } from './planet/home.js';
import { Activism } from './player/activism.js';
import { Atlas } from './planet/atlas.js';
import { Buildings } from './economy/buildings.js';
import { Days } from './player/days.js';
import { Farms } from './economy/farms.js';
import { Guardians } from './people/guardians.js';
import { Guide } from './player/guide.js';
import { Income } from './economy/income.js';
import { Laws } from './economy/laws.js';
import { Lessons } from './people/lessons.js';
import { Levels } from './player/levels.js';
import { Missions } from './people/missions.js';
import { Partners } from './economy/partners.js';
import { Regions } from './planet/regions.js';
import { Requests } from './people/requests.js';
import { Rolls } from './nature/rolls.js';
import { Shop } from './economy/shop.js';
import { Stars } from './player/stars.js';
import { Talks } from './people/talks.js';
import { Touch } from './economy/touch.js';
import { Tutorial } from './player/tutorial.js';
import { Wild } from './nature/wild.js';
import { Wildlife } from './nature/wildlife.js';
import { Workshop } from './economy/workshop.js';
import { SOLID } from '../config/buildings.js';
import { RESCUED } from '../config/regions.js';

/** What is saved under its own name. */
const PARTS = [
  'activism', 'days', 'guardians', 'guide', 'laws', 'lessons', 'levels', 'missions', 'partners', 'requests', 'rolls',
  'stars', 'talks', 'tutorial', 'wild', 'wildlife', 'workshop',
];

export class Game {
  /**
   * @param {object} o
   * @param {import('./planet/hexasphere.js').Hexasphere} o.sphere
   * @param {ReturnType<import('./planet/worldgen.js').generateWorld>} o.world
   * @param {typeof import('../config/economy.js').UNITY_ECONOMY} o.econ
   * @param {() => number} [o.random]
   * @param {import('./clock.js').Clock} [o.clock] without it, nothing happens in real time
   * @param {{lat:number, lon:number}} [o.start] where the player wants to begin
   * @param {number} [o.home] the tile of the first Partner, in a saved game
   */
  constructor({ sphere, world, econ, random = Math.random, clock = null, start, home }) {
    Object.assign(this, { sphere, world, econ, random, clock });
    this.start = Number.isFinite(start?.lat) && Number.isFinite(start?.lon) ? { lat: start.lat, lon: start.lon } : null;
    this.listeners = new Map();

    /** STATE per tile. */
    this.state = Uint8Array.from(world.kind, (kind) =>
      (kind === KIND.FARM || kind === KIND.HUB ? STATE.FARMED : kind === KIND.CROPS ? STATE.BUILT : STATE.NONE));
    /** Highest Partner level that covers a tile, 0 is outside your reach. */
    this.reach = new Uint8Array(sphere.count);
    /** 1 where an Advisor reaches. */
    this.advisorReach = new Uint8Array(sphere.count);

    this.resources = { SIGNUPS: 0, VOTES: 0, CREDITS: 0, PITY: econ.tutorial.startPity };
    this.rescued = Object.fromEntries(RESCUED.map((a) => [a, 0]));
    this.vehicles = new Set();
    this.freed = 0;
    this.playTime = 0;
    this.supporter = false;

    this.here = 0; // where the player stands
    this.light = null; // there, for photos: see DAY in look.js, null is any
    this.autoTimer = 0; // seconds until auto-walk costs insight again

    this.touch = new Touch(this);
    this.farms = new Farms(this);
    this.partners = new Partners(this);
    this.buildings = new Buildings(this);
    this.income = new Income(this);
    this.shop = new Shop(this);
    this.levels = new Levels(this);
    this.lessons = new Lessons(this);
    this.missions = new Missions(this);
    this.wildlife = new Wildlife(this);
    this.rolls = new Rolls(this);
    this.guardians = new Guardians(this);
    this.regions = new Regions(this);
    this.laws = new Laws(this);
    this.stars = new Stars(this);
    const first = Number.isInteger(home) && this.isLand(home) ? home : findHome(this);
    this.atlas = new Atlas(this, first);
    this.tutorial = new Tutorial(this, first);
    this.wild = new Wild(this);
    this.activism = new Activism(this);
    this.days = new Days(this);
    this.talks = new Talks(this);
    this.requests = new Requests(this);
    this.workshop = new Workshop(this);
    this.guide = new Guide(this);
    this.levels.onOpen('missions', () => this.partners.askFirst());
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

  // ── The planet ────────────────────────────────────────────────────────

  isLand(t) {
    return this.world.kind[t] !== KIND.WATER;
  }
  isHub(t) {
    return this.world.kind[t] === KIND.HUB && this.state[t] < STATE.FREED;
  }
  /** Free ground: wild or freed. */
  isOpen(t) {
    return this.isLand(t) && (this.state[t] === STATE.NONE || this.state[t] === STATE.FREED) && !this.atlas?.at(t);
  }
  /** How far you stay away from the middle of this tile, or undefined. The halls of a freed hub stay. */
  solidAt(t) {
    const halls = this.world.kind[t] === KIND.HUB && this.state[t] !== STATE.BUILT;
    return SOLID[halls ? 'hub' : this.atlas.at(t) ? 'city' : this.buildings.typeAt(t)];
  }
  /** Closest tile that passes `test`, or undefined. */
  nearest(from, test, steps = 12) {
    return test(from) ? from : this.sphere.within(from, steps).find(test);
  }

  get totalFarms() {
    return this.world.farms;
  }
  get animalsFreed() {
    return Object.values(this.rescued).reduce((a, b) => a + b, 0);
  }
  get today() {
    return dayOf(this.clock ? this.clock.now() : Date.now(), this.econ.daily.startHour);
  }

  give(type, amount, tile = -1, reason = '') {
    if (!amount) return;
    this.resources[type] += amount;
    this.emit('resource', { type, amount, tile, reason });
  }

  // ── Time ──────────────────────────────────────────────────────────────

  /**
   * @param {number} dt seconds
   * @param {{tile:number, touching?:{tile:number,distance:number}[], flying?:boolean, moving?:boolean,
   *   auto?:boolean, light?:string|null}} player auto = auto-walk steers
   */
  update(dt, { tile, touching = [{ tile, distance: 0 }], flying, moving, auto, light = this.light }) {
    this.playTime += dt;
    Object.assign(this, { here: tile, light });
    this.touch.tiles = flying ? [] : touching;
    this.partners.update(dt);
    this.touch.update(dt, auto);
    this.income.update(dt);
    this.missions.update(dt);
    this.wildlife.update(dt);
    this.days.update(dt);
    this.wild.update(dt);
    this.talks.update(dt, flying);
    this.guide.update(dt);
    if (auto && moving) this.#autoWalk(dt);
  }

  #autoWalk(dt) {
    this.autoTimer -= dt;
    if (this.autoTimer > 0) return;
    this.autoTimer = 1;
    this.give('PITY', -this.econ.pity.autoWalkPerSecond, -1, 'walk');
  }

  // ── Saving ────────────────────────────────────────────────────────────

  toSave() {
    const { buildings, farms, sphere, state, world } = this, tiles = [];
    state.forEach((s, t) => {
      if (s === STATE.READY || s === STATE.FREED) tiles.push([t, s]);
      else if (s === STATE.FARMED && farms.hits.has(t)) tiles.push([t, s, farms.hits.get(t)]);
    });
    return {
      seed: world.seed,
      divisions: sphere.divisions,
      thresholds: world.thresholds,
      start: this.start,
      here: this.here,
      playTime: Math.round(this.playTime),
      resources: { ...this.resources },
      rescued: { ...this.rescued },
      freed: this.freed,
      supporter: this.supporter,
      ahead: this.clock?.ahead ?? 0,
      tiles,
      buildings: [...buildings],
      styles: [...buildings.styles],
      bought: { ...buildings.bought },
      powers: { ...this.partners.powers },
      traded: { ...this.shop.traded },
      looks: this.guardians.looks,
      ...Object.fromEntries(PARTS.map((id) => [id, this[id].toSave()])),
      walker: this.walker?.toSave(), // set by the page
    };
  }

  load(data) {
    const { buildings, clock, farms, partners, resources, shop, state } = this;
    const valid = (t) => Number.isInteger(t) && t >= 0 && t < state.length && this.isLand(t);
    const each = (...ids) => ids.forEach((id) => this[id].load(data[id]));

    this.playTime = data.playTime ?? 0;
    this.here = data.here ?? this.here;
    this.supporter = Boolean(data.supporter);
    if (clock) clock.ahead = Number(data.ahead) || 0;
    Object.assign(resources, data.resources);
    if (!this.econ.liberation.allowDebt) resources.PITY = Math.max(0, resources.PITY);
    Object.assign(this.rescued, data.rescued);
    Object.assign(buildings.bought, data.bought);
    Object.assign(partners.powers, data.powers);
    Object.assign(shop.traded, { SAMPLE: data.sampleDay }, data.traded); // before there was more than one a day

    for (const [t, s, left] of (data.tiles ?? []).filter(([t]) => valid(t))) {
      state[t] = s;
      if (left) farms.hits.set(t, left);
    }
    buildings.load((data.buildings ?? []).filter(([t]) => valid(t)), new Map(data.styles));
    partners.load((data.partners ?? []).filter((p) => valid(p.tile)));
    this.regions.count();
    this.freed = Object.values(this.regions.freed).reduce((a, b) => a + b, 0);

    each('laws', 'missions', 'wildlife', 'tutorial');
    this.guardians.load(data.guardians, data.looks);
    this.guide.load(data.guide, this.levels.load(data.levels));
    this.activism.load(data.activism ?? { count: data.days?.meals }); // before there was more than a meal
    each('rolls', 'days', 'wild', 'lessons', 'talks', 'requests', 'stars', 'workshop');
    return this;
  }
}

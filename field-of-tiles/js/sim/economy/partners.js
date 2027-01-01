/** Your Partners. Their level says how far they reach, and what you get for your work on their land. */
import { RESIDENTS } from '../../config/regions.js';

const PORTIONS = [10000, 1000, 250, 100, 10];

/** tile -> { tile, reach, resource, advisor, left, delay, timer, hadMission, residents } */
export class Partners extends Map {
  constructor(game) {
    super();
    this.game = game;
    this.powers = { SIGNUPS: 0, VOTES: 0 }; // all levels together
  }

  // ── What a level brings ───────────────────────────────────────────────

  /** The stage of a Partner at this level, from 1 on: see `stages` in economy.js. Without them it stays the first. */
  stageOf(level) {
    const { stages } = this.game.econ;
    let stage = 1;
    while (stages.on && level >= stages[stage + 1]?.from) stage++;
    return stage;
  }
  /** Does a Partner get another flag at this level? */
  isStage(level) {
    return this.stageOf(level) > this.stageOf(level - 1);
  }
  /** What a Partner at this level adds to every signup and vote on its land. In Unity that is all your power. */
  power(level) {
    const { stages } = this.game.econ;
    return stages.on ? stages[this.stageOf(level)] : this.powers;
  }
  powerAt(tile) {
    return this.power(this.game.reach[tile]);
  }
  /** The level of the strongest one. */
  get top() {
    return Math.max(1, ...[...this.values()].map((p) => p.reach));
  }
  /** A law can make it cheaper here. */
  levelCost(level, tile) {
    const { econ: { partner: { baseCost, growth, freeLevels, maxCost } }, laws } = this.game;
    const cost = Math.min(maxCost, Math.floor(baseCost * growth ** Math.max(0, level - freeLevels)));
    return Math.ceil(cost * (1 - laws.value('change', tile)));
  }

  // ── A new one ─────────────────────────────────────────────────────────

  /** @param {boolean} advisor then it grows with votes */
  found(tile, advisor = false) {
    const { buildings, econ: { partner: { startReach, firstDelay } }, farms } = this.game;
    buildings.place(tile, advisor ? 'ADVISOR' : 'PARTNER');
    farms.hits.delete(tile);
    const p = {
      tile, resource: advisor ? 'VOTES' : 'SIGNUPS', advisor, reach: startReach,
      left: this.levelCost(startReach, tile), delay: firstDelay, timer: 0, hadMission: advisor, residents: [],
    };
    this.set(tile, p);
    this.#spread(p);
    return p;
  }

  #spread(p) {
    const { game } = this, { advisorReach, reach, sphere, touch } = game, changed = [];
    for (const t of sphere.within(p.tile, p.reach)) {
      if (!game.isLand(t)) continue;
      const opened = !reach[t] || (p.advisor && !advisorReach[t]);
      reach[t] = Math.max(reach[t], p.reach);
      if (p.advisor) advisorReach[t] = 1;
      if (!opened) continue;
      touch.time.delete(t);
      changed.push(t);
    }
    game.emit('reach', { partner: p, tiles: changed });
  }

  // ── Growing ───────────────────────────────────────────────────────────

  /** The one you are handing support to, or undefined. */
  near() {
    const { econ, touch } = this.game;
    return this.get(touch.tiles.find((c) => c.distance <= econ.partner.contact && this.has(c.tile))?.tile);
  }
  update(dt) {
    for (const p of this.values()) if (p.delay > 0) p.delay -= dt;
  }

  /** How much changes hands at once. */
  portion(have, left) {
    return PORTIONS.find((n) => have > n && left > n) ?? 1;
  }
  /** Time beside a Partner. */
  invest(p, dt) {
    const { econ: { partner: { transferInterval } }, resources, tutorial } = this.game;
    if (p.delay > 0 || (tutorial.current && tutorial.current !== 'invest')) return;
    p.timer += dt;
    for (let guard = 0; p.timer >= transferInterval && guard < 50; guard++) {
      p.timer -= Math.max(0.005, transferInterval);
      const have = resources[p.resource];
      if (have < 1) {
        p.timer = 0;
        return;
      }
      const amount = Math.min(this.portion(have, p.left), p.left);
      p.left -= amount;
      this.game.give(p.resource, -amount, p.tile, 'invest');
      this.game.emit('invest', { partner: p });
      if (p.left <= 0) return this.grow(p);
    }
  }

  /** @param {boolean} quiet without rewards and missions */
  grow(p, quiet = false) {
    const { econ: { partner: rules }, levels, random, tutorial } = this.game;
    p.reach++;
    p.left = this.levelCost(p.reach, p.tile);
    p.delay = quiet ? 0 : rules.levelDelay;
    p.timer = 0;
    this.powers[p.resource] += rules.powerPerLevel;
    p.residents.push(RESIDENTS[Math.floor(random() * RESIDENTS.length)]);
    this.#spread(p);
    if (tutorial.done && !quiet) {
      const { SIGNUPS, VOTES } = this.power(p.reach);
      if (p.resource === 'SIGNUPS') this.game.give('VOTES', rules.votes * SIGNUPS, p.tile, 'levelup');
      else this.game.give('CREDITS', rules.creditsGrow ? VOTES : 1, p.tile, 'levelup');
      if (!p.hadMission && levels.has('missions')) this.#ask(p);
    }
    this.game.emit('levelup', { partner: p, quiet });
  }

  // ── Missions ──────────────────────────────────────────────────────────

  #ask(p) {
    const { econ: { missions: m }, missions, random } = this.game, build = random() < m.buildChance;
    p.hadMission = true;
    missions.add(build ? 'BUILD' : 'LIBERATE', build ? m.build : m.liberate, m.votes, p.tile);
  }
  /** The first mission comes from the strongest one. */
  askFirst() {
    const [first] = [...this.values()].filter((p) => !p.hadMission).sort((a, b) => b.reach - a.reach);
    if (first) this.#ask(first);
  }

  /** The Partner becomes an Advisor and keeps using the same resource. */
  promote(tile) {
    const p = this.get(tile);
    if (!p || p.advisor) return;
    p.advisor = true;
    this.game.buildings.set(tile, 'ADVISOR');
    this.#spread(p);
    this.game.emit('promoted', { partner: p });
  }

  // ── Saving ────────────────────────────────────────────────────────────

  toSave() {
    return [...this.values()].map(({ timer, delay, ...p }) => p);
  }
  /** @param {object[]} saved on tiles that exist */
  load(saved) {
    for (const { residents = [], ...p } of saved) {
      if (!(p.reach > 0) || !(p.resource in this.powers)) continue;
      this.set(p.tile, { ...p, delay: 0, timer: 0, residents });
      this.game.buildings.place(p.tile, p.advisor ? 'ADVISOR' : 'PARTNER');
      this.#spread(this.get(p.tile));
    }
  }
}

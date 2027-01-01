/** Freeing land reveals species of that region, building brings one out for a photo. */
import { WILD } from '../../config/buildings.js';
import { REGIONS } from '../../config/regions.js';
import { HELLO, MOMENTS } from '../../config/photos.js';
import { latLonToUnit } from '../planet/hexasphere.js';
import { list } from '../save.js';
import { dot } from '../planet/vector.js';
import { KIND } from '../planet/worldgen.js';

export class Wildlife {
  constructor(game) {
    this.game = game;
    /**
     * `photographed`: animal -> the moments you have of it.
     * @type {Map<string, {region:object, species:object[], spotted:Set<string>,
     *   photographed:Map<string, Set<string>>}>}
     */
    this.regions = new Map(REGIONS.map((region) =>
      [region.id, { region, species: region.species, spotted: new Set(), photographed: new Map() }]));
    this.areas = [...this.regions.values()];
    this.area = this.#divide(); // tile -> index of its region
    /** The animal waiting for its photo: { tile, region, species, left, moment }. */
    this.subject = null;
  }

  /** Every tile belongs to the nearest region centre, land to land and sea to sea. */
  #divide() {
    const { sphere, world } = this.game;
    const seeds = REGIONS.map((r) => ({ land: r.land, at: latLonToUnit(r.lat, r.lon) }));
    return Uint8Array.from(world.kind, (kind, tile) => {
      const land = kind !== KIND.WATER, here = sphere.centerOf(tile);
      let best = 0, top = -2;
      seeds.forEach((seed, i) => {
        const near = seed.land === land ? dot(seed.at, here) : -2;
        if (near > top) [best, top] = [i, near];
      });
      return best;
    });
  }
  regionOf(tile) {
    return this.areas[this.area[tile]];
  }

  #pick(list, weight) {
    const weights = list.map(weight);
    let roll = Math.floor(this.game.random() * weights.reduce((a, b) => a + b, 0));
    for (let i = 0; i < list.length; i++) {
      roll -= weights[i];
      if (roll < 0) return list[i];
    }
    return list[0];
  }

  onFreed(tile) {
    const area = this.regionOf(tile);
    if (!area.region.land || area.spotted.size >= area.species.length) return;
    const { econ: { wildlife: { weights, reachBonus } }, partners } = this.game;
    const here = [...partners.values()].filter((p) => this.regionOf(p.tile) === area);
    const strength = here.reduce((sum, p) => sum + p.reach, 0);
    const weight = ({ rarity }) => Math.max(1, Math.round(weights[rarity] + strength * reachBonus[rarity]));
    const found = this.#pick(area.species, weight);
    if (area.spotted.has(found.id)) return;
    area.spotted.add(found.id);
    if (!this.game.levels.has('photos')) return;
    this.game.emit('species', { species: found });
  }

  /** Chance that an animal comes out for a photo after building this here. */
  chance(type, tile) {
    const { econ, laws, lessons } = this.game;
    const more = (1 + lessons.value('siberia')) * (1 + laws.value('rivers', tile));
    return Math.min(1, (econ.wildlife.photoChance[type] ?? 0.25) * more);
  }

  /** Animals of this region that like a building in this style. */
  fans(style, tile) {
    return this.regionOf(tile).species.filter((s) => s.likes.includes(style));
  }

  /** Who comes to look: who likes it here before anybody else you spotted, and first who you did not meet yet. */
  #visitor(tile) {
    const { weights } = this.game.econ.wildlife, style = this.game.buildings.styleAt(tile), area = this.regionOf(tile);
    const order = (s) => 2 * s.likes.includes(style) + !this.met(area, s.id);
    const known = area.species.filter((s) => area.spotted.has(s.id)), most = Math.max(...known.map(order));
    return this.#pick(known.filter((s) => order(s) === most), (s) => Math.max(1, Math.round(weights[s.rarity])));
  }

  /** @param {object} [guest] an animal that surely comes */
  onBuilt(tile, type, guest) {
    this.photograph(false); // the previous photo is taken
    if (type in WILD || !this.game.levels.has('photos')) return; // see wild.js
    if (!guest && (!this.regionOf(tile).region.land || this.game.random() > this.chance(type, tile))) return;
    this.#comeOut(tile, guest ?? this.#visitor(tile), this.game.econ.wildlife.photoSeconds);
  }
  /** One comes to you, if nobody is there. @param {number} seconds how long it waits */
  invite(seconds) {
    if (this.subject) return;
    const { here } = this.game, { species } = this.regionOf(here);
    this.#comeOut(here, this.#visitor(here) ?? species.find((s) => s.rarity === 'common'), seconds);
  }
  #comeOut(tile, species, left) {
    const spot = species ? this.#freeSpot(tile) : -1;
    if (spot < 0) return;
    const area = this.regionOf(tile), moment = this.act(area, species, Math.floor(this.game.random() * 8));
    this.subject = { tile: spot, region: area.region.id, species, left, moment };
    this.game.emit('subject', { subject: this.subject });
  }

  /** To the south if possible: you look from there, so nothing stands in front of it. */
  #freeSpot(tile) {
    const { guardians, random, sphere } = this.game, north = (t) => sphere.latLon(t)[0];
    for (const steps of [1, 2]) {
      const free = sphere.within(tile, steps).filter((t) => this.game.isOpen(t) && !guardians.at(t));
      const front = free.filter((t) => north(t) < north(tile)), choice = front.length ? front : free;
      if (choice.length) return choice[Math.floor(random() * choice.length)];
    }
    return -1;
  }

  // ── What it does ──────────────────────────────────────────────────────

  /** The photos that there are of every animal. Before there are film rolls it only says hello. */
  get moments() {
    return this.game.rolls.on ? Object.keys(MOMENTS) : [HELLO];
  }
  isNew({ photographed }, id, moment) {
    return !photographed.get(id)?.has(moment);
  }
  /** You took a photo of it yourself. */
  met(area, id) {
    return !this.isNew(area, id, HELLO);
  }
  /** It says hello, and the next times it does something new, if the light is right for it. @param {number} turn */
  act(area, { id }, turn) {
    const { light } = this.game, lit = (moment) => !light || [undefined, light].includes(MOMENTS[moment].light);
    const fresh = this.moments.filter((moment) => lit(moment) && this.isNew(area, id, moment));
    return this.met(area, id) && fresh.length ? fresh[turn % fresh.length] : HELLO;
  }

  // ── Photos ────────────────────────────────────────────────────────────

  /** Add one to your collection. @returns {object} what the event about it says */
  take({ photographed, region, spotted }, species, moment) {
    const { id } = species, first = !photographed.has(id);
    if (first) photographed.set(id, new Set());
    const isNew = !photographed.get(id).has(moment);
    photographed.get(id).add(moment);
    spotted.add(id);
    return { region: region.id, species, moment, isNew, first };
  }

  /** @param {boolean} flash with the effect of a camera */
  photograph(flash = true) {
    const { subject: s } = this;
    if (!s) return false;
    this.subject = null;
    this.game.emit('photo', { tile: s.tile, flash, ...this.take(this.regions.get(s.region), s.species, s.moment) });
    return true;
  }

  update(dt) {
    const { subject } = this;
    if (subject && (subject.left -= dt) <= 0) this.photograph(); // it is taken anyway
  }

  /** How many animals you met, and photos: `all` of them, and those you have. */
  totals(areas = this.areas) {
    const sum = (count) => areas.reduce((total, area) => total + count(area), 0);
    return {
      met: sum((a) => a.species.filter(({ id }) => this.met(a, id)).length),
      photos: sum((a) => [...a.photographed.values()].reduce((n, moments) => n + moments.size, 0)),
      all: sum((a) => a.species.length * this.moments.length),
    };
  }

  /** `p` has who you photographed, `m` what they did, for who did more than say hello. */
  toSave() {
    const out = {};
    for (const [id, { photographed, spotted }] of this.regions) {
      if (!spotted.size) continue;
      const more = [...photographed].filter(([, moments]) => moments.size > 1 || !moments.has(HELLO));
      out[id] = { s: [...spotted], p: [...photographed.keys()] };
      if (more.length) out[id].m = Object.fromEntries(more.map(([who, moments]) => [who, [...moments]]));
    }
    return out;
  }

  load(data = {}) {
    for (const [id, a] of this.regions) {
      const { s, p, m } = data[id] ?? {}, known = new Set(a.species.map((one) => one.id));
      const moments = (who) => list(m?.[who]).filter((one) => one in MOMENTS);
      a.spotted = new Set(list(s).filter((who) => known.has(who)));
      a.photographed = new Map(list(p).filter((who) => known.has(who)).map((who) => {
        const had = moments(who);
        return [who, new Set(had.length ? had : [HELLO])];
      }));
    }
  }
}

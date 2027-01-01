/** Freeing land reveals species of that region, building brings one out for a photo. */
import { REGIONS, FILLER_SPECIES, MIN_SPECIES, WILD } from '../config/content.js';
import { HELLO, MOMENTS, SETS } from '../config/photos.js';
import { latLonToUnit } from './hexasphere.js';
import { list } from './save.js';
import { dot } from './vector.js';
import { KIND } from './worldgen.js';

const ACTS = 3; // things an animal does during a visit

export class Wildlife {
  constructor(game) {
    this.game = game;
    /**
     * `photographed`: animal -> the moments you have of it.
     * @type {Map<string, {region:object, species:object[], spotted:Set<string>,
     *   photographed:Map<string, Set<string>>}>}
     */
    this.regions = new Map();
    for (const region of REGIONS) {
      const species = [...region.species];
      if (region.land) {
        for (const extra of FILLER_SPECIES) {
          if (species.length >= MIN_SPECIES) break;
          species.push(extra);
        }
      }
      this.regions.set(region.id, { region, species, spotted: new Set(), photographed: new Map() });
    }
    this.areas = [...this.regions.values()];
    this.area = this.#divide(); // tile -> index of its region
    /** The animal waiting for its photo: { tile, region, species, left, acts, moment }. */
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

  /** Sum of the Partner levels in a region. */
  strength(regionId) {
    const partners = [...this.game.partners.values()].filter((p) => this.regionOf(p.tile).region.id === regionId);
    return partners.reduce((sum, p) => sum + p.reach, 0);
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
    const { weights, reachBonus } = this.game.econ.wildlife;
    const strength = this.strength(area.region.id);
    const weight = ({ rarity }) => Math.max(1, Math.round(weights[rarity] + strength * reachBonus[rarity]));
    const found = this.#pick(area.species, weight);
    if (area.spotted.has(found.id)) return;
    area.spotted.add(found.id);
    if (!this.game.levels.has('photos')) return;
    this.game.emit('species', { tile, species: found, region: area.region, change: 'spotted' });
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

  /** Who comes to look: somebody on your film roll, somebody who likes it here, or else anybody you spotted. */
  #visitor(tile) {
    const { econ, random, rolls } = this.game, { weights } = econ.wildlife;
    const area = this.regionOf(tile), { species, spotted } = area;
    const wanted = rolls.wants(area).map(({ id }) => species.find((s) => s.id === id));
    if (wanted.length && random() < econ.rolls.chance) return wanted[Math.floor(random() * wanted.length)];
    const known = species.filter((s) => spotted.has(s.id));
    const fans = known.filter((s) => s.likes.includes(this.game.styleAt(tile)));
    return this.#pick(fans.length ? fans : known, (s) => Math.max(1, Math.round(weights[s.rarity])));
  }

  /** @param {object} [guest] an animal that surely comes */
  onBuilt(tile, type, guest) {
    this.photograph(false); // the previous photo is taken
    if (type in WILD || !this.game.levels.has('photos')) return; // see wild.js
    if (!guest && (!this.regionOf(tile).region.land || this.game.random() > this.chance(type, tile))) return;
    this.#comeOut(tile, guest ?? this.#visitor(tile), this.game.econ.wildlife.photoSeconds);
  }
  /** One comes to you, if nobody is there. @param {{id?:string, seconds?:number}} [o] who, and how long it waits */
  invite({ id, seconds = this.game.econ.wildlife.photoSeconds } = {}) {
    if (this.subject) return;
    const { here } = this.game, { species } = this.regionOf(here);
    const guest = id ? species.find((s) => s.id === id) : this.#visitor(here);
    this.#comeOut(here, guest ?? species.find((s) => s.rarity === 'common'), seconds);
  }
  #comeOut(tile, species, left) {
    const spot = species ? this.#freeSpot(tile) : -1;
    if (spot < 0) return;
    const area = this.regionOf(tile), acts = this.acts(area, species, Math.floor(this.game.random() * 8));
    this.subject = { tile: spot, region: area.region.id, species, left, acts, age: 0, moment: acts[0] };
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

  /** What the animals of a region can be doing. Before there are film rolls they only say hello. */
  momentsIn({ region }) {
    return this.game.rolls.on ? SETS[region.id]?.moments ?? [] : [HELLO];
  }
  /** Is there enough light for it, or little enough? */
  isLit(moment) {
    const { light } = MOMENTS[moment];
    return !light || !this.game.light || light === this.game.light;
  }
  isNew({ photographed }, id, moment) {
    return !photographed.get(id)?.has(moment);
  }
  /**
   * What an animal shows you, one thing after the other: always something new if there is, and soon what your film
   * roll asks for.
   * @param {number} from where it begins
   */
  acts(area, { id }, from) {
    const { rolls } = this.game, all = this.momentsIn(area).filter((m) => this.isLit(m));
    const fresh = all.filter((m) => this.isNew(area, id, m)), choice = fresh.length ? fresh : all;
    const wanted = rolls.wanted(area, id);
    const acts = choice.map((_, i) => choice[(from + i) % choice.length]).filter((m) => m !== wanted);
    if (wanted) acts.splice(from % 2, 0, wanted);
    return acts.slice(0, ACTS);
  }
  /** What it does now. @param {number} age seconds since it began */
  actAt(acts, age) {
    return acts[Math.floor((age / this.game.econ.wildlife.photoSeconds) * ACTS) % acts.length];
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
  photograph(flash = true, moment = this.subject?.moment) {
    const { subject: s } = this;
    if (!s) return false;
    this.subject = null;
    this.game.emit('photo', { tile: s.tile, flash, ...this.take(this.regions.get(s.region), s.species, moment) });
    return true;
  }
  /** Nobody took it in time: the best of what it did. */
  #late({ acts, moment, region, species: { id } }) {
    const area = this.regions.get(region), wanted = this.game.rolls.wanted(area, id);
    const best = [wanted, ...acts.filter((m) => this.isNew(area, id, m))].find((m) => acts.includes(m));
    this.photograph(true, best ?? moment);
  }

  update(dt) {
    const { subject: s } = this;
    if (!s) return;
    s.left -= dt;
    s.age += dt;
    s.moment = this.actAt(s.acts, s.age);
    if (s.left <= 0) this.#late(s);
  }

  /** How many animals there are, and photos: `all` of them, and those you have. */
  totals(areas = this.areas) {
    const sum = (count) => areas.reduce((total, area) => total + count(area), 0);
    return {
      species: sum((a) => a.species.length),
      spotted: sum((a) => a.spotted.size),
      photographed: sum((a) => a.photographed.size),
      photos: sum((a) => [...a.photographed.values()].reduce((n, moments) => n + moments.size, 0)),
      all: sum((a) => a.species.length * this.momentsIn(a).length),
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
      const moments = (who) => list(m?.[who]).filter((one) => SETS[id]?.moments.includes(one));
      a.spotted = new Set(list(s).filter((who) => known.has(who)));
      a.photographed = new Map(list(p).filter((who) => known.has(who)).map((who) => {
        const had = moments(who);
        return [who, new Set(had.length ? had : [HELLO])];
      }));
    }
  }
}

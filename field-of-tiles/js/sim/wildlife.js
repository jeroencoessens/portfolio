/** Freeing land reveals species of that region, building brings one out for a photo. */
import { REGIONS, FILLER_SPECIES, MIN_SPECIES, WILD } from '../config/content.js';
import { latLonToUnit } from './hexasphere.js';
import { dot } from './vector.js';
import { KIND } from './worldgen.js';

export class Wildlife {
  constructor(game) {
    this.game = game;
    /** @type {Map<string, {region:object, species:object[], spotted:Set<string>, photographed:Set<string>}>} */
    this.regions = new Map();
    for (const region of REGIONS) {
      const species = [...region.species];
      if (region.land) {
        for (const extra of FILLER_SPECIES) {
          if (species.length >= MIN_SPECIES) break;
          species.push(extra);
        }
      }
      this.regions.set(region.id, { region, species, spotted: new Set(), photographed: new Set() });
    }
    this.areas = [...this.regions.values()];
    this.area = this.#divide(); // tile -> index of its region
    this.subject = null; // the animal waiting for its photo: { tile, region, species, left }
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

  /** Who comes to look: somebody who likes it here, or else anybody you spotted in this region. */
  #visitor(tile) {
    const { species, spotted } = this.regionOf(tile);
    const known = species.filter((s) => spotted.has(s.id));
    const fans = known.filter((s) => s.likes.includes(this.game.styleAt(tile)));
    const { weights } = this.game.econ.wildlife;
    return this.#pick(fans.length ? fans : known, (s) => Math.max(1, Math.round(weights[s.rarity])));
  }

  /** @param {object} [guest] an animal that surely comes */
  onBuilt(tile, type, guest) {
    this.photograph(false); // the previous photo is taken
    if (type in WILD || !this.game.levels.has('photos')) return; // see wild.js
    if (!guest && (!this.regionOf(tile).region.land || this.game.random() > this.chance(type, tile))) return;
    this.#comeOut(tile, guest ?? this.#visitor(tile), this.game.econ.wildlife.photoSeconds);
  }
  /** One comes to you, for a lesson. @param {number} seconds that it waits */
  invite(seconds) {
    if (this.subject) return;
    const { here } = this.game, { species } = this.regionOf(here);
    this.#comeOut(here, this.#visitor(here) ?? species.find((s) => s.rarity === 'common'), seconds);
  }
  #comeOut(tile, species, left) {
    const spot = species ? this.#freeSpot(tile) : -1;
    if (spot < 0) return;
    this.subject = { tile: spot, region: this.regionOf(tile).region.id, species, left };
    this.game.emit('subject', { subject: this.subject });
  }

  #freeSpot(tile) {
    const { guardians, random, sphere } = this.game;
    for (const steps of [1, 2]) {
      const free = sphere.within(tile, steps).filter((t) => this.game.isOpen(t) && !guardians.at(t));
      if (free.length) return free[Math.floor(random() * free.length)];
    }
    return -1;
  }

  /** @param {boolean} flash with the effect of a camera */
  photograph(flash = true) {
    const s = this.subject;
    if (!s) return false;
    this.subject = null;
    const area = this.regions.get(s.region);
    const isNew = !area.photographed.has(s.species.id);
    area.spotted.add(s.species.id);
    area.photographed.add(s.species.id);
    this.game.emit('photo', { ...s, flash, isNew });
    return true;
  }

  update(dt) {
    if (!this.subject) return;
    this.subject.left -= dt;
    if (this.subject.left <= 0) this.photograph(true);
  }

  totals() {
    let species = 0, spotted = 0, photographed = 0;
    for (const a of this.regions.values()) {
      species += a.species.length;
      spotted += a.spotted.size;
      photographed += a.photographed.size;
    }
    return { species, spotted, photographed };
  }

  toSave() {
    const out = {};
    for (const [id, a] of this.regions) if (a.spotted.size) out[id] = { s: [...a.spotted], p: [...a.photographed] };
    return out;
  }

  load(data = {}) {
    for (const [id, a] of this.regions) {
      const known = new Set(a.species.map((s) => s.id));
      a.spotted = new Set((data[id]?.s ?? []).filter((s) => known.has(s)));
      a.photographed = new Set((data[id]?.p ?? []).filter((s) => known.has(s)));
    }
  }
}

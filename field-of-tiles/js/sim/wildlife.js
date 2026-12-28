/**
 * Wildlife returns where land is freed. Freeing a tile can reveal a species of
 * that region; building can bring one out for a photo. More partner levels in a
 * region make rare species likelier.
 */
import { REGIONS, FILLER_SPECIES, MIN_SPECIES, WILD } from '../config/content.js';
import { latLonToUnit } from './hexasphere.js';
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
    this.seeds = REGIONS.map((r) => ({ id: r.id, land: r.land, at: latLonToUnit(r.lat, r.lon) }));
    /** The animal currently waiting for its photo. */
    this.subject = null; // { tile, region, species, left }
  }

  regionOf(tile) {
    const { sphere, world } = this.game;
    const land = world.kind[tile] !== KIND.WATER;
    const c = sphere.centers;
    let best = null, top = -2;
    for (const s of this.seeds) {
      if (s.land !== land) continue;
      const d = s.at[0] * c[tile * 3] + s.at[1] * c[tile * 3 + 1] + s.at[2] * c[tile * 3 + 2];
      if (d > top) {
        top = d;
        best = s.id;
      }
    }
    return this.regions.get(best);
  }

  /** Sum of partner levels in a region. */
  strength(regionId) {
    let total = 0;
    for (const p of this.game.partners.values()) if (this.regionOf(p.tile).region.id === regionId) total += p.reach;
    return total;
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
    const found = this.#pick(area.species, (s) => Math.max(1, Math.round(weights[s.rarity] + strength * reachBonus[s.rarity])));
    if (area.spotted.has(found.id)) return; // rolled a known one: nothing new this time
    area.spotted.add(found.id);
    this.game.emit('species', { tile, species: found, region: area.region, change: 'spotted' });
  }

  /** Chance that an animal comes out for a photo after building this. */
  chance(type) {
    return Math.min(1, (this.game.econ.wildlife.photoChance[type] ?? 0.25) * (1 + this.game.lessons.value('siberia')));
  }

  onBuilt(tile, type) {
    this.photograph(false); // a new build settles the previous photo
    if (type in WILD) return; // someone moves in later, see wild.js
    const area = this.regionOf(tile);
    if (!area.region.land || this.game.random() > this.chance(type)) return;
    const known = area.species.filter((s) => area.spotted.has(s.id));
    if (!known.length) return;
    const { weights } = this.game.econ.wildlife;
    const species = this.#pick(known, (s) => Math.max(1, Math.round(weights[s.rarity])));
    const spot = this.#freeSpot(tile);
    if (spot < 0) return;
    this.subject = { tile: spot, region: area.region.id, species, left: this.game.econ.wildlife.photoSeconds };
    this.game.emit('subject', { subject: this.subject });
  }

  #freeSpot(tile) {
    const taken = new Set(this.game.guardians.list.map((g) => g.tile));
    for (const steps of [1, 2]) {
      const free = this.game.sphere.within(tile, steps).filter((t) => this.game.isOpen(t) && !taken.has(t));
      if (free.length) return free[Math.floor(this.game.random() * free.length)];
    }
    return -1;
  }

  /** @param {boolean} flash true when the player (or the timer) takes the picture */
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

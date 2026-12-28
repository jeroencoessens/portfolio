/**
 * Wild places: freed land that is left to nature. They grow in real time, also
 * while the game is closed. Then an animal of that region moves in and waits
 * for its photo, for as long as it takes. The place stays wild after that.
 */
import { WILD } from '../config/content.js';

const RARITIES = ['rare', 'uncommon', 'common'];

export class Wild {
  constructor(game) {
    this.game = game;
    /**
     * tile -> { tile, type, since, quick, guest } until the photo is taken.
     * `since` is when it was planted, `guest` the species that moved in.
     */
    this.places = new Map();
    this.grown = 0; // how many so far
    this.timer = 0;
  }

  /** How many can grow at the same time. */
  get limit() {
    const { econ: { wild: { places, thirdPlaceDay, fourthPlaceDay } }, days: { count }, lessons } = this.game;
    return places + (count >= thirdPlaceDay ? 1 : 0) + (count >= fourthPlaceDay ? 1 : 0) + lessons.value('polar');
  }
  get room() {
    return Math.max(0, this.limit - this.places.size);
  }

  /** The very first meadow is quick, to show how it works. */
  isQuick(type) {
    return type === 'MEADOW' && !this.grown && !this.places.size;
  }
  /** Seconds from planting to an animal. */
  total({ type, quick }) {
    const { econ: { wild: { firstMinutes, [type]: { hours } } }, lessons } = this.game;
    const seconds = hours * 3600 * (1 - lessons.value('africa'));
    return quick ? Math.min(firstMinutes * 60, seconds) : seconds;
  }
  left(place) {
    const total = this.total(place);
    const age = (this.game.clock.now() - place.since) / 1000;
    return place.guest ? 0 : Math.max(0, Math.min(total, total - age));
  }
  /** How far the nature on this tile has grown, from 0 to 1. */
  progress(tile) {
    const place = this.places.get(tile);
    return place && !place.guest ? 1 - this.left(place) / Math.max(1, this.total(place)) : 1;
  }
  /** The closest place where an animal waits, at most `steps` away. */
  waiting(from, steps = Infinity) {
    const { sphere } = this.game;
    const away = (p) => sphere.angleBetween(from, p.tile) / sphere.spacing;
    return [...this.places.values()].filter((p) => p.guest && away(p) <= steps).sort((a, b) => away(a) - away(b))[0];
  }

  plant(tile, type) {
    this.places.set(tile, { tile, type, since: this.game.clock.now(), quick: this.isQuick(type), guest: null });
  }

  update(dt) {
    this.timer -= dt;
    if (this.timer > 0 || !this.places.size) return;
    this.timer = 1;
    const now = this.game.clock.now();
    for (const place of this.places.values()) {
      if (place.since > now) place.since = now; // the clock of this device went back
      if (place.guest || this.left(place) > 0) continue;
      place.guest = this.#guest(place);
      this.grown++;
      this.game.emit('grown', { tile: place.tile, type: place.type, species: place.guest });
    }
  }

  /** Someone new when possible. The longer a place grows, the rarer the animal. */
  #guest({ tile, type }) {
    const { wildlife, random } = this.game;
    const { species, photographed } = wildlife.regionOf(tile);
    const taken = new Set([...this.places.values()].map((p) => p.guest?.id));
    const rarities = RARITIES.slice(RARITIES.indexOf(WILD[type]));
    for (const fresh of [true, false]) {
      for (const rarity of rarities) {
        const list = species.filter((s) => s.rarity === rarity && (!fresh || (!photographed.has(s.id) && !taken.has(s.id))));
        if (list.length) return list[Math.floor(random() * list.length)];
      }
    }
    return species[0];
  }

  /** @returns {boolean} false when no animal waits here */
  photograph(tile) {
    const { game } = this;
    const place = this.places.get(tile);
    if (!place?.guest) return false;
    const { region, spotted, photographed } = game.wildlife.regionOf(tile);
    const { id } = place.guest;
    const isNew = !photographed.has(id);
    spotted.add(id);
    photographed.add(id);
    this.places.delete(tile);
    const { steps, pity } = game.econ.wild[place.type];
    game.give('SIGNUPS', game.worth(steps), tile, 'wild');
    game.give('PITY', pity, tile, 'wild');
    game.emit('photo', { tile, region: region.id, species: place.guest, flash: true, isNew, wild: true });
    return true;
  }

  toSave() {
    return { grown: this.grown, places: [...this.places.values()].map(({ guest, ...p }) => ({ ...p, guest: guest?.id ?? null })) };
  }

  /** Call this after the buildings are back. */
  load(data) {
    const { game } = this;
    this.grown = Number(data?.grown) || 0;
    this.places.clear();
    for (const p of Array.isArray(data?.places) ? data.places : []) {
      if (!(p?.type in WILD) || game.typeAt(p.tile) !== p.type || !Number.isFinite(p.since)) continue;
      const { species } = game.wildlife.regionOf(p.tile);
      this.places.set(p.tile, { tile: p.tile, type: p.type, since: p.since, quick: Boolean(p.quick), guest: species.find((s) => s.id === p.guest) ?? null });
    }
  }
}

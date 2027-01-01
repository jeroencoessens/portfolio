/** Freed land left to nature. It grows in real time, then an animal moves in and waits for its photo. */
import { WILD } from '../config/content.js';
import { list } from './save.js';

const RARITIES = ['rare', 'uncommon', 'common'];

export class Wild {
  constructor(game) {
    this.game = game;
    /** tile -> { tile, type, since, quick, guest } until the photo is taken */
    this.places = new Map();
    this.grown = 0; // grown so far
    this.timer = 0;
  }

  /** How many can grow at the same time. */
  get limit() {
    const { econ, days, lessons, supporter } = this.game;
    const { places, thirdPlaceDay, fourthPlaceDay } = econ.wild;
    const more = [thirdPlaceDay, fourthPlaceDay].filter((day) => days.count >= day).length;
    return places + more + lessons.value('polar') + (supporter ? econ.supporter.places : 0);
  }
  get room() {
    return Math.max(0, this.limit - this.places.size);
  }

  /** The very first meadow is quick. */
  isQuick(type) {
    return type === 'MEADOW' && !this.grown && !this.places.size;
  }
  /** Seconds from planting to an animal. */
  total({ type, quick }) {
    const { econ, lessons } = this.game;
    const seconds = econ.wild[type].hours * 3600 * (1 - lessons.value('africa'));
    return quick ? Math.min(econ.wild.firstMinutes * 60, seconds) : seconds;
  }
  left(place) {
    const total = this.total(place);
    const age = (this.game.clock.now() - place.since) / 1000;
    return place.guest ? 0 : Math.max(0, Math.min(total, total - age));
  }
  /** How far this tile has grown, 0 to 1. */
  progress(tile) {
    const place = this.places.get(tile);
    return place && !place.guest ? 1 - this.left(place) / Math.max(1, this.total(place)) : 1;
  }
  /** The places where an animal waits. */
  get guests() {
    return [...this.places.values()].filter((p) => p.guest);
  }
  /** The closest of them, at most `steps` away. */
  waiting(from, steps = Infinity) {
    const away = (p) => this.game.sphere.steps(from, p.tile);
    return this.guests.filter((p) => away(p) <= steps).sort((a, b) => away(a) - away(b))[0];
  }

  plant(tile, type) {
    this.places.set(tile, { tile, type, since: this.game.clock.now(), quick: this.isQuick(type), guest: null });
  }

  update(dt) {
    this.timer -= dt;
    if (this.timer > 0 || !this.places.size) return;
    this.timer = 1;
    this.grow();
  }

  /** Animals move in where enough time went by. */
  grow() {
    const now = this.game.clock.now();
    for (const place of this.places.values()) {
      if (place.since > now) place.since = now; // the clock of the device went back
      if (place.guest || this.left(place) > 0) continue;
      place.guest = this.#guest(place);
      this.grown++;
      this.game.emit('grown', { tile: place.tile, type: place.type, species: place.guest });
    }
  }

  /** What the animal here does right now. */
  moment({ tile, guest }) {
    const { playTime, wildlife } = this.game;
    return wildlife.actAt(wildlife.acts(wildlife.regionOf(tile), guest, tile), playTime);
  }

  /** Someone on your film roll, or someone new if possible. Slower places bring rarer animals. */
  #guest({ tile, type }) {
    const { wildlife, random, rolls } = this.game;
    const area = wildlife.regionOf(tile), { species, photographed } = area;
    const here = new Set(this.guests.map((p) => p.guest.id)), others = species.filter((s) => !here.has(s.id));
    const wanted = new Set(rolls.wants(area).map(({ id }) => id));
    for (const choice of [
      others.filter((s) => wanted.has(s.id)), others.filter((s) => !photographed.has(s.id)), others, species,
    ]) {
      for (const rarity of RARITIES.slice(RARITIES.indexOf(WILD[type]))) {
        const fitting = choice.filter((s) => s.rarity === rarity);
        if (fitting.length) return fitting[Math.floor(random() * fitting.length)];
      }
    }
    return species[0];
  }

  /** @returns {boolean} false when no animal waits here */
  photograph(tile) {
    const { game } = this;
    const place = this.places.get(tile);
    if (!place?.guest) return false;
    const photo = game.wildlife.take(game.wildlife.regionOf(tile), place.guest, this.moment(place));
    this.places.delete(tile);
    const { steps, pity } = game.econ.wild[place.type];
    game.give('SIGNUPS', game.worth(steps), tile, 'wild');
    game.give('PITY', pity, tile, 'wild');
    game.emit('photo', { tile, flash: true, wild: true, ...photo });
    return true;
  }

  toSave() {
    return {
      grown: this.grown,
      places: [...this.places.values()].map(({ guest, ...p }) => ({ ...p, guest: guest?.id ?? null })),
    };
  }

  /** Needs the buildings to be loaded. */
  load(data) {
    const { game } = this;
    this.grown = Number(data?.grown) || 0;
    this.places.clear();
    for (const p of list(data?.places)) {
      if (!(p?.type in WILD) || game.typeAt(p.tile) !== p.type || !Number.isFinite(p.since)) continue;
      const { species } = game.wildlife.regionOf(p.tile);
      const guest = species.find((s) => s.id === p.guest) ?? null;
      this.places.set(p.tile, { tile: p.tile, type: p.type, since: p.since, quick: Boolean(p.quick), guest });
    }
  }
}

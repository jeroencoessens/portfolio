/**
 * Film rolls. A small camera watches the land you freed, and sees who comes by when nobody is there. Every roll has a
 * few photos that you do not have yet. You find them by freeing land, and every new day one comes from far away. They
 * never expire.
 */
import { FIRST, FRAMES, HELLO, LANDS, MOMENTS } from '../../config/photos.js';
import { RARITIES } from '../../config/regions.js';
import { list } from '../save.js';

export class Rolls {
  constructor(game) {
    this.game = game;
    /** Closed ones, the oldest first: where it is from, and what it shows. Without a moment it is a mix. */
    this.bag = []; // { region, moment }
    this.searched = 0; // tiles you freed since the last one
    this.found = 0; // by freeing land
    this.opened = 0;
    game.levels.onOpen('rolls', () => this.add(this.#here, true));
    game.on('freed', () => this.#search());
    game.on('today', ({ isNew }) => isNew && this.on && this.add(this.#away));
    game.on('photo', () => this.bag.splice(this.room));
  }

  get on() {
    return this.game.econ.rolls.every > 0 && this.game.levels.has('rolls');
  }

  // ── Finding one ───────────────────────────────────────────────────────

  /** Closed ones that you can have: each of them has something new. */
  get room() {
    const left = this.game.wildlife.areas.reduce((n, area) => n + this.#missing(area).length, 0);
    return Math.min(this.game.econ.rolls.most, Math.ceil(left / FRAMES));
  }
  /** Tiles to free for one. */
  get every() {
    const { every, more } = this.game.econ.rolls;
    return every + more * this.found;
  }
  /** Tiles to free until the next one. */
  get left() {
    return Math.max(1, this.every - this.searched);
  }
  #search() {
    if (!this.on || ++this.searched < this.every || !this.add(this.#here)) return;
    this.searched = 0;
    this.found++;
  }

  /** @param {object} area where it is from @returns {boolean} false without room */
  add(area, quiet = false) {
    if (this.bag.length >= this.room) return false;
    const roll = { region: area.region.id, moment: this.#theme(area) };
    this.bag.push(roll);
    this.game.emit('roll', { roll, quiet });
    return true;
  }

  /** Photos that you do not have. You take the first one of an animal yourself. */
  #missing(area) {
    const { wildlife } = this.game, region = area.region.id;
    return area.species.flatMap(({ id, rarity }) => wildlife.moments
      .filter((moment) => moment !== HELLO && wildlife.isNew(area, id, moment))
      .map((moment) => ({ region, id, moment, rarity })));
  }
  /** What the closed ones from a region show. */
  #themes(id) {
    return this.bag.filter(({ region }) => region === id).map(({ moment }) => moment);
  }
  /** Regions with enough for one more, or else with anything at all. */
  get #areas() {
    const { areas } = this.game.wildlife, left = (area) => this.#missing(area).length;
    const enough = areas.filter((area) => left(area) >= FRAMES * (1 + this.#themes(area.region.id).length));
    return enough.length ? enough : areas.filter(left);
  }
  /** The region you are in. */
  get #here() {
    const { here, wildlife } = this.game, home = wildlife.regionOf(here);
    return this.#areas.includes(home) ? home : this.#away;
  }
  /** Another one, and first where you know nobody yet. */
  get #away() {
    const { here, random, wildlife } = this.game, home = wildlife.regionOf(here);
    const areas = this.#areas, others = areas.filter((area) => area !== home);
    const sent = new Set(this.bag.map(({ region }) => region));
    const strange = others.filter((area) => !area.photographed.size && !sent.has(area.region.id));
    const choice = [strange, others, areas].find((some) => some.length);
    return choice?.[Math.floor(random() * choice.length)];
  }
  /** What there is enough of, and not in your bag yet. */
  #theme(area) {
    const { random, wildlife } = this.game, missing = this.#missing(area), mine = this.#themes(area.region.id);
    const themes = wildlife.moments.filter((moment) =>
      missing.filter((p) => p.moment === moment).length >= FRAMES && !mine.includes(moment));
    if (!this.opened && !this.bag.length && themes.includes(FIRST)) return FIRST;
    return themes[Math.floor(random() * themes.length)] ?? null;
  }

  // ── Opening one ───────────────────────────────────────────────────────

  /** What will be on one from your bag. @returns {{roll:object, photos:object[]}|null} */
  look(roll = this.bag[0]) {
    return this.bag.includes(roll) ? { roll, photos: this.#choose(roll) } : null;
  }
  /** What its cover says as far as possible, then different animals, and the rarest one last. */
  #choose({ region, moment }) {
    const { random, wildlife } = this.game, closed = this.#themes(region), photos = [];
    const left = wildlife.areas.flatMap((area) => this.#missing(area)).map((photo) => ({ ...photo, luck: random() }));
    const order = (p) => 4 * (p.region === region) + 2 * (moment ? p.moment === moment : !closed.includes(p.moment)) +
      !photos.some(({ id }) => id === p.id) + p.luck;
    while (photos.length < FRAMES && left.length) {
      const next = left.reduce((best, p) => (order(p) > order(best) ? p : best));
      photos.push(...left.splice(left.indexOf(next), 1));
    }
    return photos.sort((a, b) => RARITIES.indexOf(a.rarity) - RARITIES.indexOf(b.rarity));
  }

  /**
   * All photos on it are yours from now on.
   * @param {ReturnType<Rolls['look']>} [what]
   * @returns {{region:string, moment:string|null, photos:object[], reward:object}|null}
   */
  open(what = this.look()) {
    if (!what) return null;
    const { game } = this, { wildlife } = game, { roll } = what, reward = { PITY: game.econ.rolls.pity };
    this.bag.splice(this.bag.indexOf(roll), 1);
    this.opened++;
    const photos = what.photos.map(({ region, id, moment }) => {
      const area = wildlife.regions.get(region);
      return wildlife.take(area, area.species.find((s) => s.id === id), moment);
    });
    this.bag.splice(this.room);
    game.give('PITY', reward.PITY, -1, 'roll');
    game.emit('rollopened');
    return { ...roll, photos, reward };
  }

  // ── Saving ────────────────────────────────────────────────────────────

  toSave() {
    const { bag, found, opened, searched } = this;
    return { bag, found, opened, searched };
  }
  /** Needs the animals to be loaded. */
  load(data) {
    const count = (n) => (Number.isInteger(n) && n > 0 ? n : 0), { econ, wildlife } = this.game;
    for (const key of ['found', 'opened', 'searched']) this[key] = count(data?.[key]);
    this.bag = list(data?.bag).filter((roll) => roll?.region in LANDS).slice(0, econ.rolls.most)
      .map(({ region, moment }) => ({ region, moment: moment in MOMENTS ? moment : null }));
    if (data?.developed === undefined) return;
    // From before a roll had its photos on it: you took all of them yourself.
    for (const { photographed } of wildlife.areas) for (const moments of photographed.values()) moments.add(HELLO);
    this.found = this.opened = count(data.developed);
    for (let n = count(data.bag) + (data.current ? 1 : 0); n > 0 && this.on; n--) this.add(this.#here, true);
  }
}

/**
 * Film rolls. Each asks for five photos that you do not have yet, and the animals on it come by more often. You find
 * them while you play. They never expire, and you can put one back.
 */
import { FRAMES, MOMENTS } from '../config/photos.js';
import { list } from './save.js';

const RARITIES = ['common', 'uncommon', 'rare'];

export class Rolls {
  constructor(game) {
    this.game = game;
    this.bag = 0; // found, and still closed
    this.searched = 0; // tiles you freed since the last one
    this.waited = 0; // tiles you freed since somebody on it came by
    this.developed = 0;
    /** In your camera: { region, moment, frames: [{ id, moment }] }. Without a moment it is a mix. */
    this.current = null;
    game.on('freed', ({ tile }) => this.#search(tile));
    for (const event of ['landed', 'light']) game.on(event, () => this.#call()); // now it may go on
    game.on('photo', ({ region, species, moment, isNew }) => {
      if (isNew && this.full && this.includes(region, species.id, moment)) game.emit('rollfull');
    });
  }

  get on() {
    return this.game.econ.rolls.every > 0 && this.game.levels.has('rolls');
  }

  // ── Finding one ───────────────────────────────────────────────────────

  /** Tiles to free until the next one. */
  get left() {
    return Math.max(1, this.game.econ.rolls.every - this.searched);
  }
  #search(tile) {
    if (!this.on) return;
    const { every, most, visit } = this.game.econ.rolls;
    this.searched++;
    this.waited++;
    if (this.searched >= every && this.bag < most && this.#area()) this.find(tile);
    if (this.waited >= visit) this.#call();
  }
  find(tile = -1) {
    this.bag++;
    this.searched = 0;
    this.game.emit('roll', { tile });
  }

  // ── What is on it ─────────────────────────────────────────────────────

  /** The next one is about the region you are in, or about the one with most photos left. */
  #area() {
    const { here, partners, wildlife } = this.game, home = wildlife.regionOf(here);
    const left = [...new Set([...partners.keys()].map((t) => wildlife.regionOf(t)))]
      .map((area) => ({ area, n: this.#missing(area).length })).filter(({ n }) => n >= FRAMES);
    return left.sort((a, b) => (b.area === home) - (a.area === home) || b.n - a.n)[0]?.area;
  }
  /** Where there is enough for the next one: 'here' around your Partners, 'elsewhere', or nowhere. */
  get where() {
    if (this.#area()) return 'here';
    return this.game.wildlife.areas.some((area) => this.#missing(area).length >= FRAMES) ? 'elsewhere' : null;
  }
  /** Photos you do not have. */
  #missing(area) {
    const { wildlife } = this.game, moments = wildlife.momentsIn(area);
    return area.species.flatMap(({ id }) =>
      moments.filter((moment) => wildlife.isNew(area, id, moment)).map((moment) => ({ id, moment })));
  }

  /** What you can do with them now: open one, or develop it. */
  get waiting() {
    return this.full ? 1 : this.canOpen ? this.bag : 0;
  }
  get canOpen() {
    return this.bag > 0 && !this.current && Boolean(this.#area());
  }
  /** Put the next one in your camera. Somebody on it comes by at once. @returns {object|null} */
  open() {
    if (!this.canOpen) return null;
    const { game } = this, area = this.#area(), missing = this.#missing(area);
    const of = (moment) => missing.filter((f) => f.moment === moment);
    const { wildlife } = game, now = (m) => this.developed > 0 || wildlife.isLit(m); // the first one does not wait
    const themes = wildlife.momentsIn(area).filter((m) => of(m).length >= FRAMES && now(m));
    const moment = themes[Math.floor(game.random() * themes.length)] ?? null;
    const anytime = missing.filter((f) => !MOMENTS[f.moment].light), mix = anytime.length < FRAMES ? missing : anytime;
    this.bag--;
    this.current = { region: area.region.id, moment, frames: this.#choose(area, moment ? of(moment) : mix) };
    game.emit('rollopened');
    this.#call();
    return this.current;
  }
  /** Different animals if there are enough, the rarest one last. */
  #choose({ species }, photos) {
    const order = new Map(photos.map((photo) => [photo, this.game.random()]));
    const mixed = [...photos].sort((a, b) => order.get(a) - order.get(b));
    const met = new Set(), fresh = mixed.filter(({ id }) => !met.has(id) && met.add(id));
    const rare = ({ id }) => RARITIES.indexOf(species.find((s) => s.id === id).rarity);
    return [...fresh, ...mixed.filter((photo) => !fresh.includes(photo))].slice(0, FRAMES)
      .sort((a, b) => rare(a) - rare(b));
  }
  /** Not this one now. You keep the photos. */
  putBack() {
    if (!this.current || this.full) return;
    this.current = null;
    this.bag++;
  }

  // ── The one in your camera ────────────────────────────────────────────

  /** Did you take this photo? */
  took({ id, moment }) {
    return Boolean(this.game.wildlife.regions.get(this.current.region).photographed.get(id)?.has(moment));
  }
  get taken() {
    return this.current?.frames.filter((f) => this.took(f)).length ?? 0;
  }
  get full() {
    return this.taken >= FRAMES;
  }
  /** Is this photo on it? */
  includes(region, id, moment) {
    return this.current?.region === region && this.current.frames.some((f) => f.id === id && f.moment === moment);
  }
  /** What it still needs. */
  get #left() {
    return this.current?.frames.filter((f) => !this.took(f)) ?? [];
  }
  /** The same from this region, if it can happen now. @returns {{id:string, moment:string}[]} */
  wants({ region }) {
    return this.current?.region === region.id ? this.#left.filter((f) => this.game.wildlife.isLit(f.moment)) : [];
  }
  /** What it still wants to see of this animal. @returns {string|undefined} a moment */
  wanted(area, id) {
    return this.wants(area).find((f) => f.id === id)?.moment;
  }
  /** The light it needs to go on, when it is not there now. @returns {string|null} see DAY in look.js */
  get waitsFor() {
    const left = this.#left;
    return left.some((f) => this.game.wildlife.isLit(f.moment)) ? null : MOMENTS[left[0]?.moment]?.light ?? null;
  }
  /** Tiles to free until somebody on it comes by. */
  get next() {
    return Math.max(1, this.game.econ.rolls.visit - this.waited);
  }
  #call() {
    const { here, random, wildlife } = this.game, wanted = this.wants(wildlife.regionOf(here));
    if (!wanted.length || wildlife.subject) return;
    this.waited = 0;
    wildlife.invite({ id: wanted[Math.floor(random() * wanted.length)].id });
  }

  /** All five are taken. @returns {object|null} the roll, and what it brings */
  develop() {
    if (!this.full) return null;
    const { game, current } = this, { credits, pity } = game.econ.rolls, reward = { PITY: pity, CREDITS: credits };
    this.current = null;
    this.developed++;
    for (const [type, n] of Object.entries(reward)) game.give(type, n, -1, 'roll');
    game.emit('developed');
    return { ...current, reward };
  }

  toSave() {
    const { bag, current, developed, searched } = this;
    return { bag, current, developed, searched };
  }
  /** Needs the animals to be loaded. */
  load(data) {
    const count = (n) => (Number.isInteger(n) && n > 0 ? n : 0);
    for (const key of ['bag', 'developed', 'searched']) this[key] = count(data?.[key]);
    const { region, moment, frames } = data?.current ?? {}, area = this.game.wildlife.regions.get(region);
    const known = list(frames).filter((f) => f?.moment in MOMENTS && area?.species.some(({ id }) => id === f.id));
    const theme = moment in MOMENTS ? moment : null;
    this.current = known.length === FRAMES ? { region, moment: theme, frames: known } : null;
  }
}

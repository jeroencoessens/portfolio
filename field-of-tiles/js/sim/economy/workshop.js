/**
 * What you buy once: a kind of building that earns more, and other looks for it.
 * So what you build often keeps its price. Numbers are in economy.js.
 */
import { STYLES } from '../../config/buildings.js';
import { list } from '../save.js';

const POWER = 100; // per level, for a planet from before buildings had them
const SPARE = 20; // tiles you can still free after making a building better

export class Workshop {
  constructor(game) {
    this.game = game;
    /** type -> level, from the second one on */
    this.levels = {};
    /** the looks you unlocked */
    this.looks = new Set();
  }

  // ── Better buildings ──────────────────────────────────────────────────

  level(type) {
    return Math.min(this.levels[type] ?? 1, this.game.econ.workshop.levels);
  }
  /** What a building earns at a level, compared with the first one. */
  factor(level) {
    return 1 + this.game.econ.workshop.more * (level - 1);
  }
  /** Insight for the next level, or null when there is none. */
  price(type) {
    const { [type]: first, growth, levels } = this.game.econ.workshop, level = this.level(type);
    const possible = first && level < levels && this.game.levels.has('better');
    return possible ? Math.round(first * growth ** (level - 1)) : null;
  }
  canImprove(type) {
    const price = this.price(type);
    return price !== null && this.game.resources.PITY >= price;
  }
  /** The same, with enough insight left to go on freeing land. */
  canSpare(type) {
    const { econ: { liberation }, resources } = this.game;
    return this.canImprove(type) && resources.PITY - this.price(type) >= SPARE * liberation.pityCost;
  }
  improve(type) {
    if (!this.canImprove(type)) return false;
    this.game.give('PITY', -this.price(type), -1, 'improve');
    this.levels[type] = this.level(type) + 1;
    this.game.emit('improved', { type });
    return true;
  }

  // ── Looks ─────────────────────────────────────────────────────────────

  /** What unlocks this look, or null when you have it. @returns {{resource:string, cost:number}|null} */
  offer(look) {
    const { on, [look]: offer } = this.game.econ.looks;
    return on && offer && !this.looks.has(look) ? offer : null;
  }
  /** Do you know about this look? Its price can be in something you have never seen. */
  knows(look) {
    const { levels } = this.game, offer = this.offer(look);
    return !offer || (levels.has('looks') && levels.has(offer.resource));
  }
  canUnlock(look) {
    const offer = this.offer(look);
    return offer !== null && this.knows(look) && this.game.resources[offer.resource] >= offer.cost;
  }
  unlock(look) {
    if (!this.canUnlock(look)) return false;
    const { resource, cost } = this.offer(look);
    this.game.give(resource, -cost, -1, 'look');
    this.looks.add(look);
    this.game.emit('unlocked');
    return true;
  }
  /** Can you build it like this here? Whoever asks for a look brings it along. */
  open(look, tile) {
    return !this.offer(look) || this.game.requests.wants(look, tile);
  }

  // ── Saving ────────────────────────────────────────────────────────────

  toSave() {
    return { levels: this.levels, looks: [...this.looks] };
  }
  /** A planet from before keeps what it has, and earns about the same. Needs everything else to be loaded. */
  load(data) {
    const { econ: { income, workshop }, buildings, partners: { powers } } = this.game;
    const before = Math.floor((powers.SIGNUPS + powers.VOTES) / POWER) + 1;
    const levels = data?.levels ?? Object.fromEntries([...new Set(buildings.values())]
      .filter((type) => income[type]?.resource !== 'PITY').map((type) => [type, before]));
    this.levels = Object.fromEntries(Object.entries(levels)
      .filter(([type, level]) => type in STYLES && type in workshop && Number.isInteger(level) && level > 1));
    const looks = data ? list(data.looks) : [...buildings.styles.values()];
    this.looks = new Set(looks.filter((look) => look in this.game.econ.looks));
  }
}

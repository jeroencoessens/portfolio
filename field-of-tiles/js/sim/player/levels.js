/**
 * The level of the player. What you do brings XP, and every level opens something: one new thing at a time.
 * What opens when is in config/levels.js, numbers in economy.js.
 */
import { LAST, PURSE, UNLOCKS, levelOf } from '../../config/levels.js';

const SOON = 3; // levels ahead
const IDS = UNLOCKS.map(({ id }) => id);
/** The order from before a planet saved what it had open. */
const BEFORE = [
  'planet', 'photos', 'people', 'today', 'wild', 'travel', 'walk', 'looks', 'missions', 'questions', 'better',
  'guardians', 'laws', 'stars', 'shop', 'real',
];

/** Event -> the entry under `xp` in economy.js, or nothing. */
const EARNS = {
  freed: () => 'free',
  built: ({ type }) => (type === 'PARTNER' || type === 'ADVISOR' ? 'partner' : 'build'),
  levelup: ({ quiet }) => !quiet && 'grow',
  photo: ({ isNew, wild }) => (isNew || wild) && 'photo',
  rollopened: () => 'roll',
  talked: () => 'talk',
  goal: () => 'goal',
  mission: ({ change }) => change === 'rewarded' && 'mission',
  learned: () => 'learn',
  guardian: ({ change }) => change === 'claimed' && 'vehicle',
  request: () => 'request',
  law: () => 'law',
  star: ({ quiet }) => !quiet && 'star',
  acted: () => 'real',
};

export class Levels {
  constructor(game) {
    this.game = game;
    this.level = 1; // the tutorial
    this.xp = 0; // since the last level
    this.kept = new Set(); // open since before, although its level comes later by now
    for (const [event, what] of Object.entries(EARNS)) game.on(event, (e) => this.#earn(what(e)));
    game.on('tutorial', ({ done }) => { if (done && !this.on) this.level = LAST; });
  }

  get on() {
    return this.game.econ.levels.on;
  }

  // ── What is open ──────────────────────────────────────────────────────

  /** @param {string} id see config/levels.js */
  has(id) {
    const level = levelOf(id);
    return level === 1 || (this.game.tutorial.done && (!this.on || this.level >= level || this.kept.has(id)));
  }
  /** It opens in a few levels, so it has a place in the menus already. */
  soon(id) {
    const ahead = levelOf(id) - this.level;
    return this.on && this.game.tutorial.done && ahead > 0 && ahead <= SOON && !this.kept.has(id);
  }
  /** The part of a reward that has its place on screen by now. */
  known(reward) {
    return Object.fromEntries(Object.entries(reward).filter(([type, n]) => n > 0 && this.has(type)));
  }
  /** Do something at the moment it opens. */
  onOpen(id, then) {
    this.game.on('level', ({ opens }) => opens.includes(id) && then());
  }

  // ── Growing ───────────────────────────────────────────────────────────

  /** XP from this level to the next one. */
  get need() {
    const { first, more, growth } = this.game.econ.levels, late = Math.max(0, this.level - LAST);
    return Math.round((first + more * Math.max(0, this.level - late - 2)) * growth ** late);
  }
  /** Is there enough for the next level? The second one comes with the end of the tutorial. */
  get due() {
    return this.on && this.game.tutorial.done && (this.level === 1 || this.xp >= this.need);
  }

  #earn(what) {
    if (!what || !this.on || this.level === 1) return;
    this.xp += this.game.econ.xp[what];
    this.game.emit('xp');
  }

  /** What a level brings on top of what it opens. */
  gift(level) {
    const { credits, pity, steps } = this.game.econ.levels;
    return { SIGNUPS: this.game.income.worth(steps), PITY: pity, ...(level > LAST && { CREDITS: credits }) };
  }

  /**
   * The next level. It waits until somebody has time to look at it.
   * @returns {{level:number, gift:object, opens:string[]}|null}
   */
  up() {
    if (!this.due) return null;
    if (this.level > 1) this.xp -= this.need;
    return this.#reach(this.level + 1);
  }
  /** Straight to a level, to try something out. */
  skipTo(level) {
    this.xp = 0;
    while (this.level < level) this.#reach(this.level + 1);
  }
  /** Everything at once, to show the game to somebody: without the tutorial and the lessons. */
  openAll() {
    const { game } = this;
    game.tutorial.skip();
    this.skipTo(LAST);
    game.guide.load([]);
    for (const [type, n] of Object.entries(PURSE)) game.give(type, Math.max(0, n - game.resources[type]), -1, 'level');
  }
  #reach(level) {
    const { game, kept } = this, gift = this.gift(level), { id, also = [], opens = [] } = UNLOCKS[level - 2] ?? {};
    const news = { level, gift, opens: [id, ...also, ...opens].filter((one) => one && !kept.delete(one)) };
    this.level = level;
    for (const [type, n] of Object.entries(gift)) game.give(type, n, -1, 'level');
    game.emit('level', news);
    return news;
  }

  // ── Saving ────────────────────────────────────────────────────────────

  toSave() {
    return { level: this.level, xp: this.xp, open: IDS.filter((id) => this.has(id)) };
  }
  /**
   * A planet keeps what it has, also when the order changed. On one from before there were levels everything is open.
   * Needs the tutorial to be loaded.
   * @returns {string[]} what is open now and was not then
   */
  load(data) {
    const { level, xp, open } = data ?? {};
    this.level = Number.isInteger(level) && level > 0 ? level : this.game.tutorial.done ? LAST : 1;
    this.xp = Math.max(0, Number(xp) || 0);
    const had = Array.isArray(open) ? open : BEFORE.slice(0, this.level - 1);
    while (had.includes(IDS[this.level - 1])) this.level++;
    this.kept = new Set(had.filter((id) => levelOf(id) > this.level));
    return this.on ? IDS.filter((id) => this.has(id) && !had.includes(id)) : [];
  }
}

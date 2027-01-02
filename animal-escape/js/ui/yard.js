/** The panel for a home in the sanctuary: who lives there, their flowers, and what they would like. The world stays in sight above it. */
import { DAY, FLOWERS } from '../config/economy.js';
import { CARDS, LABELS, SHEETS } from '../config/words.js';
import { HOMES } from '../sim/game.js';
import { button, el, icon } from './dom.js';
import { barOf, gainsOf } from './parts.js';

export class Yard {
  /**
   * @param {import('./sheets.js').Sheets} sheets @param {import('../sim/game.js').Game} game
   * @param {{home:number, family:(home:number) => object, look:(who:object) => void, feed:(who:object) => Promise, go:(home:number) => Promise,
   *   hurry:() => void, explain:() => void, hint:() => string | null}} on
   *   hurry: you want to see the rest faster; hint: a text for the first time
   */
  constructor(sheets, game, { home, ...on }) {
    Object.assign(this, { sheets, game, on, at: home });
    this.busy = this.eats = false;
    this.node = el('section.panel.yard');
    this.chosen = this.#next;
  }
  async open() {
    this.#draw();
    await this.sheets.show(this.node, { label: SHEETS.yard.title, scrim: false, closes: false });
  }

  // ── Who lives there ───────────────────────────────────────────────────

  get #members() {
    const { planet, members } = this.on.family(this.at);
    return members.map((n) => this.game.friend(planet, n));
  }
  #flowers({ planet, n }) {
    return this.game.flowers(planet, n);
  }
  #enough(who) {
    return Boolean(who) && this.game.canFeed(who.planet, who.n);
  }
  /** Whoever still wants something, and the least. */
  get #next() {
    const { game } = this, wants = this.#members.filter((who) => this.#flowers(who) < FLOWERS);
    return wants.sort((a, b) => game.treat(a.planet, a.n) - game.treat(b.planet, b.n))[0] ?? null;
  }
  /** The next home where somebody lives. @param {number} way 1 or -1 */
  #beside(way) {
    let to = this.at;
    do to = (to + way + HOMES) % HOMES; while (!this.on.family(to));
    return to;
  }

  // ── What you do ───────────────────────────────────────────────────────

  /** You choose somebody, here or in the world. */
  pick({ planet, n }) {
    const who = this.#members.find((one) => one.n === n && one.planet === planet);
    if (this.busy || !who) return;
    this.chosen = who;
    this.on.look(who);
    this.#draw();
  }
  async #during(what) {
    this.busy = true;
    this.#draw();
    await what();
    this.busy = false;
    if (this.node.isConnected) this.#draw();
  }
  #move(to) {
    this.sheets.tap();
    return this.#during(async () => {
      this.at = to;
      await this.on.go(to);
      this.chosen = this.#next;
    });
  }
  #feed() {
    this.eats = true;
    return this.#during(async () => {
      const { n } = this.chosen;
      await this.on.feed(this.chosen);
      this.eats = false;
      // Go on with the same one, unless what is left is only enough for somebody else.
      const same = this.#members.find((one) => one.n === n && this.#flowers(one) < FLOWERS), other = this.#next;
      this.chosen = same && (this.#enough(same) || !this.#enough(other)) ? same : other;
    });
  }

  // ── What you see ──────────────────────────────────────────────────────

  #draw() {
    const { chosen, on, node } = this, hint = on.hint(), { flowers, members } = on.family(this.at), act = this.#act();
    const text = !chosen ? SHEETS.yard.full : hint ?? (chosen.about || CARDS.friend.once(chosen.number));
    if (hint) act.classList.add('pointed');
    node.replaceChildren(this.#tools(),
      el('div.goal', { title: SHEETS.yard.goal }, icon('flower'), barOf(flowers, members.length * FLOWERS), icon('sun'), gainsOf({ dice: DAY.family })),
      el('div.faces', {}, this.#members.map((who) => this.#face(who))),
      el('div.about', {}, el('p', {}, text), act));
    node.classList.toggle('full', flowers === members.length * FLOWERS);
    if (!this.sheets.root.contains(document.activeElement)) node.querySelector('[data-first]')?.focus({ preventScroll: true });
  }
  #tools() {
    const tool = (label, sign, click, off = false) => button('round.small', { label, disabled: this.busy || off, on: { click } }, icon(sign));
    const way = (name, by) => tool(LABELS[name], name, () => this.#move(this.#beside(by)), this.#beside(by) === this.at);
    const close = this.sheets.closer();
    close.disabled = this.busy;
    return el('div.tools', {}, way('previous', -1), way('next', 1), tool(LABELS.guide, 'help', () => this.on.explain()), close);
  }
  #face(who) {
    const chosen = this.chosen?.n === who.n, have = this.#flowers(who), blooms = Array.from({ length: FLOWERS }, (_, i) => icon('flower', i < have ? 'on' : ''));
    const click = () => {
      this.sheets.tap();
      this.pick(who);
    };
    return button(`face${chosen ? '.chosen' : ''}`, { label: who.name, 'aria-pressed': String(chosen), disabled: this.busy, on: { click } },
      this.sheets.picture(who), el('span', {}, who.name), el('span.blooms', {}, blooms));
  }
  /** The big button: something to eat, on to where somebody wants something, or faster while they eat. */
  #act() {
    const { game, chosen, busy, eats } = this, can = this.#enough(chosen), [first] = game.hungry;
    const gold = (label, click, ...children) => button('button.gold.go', { 'data-first': true, 'aria-label': label, disabled: busy && !eats, on: { click } }, children);
    if (eats) return gold(LABELS.faster, () => this.on.hurry(), icon('faster'));
    if (!can && game.meal && (first.home !== this.at || !chosen)) return gold(LABELS.next, () => this.#move(first.home), icon('apple', 'red'), icon('next'));
    if (!chosen) return el('span.ready', {}, icon('check'));
    const cost = game.treat(chosen.planet, chosen.n), act = gold(`${SHEETS.yard.give}: ${cost}`, () => this.#feed(), icon('apple', 'red'), el('b', {}, String(cost)));
    if (can) return act;
    act.disabled = true;
    act.classList.add('short');
    act.style.setProperty('--part', game.state.treats / cost);
    return act;
  }
}

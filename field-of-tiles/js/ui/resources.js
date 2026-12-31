/** Your level and what you have. A tap tells more. The line underneath fills until the next income. */
import { h, bounce, setText, show } from './dom.js';
import { full, short } from './format.js';
import { icon } from './icons.js';
import { badge } from './parts.js';
import { RESOURCES } from '../config/content.js';

/** What you do in a menu. */
const BY_HAND = ['trade', 'build', 'improve', 'look', 'law', 'visit', 'answer', 'meal', 'action'];
/** Changes that are shown as a number. The others already fly in from the world. */
const COUNTED = new Set([
  'income', 'mission', 'levelup', 'tutorial', 'away', 'goal', 'request', 'star', 'level', ...BY_HAND,
]);

/** One step from the amount on screen to the real one. */
function closer(from, to, dt) {
  const gap = to - from;
  const next = from + gap * Math.min(1, dt * 14) + Math.sign(gap) * 0.2;
  return Math.abs(to - next) < 0.8 ? to : next;
}

export class Resources {
  constructor(app) {
    this.app = app;
    this.chips = Object.entries(RESOURCES).map(([type, { color }]) => {
      const value = h('b');
      const el = h('span.chip', { style: { '--tint': color }, onclick: () => this.#explain(type) }, icon(type), value);
      return { type, value, el };
    });
    this.badge = badge(1);
    const open = () => (this.game.levels.due ? app.news.levelUp() : app.panels.toggle('level'));
    this.level = h('button.xp', { type: 'button', onclick: open }, this.badge);
    this.line = h('i.line');
    this.el = h('div.bar.resources', {}, this.level, this.chips.map((c) => c.el), this.line);
  }

  #explain(type) {
    const { game, panels } = this.app;
    if (!game.tutorial.done) return;
    if (panels.name === 'shop') panels.content.choose(type);
    else panels.open('shop', { chosen: type });
  }

  attach(game) {
    this.game = game;
    for (const c of this.chips) {
      Object.assign(c, { shown: game.resources[c.type], change: 0 });
      setText(c.value, short(c.shown));
    }
    game.on('xp', () => bounce(this.level, 1.15));
    game.on('resource', ({ type, amount, reason }) => {
      if (!game.levels.has(type)) return;
      if (this.app.panels.name && !BY_HAND.includes(reason)) return; // then only the number changes
      const c = this.chips.find((one) => one.type === type);
      if (amount > 0) bounce(c.el.firstChild, 1.3);
      if (COUNTED.has(reason)) c.change += amount;
    });
  }

  refresh() {
    const { game } = this, { levels } = game;
    const { interval } = game.econ.income;
    const income = game.payout();
    this.#showLevel(levels);
    for (const c of this.chips) {
      show(c.el, levels.has(c.type));
      const { name, about } = RESOURCES[c.type];
      const more = income[c.type] ? ` You get ${full(income[c.type])} every ${interval} seconds.` : '';
      const title = `${name}: ${about}${more}`;
      if (c.el.title !== title) c.el.title = title;
    }
    show(this.line, Object.keys(income).length > 0);
  }

  /** The ring around it fills. Is it full, then a tap brings the next one. */
  #showLevel({ due, level, need, on, xp }) {
    show(this.level, on && this.game.tutorial.done);
    this.level.classList.toggle('calls', due && !this.game.guide.goal);
    const part = `${Math.floor(100 * Math.min(1, xp / need))}%`, title = `Level ${level}, ${part}`;
    if (this.level.title === title) return;
    this.level.title = this.level.ariaLabel = title;
    this.level.style.setProperty('--xp', part);
    setText(this.badge, String(level));
  }

  update(dt) {
    const { app, game } = this;
    for (const c of this.chips) {
      const now = game.resources[c.type];
      if (c.shown !== now) {
        c.shown = app.panels.name ? now : closer(c.shown, now, dt);
        setText(c.value, short(Math.round(c.shown)));
      }
      if (c.change) this.#cover(c);
    }
    const part = Math.min(1, game.incomeTimer / game.econ.income.interval).toFixed(2);
    if (part !== this.part) this.line.style.transform = `scaleX(${this.part = part})`;
  }

  /** A change covers the amount for a moment. */
  #cover(chip) {
    const { change, delta, el, value } = chip;
    delta?.remove();
    const text = `${change > 0 ? '+' : '−'}${short(Math.abs(change))}`;
    chip.delta = h(`span.delta${change < 0 ? '.minus' : ''}`, { onanimationend: (e) => e.target.remove() }, text);
    el.append(chip.delta);
    for (const fading of value.getAnimations()) fading.currentTime = 0; // the amount makes room again
    chip.change = 0;
  }
}

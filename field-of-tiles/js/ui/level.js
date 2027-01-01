/** Your level, in a corner of its own: a tile with a ring that fills. Is it full, then the next level comes. */
import { h, bounce, setText, show } from './dom.js';
import { badge } from './parts.js';

export class Level {
  constructor(app) {
    this.badge = badge(1);
    const open = () => (this.game.levels.due ? app.news.levelUp() : app.panels.toggle('level'));
    this.el = h('button.corner', { type: 'button', onclick: open }, h('i.ring'), this.badge);
  }

  attach(game) {
    this.game = game;
    game.on('xp', () => bounce(this.el, 1.15));
  }

  refresh() {
    const { levels: { due, level, need, on, xp }, tutorial } = this.game;
    show(this.el, on && tutorial.done);
    this.el.classList.toggle('calls', due);
    const part = `${Math.floor(100 * Math.min(1, xp / need))}%`, title = `Level ${level}, ${part}`;
    if (this.el.title === title) return;
    this.el.title = this.el.ariaLabel = title;
    this.el.style.setProperty('--xp', part);
    setText(this.badge, String(level));
  }
}

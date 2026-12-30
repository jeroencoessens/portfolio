/** The sheet that every menu opens in: at the side, on a phone from below. */
import { h, button } from './dom.js';
import { animals } from './menus/animals.js';
import { board } from './menus/board.js';
import { build } from './menus/build.js';
import { data } from './menus/data.js';
import { done } from './menus/done.js';
import { friend } from './menus/friend.js';
import { help } from './menus/help.js';
import { info } from './menus/info.js';
import { lab } from './menus/lab.js';
import { menu } from './menus/menu.js';
import { settings } from './menus/settings.js';
import { shop } from './menus/shop.js';
import { supporter } from './menus/supporter.js';
import { talk } from './menus/talk.js';
import { today } from './menus/today.js';
import { travel } from './menus/travel.js';

/** Each one is a function (app, options) that returns a Menu. */
const MENUS = {
  animals, board, build, data, done, friend, help, info, lab, menu, settings, shop, supporter, talk, today, travel,
};

/**
 * @typedef {object} Menu
 * @property {string} title
 * @property {any} [place] small, next to the title
 * @property {string} [about] a line under the title
 * @property {any} body
 * @property {boolean} [wide]
 * @property {boolean} [brief] a small pop-up, which closes when you play on
 * @property {boolean} [pauses]
 * @property {{menu:string}} [from] the menu to go back to, with its options
 * @property {(el:HTMLElement) => void} [opened]
 * @property {(dt:number) => void} [update] called every frame
 * @property {() => void} [closed]
 */

export class Panels {
  constructor(app) {
    this.app = app;
    this.el = this.name = this.content = null;
    this.size = new ResizeObserver(() => app.layout.update()); // on a phone it grows with what you unfold
  }

  /** @param {string} name a key of MENUS @param {object} [options] what it should show, and `from` to go back to */
  open(name, options = {}) {
    const { app } = this;
    if (!this.name) this.returnTo = document.activeElement;
    this.close({ keepFocus: true });
    const content = MENUS[name](app, options);
    const from = options.from ?? content.from;
    const title = h('h2', { tabindex: '-1' }, content.title, content.place && h('small', {}, content.place));
    this.name = name;
    this.content = content;
    this.el = h(
      `section.sheet${content.wide ? '.wide' : ''}${content.brief ? '.brief' : ''}`,
      { 'aria-label': content.title },
      h(
        'header',
        {},
        from && button('', {
          tone: 'plain',
          icon: 'back',
          'aria-label': 'Back',
          onclick: () => this.open(from.menu, from),
        }),
        title,
        button('', { tone: 'plain', icon: 'close', 'aria-label': 'Close', onclick: () => this.close() }),
        content.about && h('p', {}, content.about),
      ),
      h('div.scroll', {}, content.body),
    );
    app.root.append(this.el);
    title.focus({ preventScroll: true });
    app.layout.update();
    this.size.observe(this.el);
    content.opened?.(this.el);
  }

  close({ keepFocus = false } = {}) {
    if (!this.el) return;
    const { content } = this;
    this.size.disconnect();
    this.el.remove();
    this.el = this.name = this.content = null;
    this.app.layout.update();
    content.closed?.();
    if (!keepFocus && this.returnTo?.isConnected) this.returnTo.focus({ preventScroll: true });
  }

  toggle(name, options) {
    if (this.name === name) this.close();
    else this.open(name, options);
  }

  update(dt) {
    this.content?.update?.(dt);
  }
}

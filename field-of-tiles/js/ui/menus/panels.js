/** The sheet that every menu opens in: at the side, on a phone from below. */
import { h, plainButton } from '../kit/dom.js';
import { why } from '../kit/parts.js';
import { pullDown } from './swipe.js';
import { activism } from './activism.js';
import { animal } from './animal.js';
import { animals } from './animals.js';
import { build } from './build/build.js';
import { data } from './data/data.js';
import { done } from './done.js';
import { friend } from './friend.js';
import { help } from './help.js';
import { info } from './info.js';
import { lab } from './lab/lab.js';
import { level } from './level.js';
import { levelup } from './levelup.js';
import { menu } from './menu.js';
import { question } from './question.js';
import { region } from './region.js';
import { settings } from './settings.js';
import { shop } from './shop.js';
import { star } from './star.js';
import { supporter } from './supporter.js';
import { talk } from './talk.js';
import { today } from './today.js';
import { travel } from './travel.js';

/** Each one is a function (app, options) that returns a Menu. */
const MENUS = {
  activism, animal, animals, build, data, done, friend, help, info, lab, level, levelup, menu, question, region,
  settings, shop, star, supporter, talk, today, travel,
};

/**
 * @typedef {object} Menu
 * @property {string} title
 * @property {any} [place] small, next to the title
 * @property {any} [note] a line under the title
 * @property {string} [about] what this menu is for, behind a question mark
 * @property {any} body
 * @property {any} [foot] what you do here most: always in the same place, under your thumb
 * @property {boolean} [wide]
 * @property {boolean} [brief] a small pop-up, which closes when you play on
 * @property {Element} [crown] instead of the title: it opens in the middle, and only its own button closes it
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
    const [ask, about] = content.about ? why(content.about) : [];
    this.name = name;
    this.content = content;
    this.el = h(
      `section.sheet${['wide', 'brief', 'crown'].filter((key) => content[key]).map((key) => `.${key}`).join('')}`,
      { 'aria-label': content.title },
      content.crown ?? h(
        'header',
        {},
        from && plainButton('back', 'Back', () => this.open(from.menu, from)),
        title,
        ask,
        plainButton('close', 'Close', () => this.close()),
        content.note && h('p', {}, content.note),
        about,
      ),
      h('div.scroll', {}, content.body),
      content.foot && h('footer', {}, content.foot),
    );
    app.root.append(this.el);
    if (!content.crown && !app.layout.wide) pullDown(this.el.firstChild, this.el, () => this.close());
    (content.crown ? this.el.querySelector('footer .btn') : title).focus({ preventScroll: true });
    app.layout.update();
    this.size.observe(this.el);
    this.el.querySelector('.calls')?.scrollIntoView({ block: 'nearest' });
    content.opened?.(this.el);
    app.game.emit('opened', { menu: name });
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

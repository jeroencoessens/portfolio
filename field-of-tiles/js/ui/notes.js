/** Short messages under the resources. You see one at a time: first a message, then a hint. */
import { h, animate, button } from './dom.js';
import { icon } from './icons.js';

export class Notes {
  constructor(app) {
    this.app = app;
    this.el = h('div.notes', { 'aria-live': 'polite' });
    this.message = this.hint = null; // { el, left, over? }
  }

  attach() {
    this.clear();
  }
  clear() {
    this.message = this.hint = null;
    this.el.replaceChildren();
  }

  /** @param {{seconds?:number, icon?:string, action?:{label:string, go:() => void}}} o */
  say(content, { seconds = 5, icon: sign = 'check', action } = {}) {
    const el = h(
      'div.bar.note',
      {},
      icon(sign),
      h('span', {}, content),
      action && button(action.label, {
        tone: 'quiet',
        onclick: () => {
          this.drop('message');
          action.go();
        },
      }),
    );
    this.#put('message', { el, left: seconds });
  }

  /**
   * Only the title of a hint, so the world stays in view.
   * @param {() => void} read shows the rest @param {() => void} missed nobody asked for it in time
   */
  tip(title, read, missed, seconds = 6) {
    const open = () => {
      this.drop('hint');
      read();
    };
    const el = h(
      'div.bar.note.tip',
      {},
      icon('help'),
      h('button', { type: 'button', onclick: open }, h('span', {}, title), h('em', {}, 'More')),
      button('', { tone: 'plain', icon: 'close', 'aria-label': 'Close this hint', onclick: () => this.#toHelp(el) }),
    );
    this.#put('hint', { el, left: seconds, over: () => {
      this.#toHelp(el);
      missed();
    } });
  }

  /** @param {'message'|'hint'} kind */
  drop(kind) {
    this[kind]?.el.remove();
    this[kind] = null;
  }

  #put(kind, note) {
    this.drop(kind);
    this[kind] = note;
    if (kind === 'message') this.el.prepend(note.el);
    else this.el.append(note.el);
  }

  /** The hint moves to the button that has the help menu, so you see where to find it again. */
  #toHelp(el) {
    const { tools, el: hud } = this.app.hud;
    const from = el.getBoundingClientRect(), to = tools.menu.el.getBoundingClientRect();
    const copy = el.cloneNode(true);
    this.drop('hint');
    copy.inert = true;
    copy.classList.add('leaving');
    for (const side of ['left', 'top', 'width']) copy.style[side] = `${from[side]}px`;
    hud.append(copy);
    const x = to.left + to.width / 2 - from.left - from.width / 2;
    const y = to.top + to.height / 2 - from.top - from.height / 2;
    const away = { transform: `translate(${x}px, ${y}px) scale(.12)`, opacity: 0.6 };
    animate(copy, [{ transform: 'none', opacity: 1, easing: 'ease-in' }, away], 480, () => {
      copy.remove();
      tools.bounce('menu');
    });
  }

  /** Behind a menu and on the globe they wait. */
  update(dt) {
    const { panels, globe } = this.app;
    const note = this.message ?? this.hint;
    if (!note || panels.name || globe.open || (note.left -= dt) > 0) return;
    if (note.over) note.over();
    else this.drop('message');
  }
}

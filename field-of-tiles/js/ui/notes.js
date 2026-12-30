/** Short messages under the resources. You see one at a time: first the messages, then a hint. */
import { h, animate, button } from './dom.js';
import { icon } from './icons.js';

const ENOUGH = 2.5; // seconds to read a message when others wait
const WAITING = 2; // more is too much to read

export class Notes {
  constructor(app) {
    this.app = app;
    this.el = h('div.notes', { 'aria-live': 'polite' });
    this.clear();
  }

  attach() {
    this.clear();
  }
  clear() {
    this.message = this.hint = null; // { el, left, spare?, over? }
    this.queue = [];
    this.el.replaceChildren();
  }

  /**
   * @param {object} o
   * @param {string|Element} [o.icon] or a picture
   * @param {boolean} [o.now] an answer to what the player did: it does not wait
   * @param {boolean} [o.minor] a menu shows it too: only when there is nothing else to say
   * @param {{label:string, go:() => void}} [o.action]
   */
  say(content, { seconds = 5, icon: sign = 'check', now = false, minor = false, action } = {}) {
    if (minor && this.message) return;
    const el = h(
      'div.bar.note',
      {},
      typeof sign === 'string' ? icon(sign) : sign,
      h('span', {}, content),
      action && button(action.label, {
        tone: 'quiet',
        onclick: () => {
          this.drop('message');
          action.go();
        },
      }),
    );
    const note = { el, left: seconds, spare: action ? 0 : seconds - ENOUGH };
    if (now || !this.message) return this.#put('message', note);
    this.queue.push(note);
    if (this.queue.length > WAITING) this.queue.shift();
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
      h('button', { type: 'button', onclick: open }, h('span', {}, title), icon('next')),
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
    if (kind === 'message' && this.queue.length) this.#put('message', this.queue.shift());
  }

  #put(kind, note) {
    this[kind]?.el.remove();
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
    if (!note || panels.name || globe.open) return;
    note.left -= dt;
    if (note.left > (this.queue.length ? note.spare : 0)) return;
    if (note.over) note.over();
    else this.drop('message');
  }
}

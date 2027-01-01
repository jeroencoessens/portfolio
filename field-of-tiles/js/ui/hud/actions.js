/** What you can do right here: a status line, and the buttons underneath. */
import { h, setText, show } from '../kit/dom.js';
import { icon } from '../kit/icons.js';
import { amount, fill, marks, setAmounts, setMarks, tool } from '../kit/parts.js';
import { situation } from './situation.js';

/** What a button looks like. */
const look = ({ id, label, icon: name, tone, main, change, disabled, pulse }) =>
  [id, label, name, tone, main, change?.type, change?.n, disabled, pulse].join();

export class Actions {
  constructor(app) {
    this.app = app;
    this.text = h('span');
    this.marks = marks();
    this.gain = h('span');
    this.status = h('div.bar.status', {}, icon('lock'), this.text, this.marks, this.gain);
    this.row = h('div.buttons');
    this.el = h('div.actions', {}, this.status, this.row);
    /** Another way to do the same, in the corner. */
    this.other = h('div.other');
    this.list = [];
  }

  attach(game) {
    this.game = game;
    this.drawn = new Map(); // element -> what it shows
  }

  /** The button that the main key presses. */
  get main() {
    return this.list.find((b) => b.main);
  }
  has(id) {
    return this.list.some((b) => b.id === id);
  }

  update() {
    const { game, app: { panels, walker } } = this;
    const { buttons, other, status } = situation(game, walker);
    this.list = panels.name === 'talk' ? buttons.filter((b) => b.id !== 'talk') : buttons;
    this.#showButtons();
    this.#draw(this.other, other ? [[look(other), () => this.#large(other)]] : []);
    this.#showStatus(status);
  }

  /** One large button for the most important thing. The rest are tools next to it. */
  #showButtons() {
    const { list, main } = this, others = list.filter((b) => b !== main);
    const tools = () => h('div.tools', {}, others.map((b) => tool(b.icon, b.label, this.#props(b))));
    this.#draw(this.row, [
      main && [look(main), () => this.#large(main)],
      others.length > 0 && [others.map(look).join('|'), tools],
    ].filter(Boolean));
    if (main?.note) setText(this.row.querySelector('small'), main.note);
    if (main?.disabled) fill(this.row.firstChild, main.part);
  }
  /**
   * Only what looks different is made again.
   * @param {[string, () => Element][]} parts how each of them looks, and how to make it
   */
  #draw(el, parts) {
    const { children } = el, drawn = this.drawn.get(el);
    parts.forEach(([now, make], i) => {
      if (now === drawn?.[i]) return;
      if (children[i]) children[i].replaceWith(make());
      else el.append(make());
    });
    while (children.length > parts.length) el.lastChild.remove();
    this.drawn.set(el, parts.map(([now]) => now));
  }
  #props({ id, label, key, disabled }) {
    return { title: key && `${label} (${key})`, disabled, onclick: () => this.app.act(id) };
  }
  #large(b) {
    return h(
      `button.btn.${b.tone}${b.pulse ? '.pulse' : ''}`,
      this.#props(b),
      icon(b.icon),
      h('span', {}, b.label, b.change && amount(b.change.type, b.change.n, { sign: true })),
      b.note && h('small'),
      h('kbd', { 'aria-hidden': 'true' }, b.main ? 'E' : b.key),
    );
  }

  #showStatus(status) {
    show(this.status, Boolean(status));
    if (!status) return;
    const { text = '', blocked, done, total, gain } = status;
    this.status.classList.toggle('blocked', Boolean(blocked));
    setText(this.text, text);
    show(this.text, Boolean(text));
    show(this.marks, Boolean(total));
    if (total) setMarks(this.marks, total, done);
    setAmounts(this.gain, gain ? { [gain.type]: gain.n } : {}, { sign: true });
  }
}

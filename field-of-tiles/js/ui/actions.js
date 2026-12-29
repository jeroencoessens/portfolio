/** What you can do right here: a status line, and the buttons underneath. */
import { h, setText, show } from './dom.js';
import { icon } from './icons.js';
import { amount, marks, meter, setMarks, setMeter, tool } from './parts.js';
import { situation } from './situation.js';

export class Actions {
  constructor(app) {
    this.app = app;
    this.text = h('span');
    this.meter = meter();
    this.marks = marks();
    this.gain = h('span');
    this.status = h('div.bar.status', {}, this.text, this.meter, this.marks, this.gain);
    this.row = h('div.buttons');
    this.el = h('div.actions', {}, this.status, this.row);
    this.list = [];
  }

  attach(game) {
    this.game = game;
    this.drawn = this.gained = null;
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
    const { buttons, status } = situation(game, walker);
    this.list = panels.name === 'talk' ? buttons.filter((b) => b.id !== 'talk') : buttons;
    this.#showButtons();
    this.#showStatus(status);
    this.growing = status?.partner; // its label in the world would say the same
  }

  /** One large button for the most important thing. The rest are tools next to it. */
  #showButtons() {
    const look = this.list.map((b) => [b.id, b.label, b.main, b.cost?.n, b.disabled, b.pulse].join()).join('|');
    if (look !== this.drawn) {
      this.drawn = look;
      const others = this.list.filter((b) => !b.main);
      this.row.replaceChildren(...[
        this.main && this.#large(this.main),
        others.length > 0 && h('div.tools', {}, others.map((b) => tool(b.icon, b.label, this.#props(b)))),
      ].filter(Boolean));
    }
    if (this.main?.note) setText(this.row.querySelector('small'), this.main.note);
  }
  #props({ id, label, key, disabled }) {
    return { title: key && `${label} (${key})`, disabled, onclick: () => this.app.act(id) };
  }
  #large(b) {
    return h(
      `button.btn.${b.tone}${b.pulse ? '.pulse' : ''}`,
      { type: 'button', ...this.#props(b) },
      icon(b.icon),
      h('span', {}, b.label),
      b.cost && amount(b.cost.type, b.cost.n, { sign: true }),
      b.note && h('small'),
      h('kbd', { 'aria-hidden': 'true' }, 'E'),
    );
  }

  #showStatus(status) {
    show(this.status, Boolean(status));
    if (!status) return;
    const { text, blocked, value, total, steps, gain } = status;
    this.status.classList.toggle('blocked', Boolean(blocked));
    setText(this.text, text);
    show(this.meter, Boolean(total) && !steps);
    show(this.marks, Boolean(steps));
    if (steps) setMarks(this.marks, total, value);
    else if (total) setMeter(this.meter, value / total);
    const gained = gain ? `${gain.type}${gain.n}` : '';
    if (gained === this.gained) return;
    this.gained = gained;
    this.gain.replaceChildren(...(gain ? [amount(gain.type, gain.n, { sign: true })] : []));
  }
}

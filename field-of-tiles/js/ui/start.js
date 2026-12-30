/** The title screen: your planets, or a new one. The planet behind it is the real one, with your progress. */
import { h, button } from './dom.js';
import { forgets } from './browser.js';
import { duration, full, plural } from './format.js';
import { icon } from './icons.js';
import { link, marked, soft, toggle } from './parts.js';
import { Setup } from './setup.js';
import { cityNear } from '../sim/atlas.js';
import { SLOTS } from '../sim/save.js';
import { GAME_QUESTION, GAME_TITLE, START } from '../config/content.js';
import { differences } from '../config/economy.js';
import { SOURCES } from '../config/facts.js';

const slots = Array.from({ length: SLOTS }, (_, i) => i);

export class Start {
  constructor(app) {
    this.app = app;
    this.el = h('section.start', { 'aria-label': GAME_TITLE });
    this.shade = h('div.shade'); // behind the menu when you zoom in, so it stays easy to read
    /** @type {Setup|null} while you choose where to begin. A tap on the globe is for this menu then. */
    this.setup = null;
  }

  get choosing() {
    return Boolean(this.setup);
  }
  /** Where the menu begins when it is below the globe, in pixels from the top. */
  get top() {
    return this.el.firstElementChild?.offsetTop ?? 0;
  }

  /** @param {boolean} first nothing is saved yet */
  show(first) {
    this.app.root.append(this.shade, this.el);
    if (first) this.#begin(0, { first });
    else this.#planets();
  }
  hide() {
    this.setup = null;
    this.shade.remove();
    this.el.remove();
    this.app.layout.update();
  }

  update() {
    const dark = Math.min(1, (this.app.view.rig.closerNow - 1) * 2.5).toFixed(1);
    if (dark !== this.dark) this.shade.style.opacity = this.dark = dark;
  }

  // ── Where to begin ────────────────────────────────────────────────────

  /** @param {{first?:boolean, city?:{lat:number, lon:number}}} o */
  #begin(slot, { first = false, city } = {}) {
    const { app } = this;
    const setup = this.setup = new Setup(app, { slot, city, back: first ? null : () => app.toMenu() });
    app.globe.compare(false); // and the globe stands still
    const draw = () => this.#draw(...(first ? [title(), setup.el, this.#numbers(draw), notes(true)] : [setup.el]));
    draw();
    setup.preview();
    if (!first) setup.go.focus();
  }
  /** You looked around and tapped a city: begin there, on a new planet. */
  from(city) {
    const free = slots.find((i) => !this.app.store.read(i));
    if (free === undefined) this.#planets(`Your three planets are all in use. Delete one to begin in ${city.name}.`);
    else this.#begin(free, { city });
  }
  choose(place) {
    this.setup.choose(place);
  }
  tap(x, y) {
    this.setup?.tap(x, y);
  }

  // ── Your planets ──────────────────────────────────────────────────────

  /** @param {string} [message] */
  #planets(message) {
    const { globe, game, pins, store } = this.app;
    const saves = slots.map((i) => store.read(i));
    const played = saves.map((save) => (save ? save.savedAt ?? -1 : 0));
    const main = played.indexOf(Math.max(...played)); // the last one you played, or an empty one
    const free = saves.findIndex((save) => !save);
    this.setup = null;
    pins.attach(game);
    globe.compare(globe.comparing); // it turns again
    this.#draw(
      title(),
      message && h('p.card.small', { role: 'status' }, message),
      saves.map((save, i) => save && this.#slot(save, i, i === main)),
      free >= 0 && this.#fresh(free, free === main),
      this.#numbers(() => this.#planets()),
      toggle('Show all farmland together', globe.comparing, (on) => globe.compare(on)),
      notes(!saves.some(Boolean)),
    );
  }

  #fresh(i, main) {
    return h('div.slot', {}, row('plus', 'New adventure', { main, onclick: () => this.#begin(i) }));
  }
  /** Named after the place where it began. */
  #slot({ data }, i, main) {
    if (!data) return h('div.slot', {}, row('lock', 'Unreadable save', { disabled: true }), this.#bin(i));
    const { name } = cityNear(data.start ?? START);
    const props = { main, 'aria-label': `Resume ${name}`, onclick: () => this.app.resume(i) };
    const progress = [marked('liberate', full(data.freed)), marked('clock', duration(data.playTime))];
    return h('div.slot', {}, row('play', name, props, progress), this.#bin(i));
  }

  /** Deleting asks first. */
  #bin(slot) {
    const remove = () => {
      this.app.store.remove(slot);
      this.#planets();
    };
    const ask = ({ currentTarget }) => {
      const keep = button('Keep it', { onclick: () => this.#planets() });
      currentTarget.parentElement.replaceChildren(
        button('Delete for good', { tone: 'danger', onclick: remove }),
        keep,
      );
      keep.focus();
    };
    const name = `Delete the game in slot ${slot + 1}`;
    return button('', { icon: 'trash', tone: 'plain', 'aria-label': name, onclick: ask });
  }

  // ── Around it ─────────────────────────────────────────────────────────

  #draw(...parts) {
    this.el.replaceChildren(...parts.flat().filter(Boolean));
    this.shade.style.setProperty('--from', `${this.top}px`);
    this.app.layout.update();
  }

  /** You play with other numbers than the standard ones, from a link or your own. */
  #numbers(redraw) {
    const { app } = this;
    const { economy, ownEconomy } = app.settings;
    const count = economy ? differences(economy) : 0;
    if (!count && !ownEconomy) return null;
    const use = (label, changes) => button(label, { onclick() {
      app.useEconomy(changes);
      redraw();
    } });
    const what = count ? plural(count, 'changed number') : 'the standard numbers';
    return h(
      'div.card',
      {},
      h('p.small', {}, `${app.fromLink ? 'This link carries' : 'You are playing with'} ${what}.`),
      h(
        'div.row',
        {},
        ownEconomy && use('Back to my own numbers', ownEconomy),
        count > 0 && use('Use the standard numbers'),
      ),
    );
  }
}

const row = (sign, text, { main, ...props }, small) => h(
  `button.btn.main${main ? '.go' : ''}`,
  { type: 'button', ...props },
  icon(sign),
  text,
  small && h('small', {}, small),
);

const title = () => [h('h1', {}, GAME_TITLE), h('p.question', {}, GAME_QUESTION)];

/** @param {boolean} nothing is saved yet */
const notes = (nothing) => [
  nothing && forgets() &&
    soft('This browser forgets a planet after a week without a visit. On your home screen it stays.'),
  soft(
    'Red is land used for farmed animals. ',
    h('span.extra', {}, link(SOURCES.land.url, 'Our World in Data')),
  ),
];

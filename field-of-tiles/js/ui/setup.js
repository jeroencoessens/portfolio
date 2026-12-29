/** Where to begin on a new planet, and for who wants it the size and the seed. */
import { h, button, setText, show } from './dom.js';
import { full, plural } from './format.js';
import { choice, soft } from './parts.js';
import { picture } from './pictures.js';
import { cityFor } from '../sim/atlas.js';
import { seedFromText } from '../sim/rng.js';
import { CITIES, PLANET_SIZES, REGIONS } from '../config/content.js';

const DEFAULT_SIZE = 90;

export class Setup {
  /**
   * @param {{slot:number, city?:{lat:number, lon:number}, back:(() => void)|null}} o
   *   the city to start with, otherwise the one closest to you
   */
  constructor(app, { slot, city: { lat, lon } = cityFor(), back }) {
    const link = app.fromLink ?? {};
    this.app = app;
    this.planet = { divisions: link.divisions ?? DEFAULT_SIZE, seed: 0, start: { lat, lon } };
    this.random = Math.floor(Math.random() * 1e9);
    this.face = h('img', { alt: '' });
    this.where = h('b');
    this.region = h('span.extra');
    this.meet = h('span');
    this.city = this.#cities();
    this.options = this.#options(link);
    this.go = button('Start', { tone: 'go', icon: 'play', onclick: () => app.begin(slot, this.planet) });
    this.el = h(
      'div.card',
      {},
      h('div', {}, h('h2', {}, 'Where will you begin?'), soft('Tap the planet, or choose a city.')),
      this.city,
      h('div.item', { role: 'status' }, this.face, h('div', {}, this.where, soft(this.region, this.meet))),
      this.options,
      h('div.row', {}, this.go, back && button('Back', { onclick: back }), this.#more()),
    );
  }

  #cities() {
    const all = Object.values(CITIES).flat();
    const pick = ({ target }) => {
      const city = all.find((c) => c.name === target.value);
      if (city) this.choose(city);
    };
    return h(
      'select',
      { 'aria-label': 'Begin near a big city', onchange: pick },
      h('option', { value: '' }, 'Choose a city'),
      REGIONS.filter((r) => r.id in CITIES).map(({ id, name }) =>
        h('optgroup', { label: name }, CITIES[id].map((c) => h('option', { value: c.name }, c.name)))),
    );
  }

  #options({ seed, divisions }) {
    const { planet } = this;
    const sizes = PLANET_SIZES.map((p) => ({ id: p.divisions, name: p.name }));
    if (!sizes.some((s) => s.id === planet.divisions)) sizes.push({ id: planet.divisions, name: 'Shared' });
    this.tiles = soft('');
    this.seed = h('input', {
      type: 'text', id: 'seed', placeholder: 'Random', maxlength: '40', autocomplete: 'off',
      value: String(seed ?? ''),
      onchange: () => this.preview(),
    });
    const resize = (id) => {
      planet.divisions = id;
      this.preview();
    };
    return h(
      'div.options',
      { hidden: seed === undefined && divisions === undefined },
      h('div', {}, h('span', {}, 'Planet size'), choice('Planet size', sizes, planet.divisions, resize), this.tiles),
      h(
        'div',
        {},
        h('label', { for: 'seed' }, 'Seed (optional)'),
        this.seed,
        soft('The same word or number always gives the same planet.'),
      ),
    );
  }

  /** The button that shows the options. */
  #more() {
    const { app: { layout }, options } = this;
    const label = 'Planet size and seed';
    const say = () => el.setAttribute('aria-expanded', String(!options.hidden));
    const el = button('', { icon: 'settings', tone: 'plain', title: label, 'aria-label': label, onclick() {
      show(options, options.hidden);
      say();
      layout.update();
    } });
    say();
    return el;
  }

  /** Make the planet, so you see the one you will play on. */
  preview() {
    const text = this.seed.value.trim();
    this.planet.seed = text ? seedFromText(text) : this.random;
    this.app.loadPlanet(this.planet);
    this.#describe();
  }

  /** Begin near this place. */
  choose({ lat, lon }) {
    this.planet.start = { lat, lon };
    this.app.startAt(this.planet.start);
    this.#describe();
  }
  tap(x, y) {
    const { sphere, view } = this.app;
    const tile = view.pick(x, y);
    if (tile < 0) return;
    const [lat, lon] = sphere.latLon(tile).map((degrees) => Math.round(degrees * 100) / 100);
    this.choose({ lat, lon });
  }

  /** Say where you will be, and turn the globe to it. */
  #describe() {
    const { app, planet: { start } } = this;
    const { game, layout, pins, sphere, view, world: { counts } } = app;
    const { atlas, talks, tutorial: { home }, wildlife } = game;
    const { name, look } = talks.next(); // you meet them right after the tutorial
    this.city.value = atlas.cities.find((c) => c.lat === start.lat && c.lon === start.lon)?.name ?? '';
    const face = picture('person', look);
    this.face.replaceWith(face);
    this.face = face;
    setText(this.where, atlas.where(home));
    setText(this.region, `${wildlife.regionOf(home).region.name}. `);
    setText(this.meet, `You will meet ${name}.`);
    setText(this.tiles, `${plural(counts.tiles, 'tile')}, ${full(counts.farms)} of them farms`);
    pins.attach(game);
    layout.update(); // the text may need another line
    view.rig.face(...sphere.latLon(home));
  }
}

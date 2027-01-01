/** Where to begin on a new planet, and for who wants it the size and the seed. */
import { h, button, setText, show } from '../kit/dom.js';
import { full, plural } from '../kit/format.js';
import { choice, iconButton, soft } from '../kit/parts.js';
import { picture } from '../kit/pictures.js';
import { seedFromText } from '../../sim/planet/rng.js';
import { CITIES, PLANET_SIZES, START } from '../../config/cities.js';
import { REGIONS } from '../../config/regions.js';

const DEFAULT_SIZE = 90;

export class Setup {
  /**
   * @param {{slot:number, city?:{lat:number, lon:number}, back:(() => void)|null}} o
   *   the city to start with
   */
  constructor(app, { slot, city: { lat, lon } = START, back }) {
    const link = app.fromLink ?? {};
    this.app = app;
    this.planet = { divisions: link.divisions ?? DEFAULT_SIZE, seed: 0, start: { lat, lon } };
    this.random = Math.floor(Math.random() * 1e9);
    this.face = h('img', { alt: '' });
    this.meet = h('b');
    this.where = soft('');
    this.city = this.#cities();
    this.options = this.#options(link);
    this.go = button('Start', { tone: 'go', icon: 'play', onclick: () => app.begin(slot, this.planet) });
    this.el = h(
      'div.card',
      {},
      h('div', {}, h('h2', {}, 'Where will you begin?'), soft('Tap the planet, or choose a city.')),
      this.city,
      h('div.item', { role: 'status' }, this.face, h('div', {}, this.meet, this.where)),
      this.options,
      h('div.row', {}, back && iconButton('back', 'Back', { onclick: back }), this.go, this.#more()),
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
      REGIONS.filter((r) => r.id in CITIES).map(({ id, name }) => {
        const starts = CITIES[id].filter((c) => c.start);
        return h('optgroup', { label: name }, starts.map((c) => h('option', { value: c.name }, c.name)));
      }),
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
    const el = iconButton('settings', label, { tone: 'plain', onclick() {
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
    const { game, layout, pins, sphere, view } = app;
    const { atlas, talks, tutorial: { home }, wildlife } = game;
    const { name, look } = talks.next(); // you meet them right after the tutorial
    const city = atlas.cities.find((c) => c.lat === start.lat && c.lon === start.lon);
    this.city.value = city?.name ?? '';
    const face = picture('person', look);
    this.face.replaceWith(face);
    this.face = face;
    setText(this.meet, `You will meet ${name}`);
    setText(this.where, city ? wildlife.regionOf(home).region.name : atlas.where(home));
    setText(this.tiles, `${plural(sphere.count, 'tile')}, ${full(game.totalFarms)} of them farms`);
    pins.attach(game);
    layout.update(); // the text may need another line
    view.rig.face(...sphere.latLon(home));
  }
}

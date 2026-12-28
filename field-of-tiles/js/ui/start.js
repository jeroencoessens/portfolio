/** Title screen: your saved planets, or the planet itself, where you tap the place to begin. The planet behind it is the real one, including your progress. */
import { h, button, clock, full, plural, forgets, setText } from './dom.js';
import { icon } from './icons.js';
import { picture } from './pictures.js';
import { SLOTS } from '../sim/save.js';
import { seedFromText } from '../sim/rng.js';
import { cityFor } from '../sim/atlas.js';
import { CITIES, GAME_QUESTION, GAME_TITLE, PLANET_SIZES, REGIONS } from '../config/content.js';
import { SOURCES } from '../config/facts.js';
import { differences } from '../config/economy.js';

const DEFAULT_SIZE = 90;

export class Start {
  constructor(app) {
    this.app = app;
    this.el = h('section.start', { 'aria-label': GAME_TITLE });
    this.shade = h('div.shade'); // behind the menu when you zoom in, so it stays easy to read
    /** True while you choose where to begin. Then a tap on the globe is for this menu. */
    this.choosing = false;
  }

  /** @param {boolean} first nothing is saved yet */
  show(first) {
    this.app.root.append(this.shade, this.el);
    if (first) this.#setup(0, true);
    else this.#slots();
  }
  hide() {
    this.choosing = false;
    this.shade.remove();
    this.el.remove();
    this.app.layout();
  }
  /** Where the menu begins when it is below the globe, in pixels from the top. */
  get top() {
    return this.el.firstElementChild?.offsetTop ?? 0;
  }
  /** Called every frame. */
  update() {
    const dark = Math.min(1, Math.round((this.app.view.rig.closerNow - 1) * 25) / 10);
    if (dark !== this.dark) this.shade.style.opacity = this.dark = dark;
  }

  // ── Your planets ──────────────────────────────────────────────────────

  /** @param {string} [message] */
  #slots(message) {
    const { app } = this;
    this.choosing = false;
    app.pins.attach(app.game);
    app.compare(app.view.compareWanted > 0.5); // the globe turns again
    const slots = Array.from({ length: SLOTS }, (_, i) => {
      const save = app.store.read(i);
      if (!save) return h('div.slot', { style: { 'grid-template-columns': '1fr' } }, h('button.btn.main.empty', { type: 'button', onclick: () => this.#setup(i) }, icon('plus'), 'New adventure', h('small', {}, 'Empty slot')));
      if (save.broken) return h('div.slot', {}, h('button.btn.main.empty', { type: 'button', disabled: true }, icon('lock'), 'Unreadable save', h('small', {}, 'Made by another version')), this.#bin(i));
      const { freed, playTime, divisions } = save.data;
      const size = PLANET_SIZES.find((p) => p.divisions === divisions)?.name ?? 'Custom';
      return h('div.slot', {}, h('button.btn.main', { type: 'button', onclick: () => app.resume(i) }, icon('play'), `Resume: ${plural(freed, 'tile')} freed`, h('small', {}, `${size} planet, ${clock(playTime)} played`)), this.#bin(i));
    });
    const together = h('input', { type: 'checkbox', checked: app.view.compareWanted > 0.5, onchange: (e) => app.compare(e.target.checked) });
    this.#draw(...this.#title(), message && h('p.card.small', { role: 'status' }, message), ...slots, this.#numbers(() => this.#slots()),
      h('label.check', {}, h('span', {}, 'Show all farmland together'), together),
      ...this.#notes(!slots.some((s) => s.querySelector('.bin'))));
  }

  /** You looked around and tapped a city: begin there, on a new planet. */
  from(city) {
    const { store } = this.app;
    const slot = Array.from({ length: SLOTS }, (_, i) => i).find((i) => !store.read(i));
    if (slot === undefined) this.#slots(`Your three planets are all in use. Delete one to begin in ${city.name}.`);
    else this.#setup(slot, false, city);
  }

  #draw(...parts) {
    this.el.replaceChildren(...parts.filter(Boolean));
    this.shade.style.setProperty('--top', `${this.top}px`);
    this.app.layout();
  }
  #title() {
    return [h('h1', {}, GAME_TITLE), h('p.question', {}, GAME_QUESTION)];
  }
  /** You play with other numbers than the standard ones, from a link or your own. */
  #numbers(redraw) {
    const { app } = this;
    const { economy, ownEconomy } = app.settings;
    const count = economy ? differences(economy) : 0;
    const use = (label, changes) => button(label, { onclick: () => { app.useEconomy(changes); redraw(); } });
    return (count > 0 || ownEconomy) && h('div.card', { style: { padding: '12px 14px' } }, h('p.small', {}, `${app.fromLink ? 'This link carries' : 'You are playing with'} ${count ? plural(count, 'changed number') : 'the standard numbers'}.`),
      h('div.row', {}, ownEconomy && use('Back to my own numbers', ownEconomy), count > 0 && use('Use the standard numbers')));
  }
  #notes(nothing) {
    return [
      forgets() && nothing && h('p.small.soft', {}, 'This browser forgets a planet after a week without a visit. On your home screen it stays.'),
      h('p.small.soft', {}, 'Red is land used for farmed animals. ', h('span.source', {}, 'Source: ', h('a', { href: SOURCES.land.url, target: '_blank', rel: 'noopener' }, 'Our World in Data'))),
    ];
  }

  #bin(slot) {
    const b = h('button.btn.bin', { type: 'button', 'aria-label': `Delete the game in slot ${slot + 1}`, onclick: () => {
      const row = b.parentElement;
      row.replaceChildren(
        button('Delete for good', { tone: 'danger', onclick: () => { this.app.store.remove(slot); this.#slots(); } }),
        button('Keep it', { onclick: () => this.#slots() }));
      row.lastChild.focus();
    } }, icon('trash'));
    return b;
  }

  // ── A new planet ──────────────────────────────────────────────────────

  /**
   * Where to begin, and for who wants it the size and the seed.
   * @param {boolean} first the very first screen, with the title
   * @param {{lat:number, lon:number}} [city] to start with, otherwise the one closest to you
   */
  #setup(slot, first = false, { lat, lon } = cityFor()) {
    const { app } = this;
    const link = app.fromLink ?? {};
    const planet = this.planet = { divisions: link.divisions ?? DEFAULT_SIZE, seed: 0, start: { lat, lon } };
    const random = Math.floor(Math.random() * 1e9);
    const seed = h('input', { type: 'text', id: 'seed', placeholder: 'Random', maxlength: '40', autocomplete: 'off', value: link.seed === undefined ? '' : String(link.seed), onchange: () => preview() });
    const preview = () => {
      planet.seed = seed.value.trim() ? seedFromText(seed.value.trim()) : random;
      app.loadPlanet(planet);
      this.#describe();
    };
    const sizes = PLANET_SIZES.some((p) => p.divisions === planet.divisions) ? PLANET_SIZES : [...PLANET_SIZES, { divisions: planet.divisions, name: 'Shared' }];
    const picker = h('div.seg', { role: 'group', 'aria-label': 'Planet size' }, sizes.map((p) => h('button', { type: 'button', 'aria-pressed': String(p.divisions === planet.divisions), onclick: (e) => {
      planet.divisions = p.divisions;
      for (const b of picker.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
      preview();
    } }, p.name)));
    this.tiles = h('p.small.soft');
    const options = h('div.options', { hidden: link.seed === undefined && link.divisions === undefined },
      h('div.field', {}, h('span', {}, 'Planet size'), picker, this.tiles),
      h('div.field', {}, h('label', { for: 'seed' }, 'Seed (optional)'), seed, h('p.small.soft', {}, 'The same word or number always gives the same planet.')));
    const more = h('button.btn.more', { type: 'button', title: 'Planet size and seed', 'aria-label': 'Planet size and seed', 'aria-expanded': String(!options.hidden), onclick: () => {
      options.hidden = !options.hidden;
      more.setAttribute('aria-expanded', String(!options.hidden));
      app.layout();
    } }, icon('settings'));
    this.face = h('img', { alt: '' });
    this.where = h('b');
    this.region = h('span.region');
    this.meet = h('span');
    this.city = h('select', { 'aria-label': 'Begin near a big city', onchange: () => {
      const city = Object.values(CITIES).flat().find((c) => c.name === this.city.value);
      if (city) this.choose(city);
    } }, h('option', { value: '' }, 'Choose a city'), REGIONS.filter((r) => CITIES[r.id]).map((r) => h('optgroup', { label: r.name }, CITIES[r.id].map((c) => h('option', { value: c.name }, c.name)))));
    this.choosing = true;
    app.compare(false); // and the globe stands still
    const draw = () => this.#draw(...(first ? this.#title() : []),
      h('div.card', {}, h('div', {}, h('h2', {}, 'Where will you begin?'), h('p.small.soft', {}, 'Tap the planet, or choose a city.')), this.city,
        h('div.item', { role: 'status' }, this.face, h('div', {}, this.where, h('p.small.soft', {}, this.region, this.meet))), options,
        h('div.row', {}, button('Start', { tone: 'go', icon: 'play', onclick: () => app.begin(slot, planet) }), !first && button('Back', { onclick: () => app.toMenu() }), more)),
      ...(first ? [this.#numbers(draw), ...this.#notes(true)] : []));
    draw();
    preview();
    if (!first) this.el.querySelector('.go').focus();
  }

  /** Begin near this place. */
  choose({ lat, lon }) {
    this.planet.start = { lat, lon };
    this.app.startAt(this.planet.start);
    this.#describe();
  }

  /** A tap on the planet behind the menu. */
  tap(x, y) {
    const { view, sphere } = this.app;
    const tile = this.choosing ? view.pick(x, y) : -1;
    if (tile < 0) return;
    const [lat, lon] = sphere.latLon(tile).map((degrees) => Math.round(degrees * 100) / 100);
    this.choose({ lat, lon });
  }

  /** Say where you will be, and turn the globe to it. */
  #describe() {
    const { app, planet: { start } } = this;
    const { game, sphere, world: { counts }, view } = app;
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
    app.pins.attach(game);
    app.layout(); // the text may need another line
    view.rig.face(...sphere.latLon(home));
  }
}

/** Title screen with three save slots. The planet behind it is the real one, including your progress. */
import { h, button, clock, plural, forgets } from './dom.js';
import { icon } from './icons.js';
import { SLOTS } from '../sim/save.js';
import { seedFromText } from '../sim/rng.js';
import { GAME_QUESTION, GAME_TITLE, PLANET_SIZES } from '../config/content.js';
import { SOURCES } from '../config/facts.js';
import { differences } from '../config/economy.js';

const DEFAULT_SIZE = 90;

export class Start {
  constructor(app) {
    this.app = app;
    this.el = h('section.start', { 'aria-label': GAME_TITLE });
  }

  show() {
    this.app.root.append(this.el);
    this.#slots();
    this.app.layout();
  }
  hide() {
    this.el.remove();
    this.app.layout();
  }

  #slots() {
    const { app } = this;
    const slots = Array.from({ length: SLOTS }, (_, i) => {
      const save = app.store.read(i);
      if (!save) return h('div.slot', { style: { 'grid-template-columns': '1fr' } }, h('button.btn.main.empty', { type: 'button', onclick: () => this.#setup(i) }, icon('plus'), 'New adventure', h('small', {}, 'Empty slot')));
      if (save.broken) return h('div.slot', {}, h('button.btn.main.empty', { type: 'button', disabled: true }, icon('lock'), 'Unreadable save', h('small', {}, 'Made by another version')), this.#bin(i));
      const { freed, playTime, divisions } = save.data;
      const size = PLANET_SIZES.find((p) => p.divisions === divisions)?.name ?? 'Custom';
      return h('div.slot', {}, h('button.btn.main', { type: 'button', onclick: () => app.resume(i) }, icon('play'), `Resume: ${plural(freed, 'tile')} freed`, h('small', {}, `${size} planet, ${clock(playTime)} played`)), this.#bin(i));
    });
    const { economy, ownEconomy } = app.settings;
    const count = economy ? differences(economy) : 0;
    const use = (label, changes) => button(label, { onclick: () => { app.useEconomy(changes); this.#slots(); } });
    const together = h('input', { type: 'checkbox', checked: app.view.compareWanted > 0.5, onchange: (e) => app.compare(e.target.checked) });
    this.el.replaceChildren(...[
      h('h1', {}, GAME_TITLE), h('p.question', {}, GAME_QUESTION), ...slots,
      (count > 0 || ownEconomy) && h('div.card', { style: { padding: '12px 14px' } }, h('p.small', {}, `${app.fromLink ? 'This link carries' : 'You are playing with'} ${count ? plural(count, 'changed number') : 'the standard numbers'}.`),
        h('div.row', {}, ownEconomy && use('Back to my own numbers', ownEconomy), count > 0 && use('Use the standard numbers'))),
      h('label.check', {}, h('span', {}, 'Show all farmland together'), together),
      forgets() && !slots.some((s) => s.querySelector('.bin')) && h('p.small.soft', {}, 'This browser forgets a planet after a week without a visit. On your home screen it stays.'),
      h('p.small.soft', {}, 'Red is land used for farmed animals. Source: ', h('a', { href: SOURCES.land.url, target: '_blank', rel: 'noopener' }, 'Our World in Data')),
    ].filter(Boolean));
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

  /** Planet size and seed for a new game. */
  #setup(slot) {
    const { app } = this;
    const link = app.fromLink ?? {};
    let divisions = link.divisions ?? DEFAULT_SIZE;
    const about = h('p.small.soft');
    const describe = () => {
      const { counts } = app.world;
      about.textContent = `${counts.tiles.toLocaleString('en-US')} tiles, ${counts.farms.toLocaleString('en-US')} of them farms`;
    };
    const seed = h('input', { type: 'text', id: 'seed', placeholder: 'Random', maxlength: '40', autocomplete: 'off', value: link.seed === undefined ? '' : String(link.seed), onchange: () => preview() });
    let random = Math.floor(Math.random() * 1e9);
    const chosen = () => (seed.value.trim() ? seedFromText(seed.value.trim()) : random);
    const preview = () => {
      app.loadPlanet({ divisions, seed: chosen() });
      describe();
    };
    const sizes = PLANET_SIZES.some((p) => p.divisions === divisions) ? PLANET_SIZES : [...PLANET_SIZES, { divisions, name: 'Shared' }];
    const picker = h('div.seg', { role: 'group', 'aria-label': 'Planet size' }, sizes.map((p) => h('button', { type: 'button', 'aria-pressed': String(p.divisions === divisions), onclick: (e) => {
      divisions = p.divisions;
      for (const b of picker.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
      preview();
    } }, p.name)));
    this.el.replaceChildren(h('div.card', {}, h('h2', {}, 'A new adventure awaits!'),
      h('div.field', {}, h('span', {}, 'Planet size'), picker, about),
      h('div.field', {}, h('label', { for: 'seed' }, 'Seed (optional)'), seed, h('p.small.soft', {}, 'The same word or number always gives the same planet.')),
      h('div.row', {}, button('Start', { tone: 'go', icon: 'play', onclick: () => app.begin(slot, { divisions, seed: chosen() }) }), button('Back', { onclick: () => this.#slots() }))));
    preview();
    this.el.querySelector('.go').focus();
  }
}

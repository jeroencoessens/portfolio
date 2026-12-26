// Bag → Collection: wildlife on film. Three views (their rules: core/collection/field-guide.js and pairs.js):
//   My film      every species you know, the newest first: what you met, and what you've only seen on a lost roll
//   Around here  everything you can meet at a place, known or not: its own species first, then what it shares with its neighbours
//   Pairs        species that belong together (ui/collection/pairs.js)
// What you type narrows the first two down (core/collection/search.js): a name, or words like "birds & rare". The buttons under the field, and the sheet
// with all of them, write their words in that same field, so there's one place that says what you're looking at. The sheet also has the order
// your film lies in. A tap on a frame opens the species' own page (species.js).

import { CONFIG } from '../../config.js';
import { SCOPES, guideEntries, homeSections, howFar, placeProgress } from '../../core/collection/field-guide.js';
import { placesByContinent, regionsAt } from '../../core/world/regions.js';
import { SearchWords, aboutSpecies, filtersFor, inOrder, searchSpecies } from '../../core/collection/search.js';
import { contextAt } from '../../core/world/world.js';
import { svgIcon } from '../../data/screens/icons.js';
import { REGIONS } from '../../data/world/regions.js';
import { FILTERS, LETTERS, ORDERS, QUICK, THREATENED } from '../../data/collection/search.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { PAIRS } from '../../data/wildlife/pairs.js';
import { APPROACHES, ROLES } from '../../data/wildlife/types.js';
import { WORDS } from '../../data/screens/words.js';
import { DAYLIGHT_ICON, NOT_AT_HOME, SEASON_ICON } from '../../data/world/world-labels.js';
import { filmFrame, speciesFrame } from '../film/film.js';
import { esc, say, sayMany } from '../base/format.js';
import { wait } from '../base/motion.js';
import { drawPage } from '../base/page.js';
import { bar, foldOf, rollButton } from '../base/pieces.js';
import { openPair, pairsPage } from './pairs.js';

const W = WORDS.collection;
const TYPING_MS = 120; // after the last letter
const SUGGESTIONS = 6;
const VIEWS = [...SCOPES, 'pairs'];
const JOIN_MS = 300; // two frames slide together, as in css/pairs.css

export class CollectionPage {
  /** @param {{collection:import('../../core/collection/collection.js').Collection, inventory, pairs, lookout}} saves */
  constructor(saves) {
    this.saves = saves;
    this.words = new SearchWords(FILTERS, LETTERS);
    this.view = null; // one of VIEWS; chosen when it first opens
    this.text = ''; // what's in the search field
    this.order = 'newest';
    this.place = null; // the region to show (an id of REGIONS); null = where you are
    this.choosing = false; // the list of regions is open
    this.ids = []; // the species on screen, in order: the species page steps through them
    this.joined = null; // the pair you put together just now
    this.#build();
  }

  /** Come here for a view, with these words in the search field; of the pairs, with this one open (its id). place: the region to show (null: where you are). */
  show(view, text = '', place = null) {
    Object.assign(this, { text, place, order: 'newest' });
    this.#to(view);
  }

  #to(view) {
    Object.assign(this, { view, choosing: false });
    if (view !== 'pairs') return;
    const open = this.text || this.saves.pairs.ready(PAIRS, this.saves.collection)[0]?.id; // one you can put together
    if (open) openPair(open);
    Object.assign(this, { text: '', joined: null });
  }

  /** The word that filters on this: the one on its button. */
  wordOf(filter, id) {
    return this.words.list.find((w) => w.filter === filter && w.id === id).words[0];
  }

  /**
   * Draw it (again): nothing happens when nothing changed.
   * @param {HTMLElement} el  what scrolls
   * @param {{ctx:object, catalog:object[], info:object, picture:Function}} d  picture: see drawPage in ui/base/page.js
   */
  draw(el, d) {
    Object.assign(this, { el, d });
    this.view ??= this.saves.collection.knownIds.length || this.saves.inventory.count('roll') ? 'mine' : 'region'; // a new player has nothing yet, but a roll to open
    if (el.firstElementChild !== this.page) el.replaceChildren(this.page);
    this.#draw();
  }

  /** You're somewhere else: its pictures go, and what you were looking for. */
  rest() {
    clearTimeout(this.typing);
    this.sheet.close();
    this.parts.list.replaceChildren();
    Object.assign(this, { text: '', choosing: false, joined: null });
  }

  /** What stays while you type and look around: only what's in its parts changes. */
  #build() {
    this.page = document.createElement('div');
    this.page.className = 'collection';
    this.page.innerHTML = `
      <div data-part="head">
        <div class="columns">${VIEWS.map((id) => `<button type="button" class="toy chip bold" data-view="${id}">${W[id]}<b class="count" hidden></b></button>`).join('')}</div>
        <div class="region" data-part="region"></div>
      </div>
      <form class="search" data-part="form">
        <label class="field">${svgIcon('ui:search')}<input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" /><button type="button" data-act="clear" aria-label="${W.clear}">${svgIcon('ui:x', { size: 20 })}</button></label>
        <button type="button" class="toy btn" data-act="filters" aria-label="${W.filters}">${svgIcon('ui:sliders')}<b data-part="count"></b></button>
      </form>
      <div class="chip-row swipe" data-part="chips"></div>
      <div data-part="roll"></div>
      <p class="result" data-part="result"></p>
      <div data-part="list"></div>
      <dialog class="sheet" aria-label="${W.filters}"></dialog>`;
    this.parts = Object.fromEntries([...this.page.querySelectorAll('[data-part]')].map((part) => [part.dataset.part, part]));
    this.input = this.page.querySelector('input');
    this.sheet = this.page.querySelector('dialog');
    this.page.addEventListener('click', (e) => this.#tap(e.target.closest('button')));
    this.input.addEventListener('input', () => {
      this.text = this.input.value; // at once: walking may draw the page again before you've finished
      clearTimeout(this.typing);
      this.typing = setTimeout(() => this.#search(this.text), TYPING_MS);
    });
    this.input.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !this.input.value) return; // an empty field: it closes the page
      e.stopPropagation();
      this.#search('');
    });
    this.parts.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.input.blur(); // the keyboard goes: you see what you found
    });
    this.sheet.addEventListener('keydown', (e) => e.stopPropagation()); // Escape closes only the sheet
    this.sheet.addEventListener('click', (e) => e.target === this.sheet && this.sheet.close()); // beside it
  }

  /** Its own buttons; what's in a frame, a lost roll and a pair are for the menus. */
  #tap(button) {
    if (!button) return;
    const { view, place, word, finish, order, species, join, act } = button.dataset;
    if (view) {
      this.text = '';
      this.#to(view); // the region and the order stay as you chose them
      this.#search('');
    }
    if (join) this.#join(join);
    if (species && this.view === 'pairs') this.ids = button.closest('[data-pair]').dataset.pair.split('+'); // its page steps from one half to the other
    if (word) this.#search(this.words.toggle(this.text, word));
    if (finish) {
      this.#search(this.words.finish(this.text, finish));
      this.input.focus({ preventScroll: true });
    }
    if (place) {
      Object.assign(this, { place: place === this.d.ctx.regions[0].id ? null : place, choosing: false });
      this.#draw();
      this.el.scrollTop = 0;
    }
    if (order) {
      this.order = order;
      this.#draw();
      this.#press(this.sheet);
    }
    this.#acts[act]?.();
  }

  #acts = {
    clear: () => this.#search(''),
    filters: () => {
      this.#drawSheet();
      this.sheet.showModal();
    },
    found: () => this.sheet.close(),
    regions: () => {
      this.choosing = !this.choosing;
      this.#draw();
    },
  };

  /** They slide into each other (css/pairs.css), and click. The menus tell the game. */
  async #join(pair) {
    const { sound } = this.saves;
    this.joined = pair;
    sound.wake();
    sound.slide();
    await wait(JOIN_MS);
    sound.stick();
    await wait(JOIN_MS);
    sound.rest();
  }

  /** Look for something else. The list starts at its top again. */
  #search(text) {
    clearTimeout(this.typing);
    this.text = text;
    this.#draw();
    if (this.sheet.open) this.#drawSheet();
    this.el.scrollTop = Math.min(this.el.scrollTop, this.parts.head.offsetHeight);
  }

  // --- drawing ------------------------------------------------------------------------------------------------

  /** The world now at the place you're looking at: far away it's another time of day, or another season. */
  #there() {
    if (!this.place) return this.d.ctx;
    const [lat, lng] = REGIONS[this.place].at;
    return contextAt({ lat, lng }, CONFIG.WORLD, REGIONS);
  }

  #draw() {
    const { view, parts, saves } = this;
    for (const b of this.page.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === view));
    const ready = saves.pairs.ready(PAIRS, saves.collection).length;
    const count = this.page.querySelector('[data-view="pairs"] .count');
    Object.assign(count, { hidden: !ready || view === 'pairs', textContent: ready });
    if (view !== 'pairs') return this.#drawFilm();
    for (const part of ['region', 'form', 'chips', 'roll', 'result']) parts[part].hidden = true;
    this.ids = [];
    drawPage(parts.list, pairsPage({ ...saves, ...this.d }, this.joined), this.d.picture, this.el);
  }

  #drawFilm() {
    const { view, text, words, parts, d, choosing } = this;
    const { collection, inventory } = this.saves;
    const ctx = this.#there();
    const { regions } = ctx;
    const all = guideEntries({ scope: view, catalog: d.catalog, groups: CONFIG.GROUPS, collection, regions });
    const known = new Map();
    const threatened = (id) => THREATENED.includes(d.info.SPECIES_INFO?.[id]?.status);
    const about = (e) => known.get(e) ?? known.set(e, aboutSpecies(e, { collection, ctx, threatened })).get(e);
    const found = searchSpecies(all, text, words, about);
    const shown = view === 'mine' ? inOrder(found, this.order, words) : found;
    this.ids = shown.map((e) => e.id);
    this.found = shown.length;
    this.filters = () => filtersFor(all, FILTERS, about);

    parts.region.hidden = false;
    this.#set('region', view === 'region' ? this.#region(regions[0].id, howFar(all, collection)) : '');
    this.#set('roll', view === 'mine' && !text ? rollButton(inventory.count('roll')) : '');
    for (const part of ['form', 'chips', 'roll', 'result']) parts[part].hidden = choosing || (!all.length && part !== 'roll'); // nothing to look for in an empty film
    if (this.input.value !== text) this.input.value = text;
    this.input.placeholder = this.input.ariaLabel = say(W.search, all.length);
    this.input.nextElementSibling.hidden = !text;
    const on = words.list.filter((w) => words.isOn(text, w.words[0])).length;
    this.#set('count', on || '');
    this.#chips(all, about);
    this.#set('result', !text || !shown.length ? '' : view === 'mine' ? sayMany(W.species, shown.length) : say(W.met, howFar(shown, collection).met, shown.length));

    if (choosing) return drawPage(parts.list, this.#places(regions[0].id), d.picture, this.el);
    const film = (list) => `<ul class="film">${list.map((e) => this.#frame(e)).join('')}</ul>`;
    const part = (s) => {
      const name = s.id === regions[0].id ? W.locals : NOT_AT_HOME[s.id] || REGIONS[s.id].name;
      return `<section><h3>${esc(name)}<span>${s.met}/${s.total}</span></h3>${film(s.entries)}</section>`;
    };
    const list = !shown.length
      ? `<p class="empty-line">${view === 'mine' && !text ? W.blank : W.nothing}</p>`
      : view === 'region' && !text ? homeSections(shown, collection, regions, CONFIG.GROUPS).map(part).join('') : film(shown);
    drawPage(parts.list, list, d.picture, this.el);
  }

  /** Write a part, only when it says something else: what has the focus keeps it. */
  #set(part, html) {
    const el = this.parts[part];
    if (el.html === html) return;
    el.html = html;
    el.innerHTML = html;
  }

  /** What you may be typing; otherwise the buttons you need most. */
  #chips(all, about) {
    const typing = this.words.suggest(this.text, SUGGESTIONS);
    const quick = QUICK[this.view].flatMap((id) => filtersFor(all, FILTERS.filter((f) => f.id === id), about).flatMap((f) => f.words));
    this.#set('chips', typing.length ? typing.map((word) => `<button type="button" class="toy chip" data-finish="${word}"><span>${word}</span></button>`).join('') : quick.map((word) => this.#chip(word)).join(''));
    this.#press(this.parts.chips);
  }

  /** A filter button: its word, and the pictogram it has elsewhere. */
  #chip(word) {
    const { filter, id } = this.words.find(word);
    const { GROUPS, BIOMES } = CONFIG;
    const icon = { group: GROUPS, role: ROLES, biome: BIOMES, approach: APPROACHES }[filter]?.[id].icon || { season: SEASON_ICON, time: DAYLIGHT_ICON, now: { now: 'ui:stopwatch' } }[filter]?.[id];
    return `<button type="button" class="toy chip${HUE_OF[filter]?.[id] ? ` hue-${HUE_OF[filter][id]}` : ''}" data-word="${word}">${icon ? svgIcon(icon, { size: 22 }) : ''}<span>${word}</span></button>`;
  }

  /** Show which buttons are in the field, and which order it is. */
  #press(el) {
    for (const b of el.querySelectorAll('[data-word]')) b.setAttribute('aria-pressed', String(this.words.isOn(this.text, b.dataset.word)));
    for (const b of el.querySelectorAll('[data-order]')) b.setAttribute('aria-pressed', String(b.dataset.order === this.order));
  }

  /** All filters that make sense here, by what they're about, and the order of your film. */
  #drawSheet() {
    const part = (title, folded, chips) => foldOf(folded ? '' : 'open', title, `<div class="chips">${chips.join('')}</div>`);
    const orders = Object.entries(ORDERS).map(([id, label]) => `<button type="button" class="toy chip" data-order="${id}">${label}</button>`);
    const html = [
      ...this.filters().map(({ title, folded, words }) => part(title, folded, words.map((word) => this.#chip(word)))),
      this.view === 'mine' ? part(W.order, false, orders) : '',
    ].join('');
    if (this.sheet.html !== html) {
      this.sheet.html = html;
      this.sheet.innerHTML = `<div class="sheet-body stack">${html}</div><div class="sheet-foot"><button type="button" class="toy btn" data-act="clear">${W.clear}</button><button type="button" class="toy btn go" data-act="found"></button></div>`;
    }
    this.sheet.querySelector('[data-act="found"]').textContent = say(W.show, this.found);
    this.#press(this.sheet);
  }

  /** Where you are, and how far you are with what lives there. */
  #region(id, { met, total }) {
    const words = say(W.met, met, total);
    return `<button type="button" class="toy tile" data-act="regions" aria-expanded="${this.choosing}" title="${W.change}"><b class="title">${esc(REGIONS[id].name)}</b>${svgIcon('ui:chevron-down', { size: 26 }).replace('<svg', '<svg class="fold-arrow"')}${bar(met / (total || 1), words)}<b>${met}/${total}</b></button>`;
  }

  /** Everywhere you could go, per continent, and how far you are with what lives there. */
  #places(place) {
    const { ctx, catalog } = this.d;
    const here = (id) => (ctx.regions.some((r) => r.id === id) ? svgIcon('ui:map-pin', { size: 20, title: W.here }) : '');
    const around = (id) => (id === ctx.regions[0].id ? ctx.regions : regionsAt(...REGIONS[id].at, REGIONS)); // yours is about where you stand
    const row = (id) => {
      const { met, total } = placeProgress(around(id), { catalog, groups: CONFIG.GROUPS, collection: this.saves.collection });
      return `<li><button type="button" class="row" data-place="${id}" aria-current="${id === place}"><span class="row-words">${here(id)}${esc(REGIONS[id].name)}${bar(met / total, say(W.met, met, total))}</span><b>${met}/${total}</b></button></li>`;
    };
    const continent = ({ id, places }) => foldOf(`name="continent"${places.includes(place) ? ' open' : ''}`, `<span>${here(id)}${esc(REGIONS[id].name)}</span>`, `<ul>${places.map(row).join('')}</ul>`);
    return `<div class="stack places">${placesByContinent(REGIONS).map(continent).join('')}</div>`;
  }

  /** A species in the list. In the order of your film it's the look you got last, or you wouldn't recognise what's on top. */
  #frame(e) {
    const { collection, lookout } = this.saves;
    const latest = this.view === 'mine' && this.order === 'newest' && collection.latestLook(e.id);
    return filmFrame(speciesFrame(e, collection, { look: latest || undefined, sought: lookout.has(e.id) }));
  }
}

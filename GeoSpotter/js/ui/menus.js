// The full-screen pages behind the profile and bag buttons. The main view stays nearly text-free; reading happens here.
// Each tab is its own module in ui/tabs/; this file only frames them and leads from one to the other.
//   • Profile (bottom-left): Me · Buddy · Walks
//   • Bag (bottom-right): Collection (and from there each species' own page) · Items · Care · Stamps
// The tabs are on top; the round X at the bottom goes one step back: from a species to the collection, then to the map.
// Plus the level-up card (a moment, ui/moment.js).
//
// Data comes in as services (read-only here); actions go out through handlers registered with on().

import { svgIcon } from '../data/icons.js';
import { showMoment } from './moment.js';
import { closeDock } from './close-dock.js';
import { replay } from './motion.js';
import { renderMe } from './tabs/me.js';
import { renderBuddy } from './tabs/buddy.js';
import { renderWalks } from './tabs/walks.js';
import { renderItems } from './tabs/items.js';
import { renderCare } from './tabs/care.js';
import { renderStamps } from './tabs/stamps.js';
import { CollectionPage } from './tabs/collection.js';
import { SpeciesPage } from './tabs/species.js';

const $ = (id) => document.getElementById(id);
const TURNS = ['from-left', 'from-right']; // how a species page comes in

export class Menus {
  /** @param {{cfg, collection, inventory, progress, movement, passport}} services */
  constructor(services) {
    this.s = services;
    this.cfg = services.cfg;
    this.catalog = [];
    this.byId = new Map();
    this.info = {}; // data/species-info.js, once it's loaded
    this.handlers = {};
    this.picking = false; // Buddy tab: showing the picker
    this.last = {}; // the tab each menu had open last
    this.el = $('menu');
    this.el.innerHTML = `
      <div class="menu-tabs" id="menu-tabs" role="tablist"></div>
      <div class="menu-body" id="menu-body"></div>
      <div class="menu-body menu-species" id="menu-species" hidden></div>
      <button class="btn-round btn-sm menu-step menu-prev" id="menu-prev" type="button" aria-label="Previous species" hidden>${svgIcon('ui:chevron-left', { size: 24 })}</button>
      ${closeDock('menu-close')}
      <button class="btn-round btn-sm menu-step menu-next" id="menu-next" type="button" aria-label="Next species" hidden>${svgIcon('ui:chevron-right', { size: 24 })}</button>`;
    this.collection = new CollectionPage(services);
    this.species = new SpeciesPage(services);
    this.body = $('menu-body');
    this.page = $('menu-species');
    $('menu-close').addEventListener('click', () => this.#back());
    $('menu-prev').addEventListener('click', () => this.#step(-1));
    $('menu-next').addEventListener('click', () => this.#step(1));
    this.el.addEventListener('keydown', (e) => {
      e.stopPropagation(); // don't walk the demo player while this is open
      if (e.key === 'Escape') this.#back();
      if (this.page.hidden) return;
      if (e.key === 'ArrowLeft') this.#step(-1);
      if (e.key === 'ArrowRight') this.#step(1);
    });

    // id → [icon, label, render(bodyElement)]
    const picture = (id, look, size) => this.handlers.picture?.(this.byId.get(id), look, size);
    this.picture = picture;
    const openRolls = () => this.handlers.openRolls?.();
    this.menus = {
      profile: {
        me: ['ui:user-round', 'Me', (el) => renderMe(el, { ...this.s, catalog: this.catalog, ctx: this.ctx }, { go: (menu, tab) => (menu === this.menu ? this.#show(tab) : this.#open(menu, tab)) })],
        buddy: ['ui:paw-print', 'Buddy', (el) => this.#renderBuddy(el)],
        walks: ['ui:footprints', 'Walks', (el) => renderWalks(el, this.s)],
      },
      bag: {
        collection: ['ui:photos', 'Collection', (el) => this.collection.render(el, { ctx: this.ctx, catalog: this.catalog, byId: this.byId, picture, open: (id, look) => this.openSpecies(id, 'from-right', look), openRolls })],
        items: ['ui:package', 'Items', (el) => renderItems(el, this.s, { openRolls })],
        care: ['ui:hand-heart', 'Care', (el) => renderCare(el, { ...this.s, byId: this.byId, picture, places: this.handlers.rescuePlaces?.() || [] }, { release: (uid) => this.handlers.release?.(uid), feed: (uid) => this.handlers.feed?.(uid) })],
        stamps: ['ui:stamp', 'Stamps', (el) => renderStamps(el, { ...this.s, nearby: this.handlers.unstampedNearby?.() || [] })],
      },
    };
  }

  /**
   * Register callbacks: context() → the world now, chooseBuddy(id), release(uid), feed(uid), rescuePlaces() → [...], openRolls(),
   * holdFrames(id, look), unstampedNearby() → [...], picture(entry, look, size) → Promise<url|null>, opened(), closed(),
   * speciesOpened(entry).
   */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  setCatalog(catalog) {
    this.catalog = catalog;
    this.byId = new Map(catalog.map((e) => [e.id, e]));
  }

  /** @param {object} info  data/species-info.js: loaded in the background, long before you can open a page */
  setSpeciesInfo(info) {
    this.info = info;
  }

  get isOpen() {
    return !this.el.hidden;
  }

  /** Season, time of day, weather and region: they may change while a page is open. */
  get ctx() {
    return this.handlers.context?.() || {};
  }

  /** @param {string|null} [tab]  null = the one that was open last */
  openProfile(tab = null) {
    this.#open('profile', tab);
  }

  openBag(tab = null) {
    this.#open('bag', tab);
  }

  close() {
    if (!this.isOpen) return;
    this.el.hidden = true;
    this.#leaveSpecies();
    this.body.replaceChildren(); // its pictures go too
    this.handlers.closed?.();
  }

  /** A lost roll of film is opened on top of this: the page waits, and is drawn again when you're back. */
  set covered(on) {
    this.el.inert = on;
    if (on || !this.isOpen) return;
    this.refresh();
    this.el.focus({ preventScroll: true });
  }

  /** There are new frames in the collection: when you look, they're on top. */
  toNewest() {
    this.collection.toNewest();
    if (this.tab === 'collection') this.body.scrollTop = 0;
  }

  /** Render what's open again (after items change, a level up, a km walked…). */
  refresh() {
    if (!this.isOpen || this.el.inert) return;
    this.#render();
    if (!this.page.hidden) this.species.draw();
    this.#keepFocus();
  }

  /** The keyboard stays in here, also when what had the focus is gone. */
  #keepFocus() {
    if (document.activeElement === document.body) this.el.focus({ preventScroll: true });
  }

  /** A species' own page, over whatever is open. Its arrows step through the list on screen. look: the one to show first. */
  openSpecies(id, turn = 'from-right', look = null) {
    if (!this.byId.has(id)) return;
    this.speciesId = id;
    if (this.page.hidden) {
      this.cameFor = id;
      $('menu-close').focus({ preventScroll: true });
    }
    this.page.hidden = false;
    this.body.inert = true; // it's still there, under this page
    this.page.replaceChildren();
    this.page.scrollTop = 0;
    this.species.open(this.page, this.byId.get(id), {
      context: () => this.ctx,
      info: this.info,
      byId: this.byId,
      picture: this.picture,
      hold: (species, shown) => this.handlers.holdFrames?.(species, shown),
      showRole: (role) => this.#showRole(role),
      chooseBuddy: (buddy) => {
        this.handlers.chooseBuddy?.(buddy);
        this.refresh();
      },
    }, look);
    replay(this.page, turn, TURNS);
    this.#drawDock();
    this.#keepFocus();
    this.handlers.speciesOpened?.(this.byId.get(id));
  }

  /** The species the arrows step through: the collection's list when you came from there, otherwise everything you know. */
  get #list() {
    const { ids } = this.collection;
    if (this.tab === 'collection' && ids.includes(this.speciesId)) return ids;
    return this.catalog.filter((e) => this.s.collection.knows(e.id)).map((e) => e.id);
  }

  #step(by) {
    const list = this.#list;
    if (list.length < 2) return;
    this.openSpecies(list[(list.indexOf(this.speciesId) + by + list.length) % list.length], by < 0 ? 'from-left' : 'from-right');
  }

  /** Everything in the collection with the same role. */
  #showRole(role) {
    this.collection.showRole(role);
    if (this.menu === 'bag') this.#show('collection');
    else this.#open('bag', 'collection');
    this.collection.toList(this.body);
  }

  /** One step back: from a species to the list, where you were looking last; from the list to the map. */
  #back() {
    if (this.page.hidden) return this.close();
    this.#leaveSpecies();
    this.#drawDock();
    const frame = this.body.querySelector(`.frame [data-species="${this.speciesId}"]`);
    if (this.speciesId !== this.cameFor) frame?.scrollIntoView({ block: 'nearest' }); // you may have stepped a long way
    frame?.focus({ preventScroll: true });
    this.#keepFocus();
  }

  #leaveSpecies() {
    this.page.hidden = true;
    this.page.replaceChildren();
    this.body.inert = false;
  }

  #drawDock() {
    const alone = this.page.hidden || this.#list.length < 2;
    $('menu-prev').hidden = alone;
    $('menu-next').hidden = alone;
    $('menu-close').setAttribute('aria-label', this.page.hidden ? 'Close' : 'Back');
  }

  #open(menu, tab) {
    const tabs = this.menus[menu];
    this.menu = menu;
    this.el.hidden = false;
    this.#leaveSpecies();
    this.el.setAttribute('aria-label', menu === 'bag' ? 'Bag' : 'Profile');
    $('menu-tabs').innerHTML = Object.entries(tabs)
      .map(([id, [icon, label]]) => `<button type="button" role="tab" data-tab="${id}">${svgIcon(icon, { size: 20 })}${label}</button>`)
      .join('');
    $('menu-tabs').querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => this.#show(b.dataset.tab)));
    this.#drawDock();
    $('menu-close').focus({ preventScroll: true });
    this.handlers.opened?.();
    this.#show(tab || this.last[menu] || Object.keys(tabs)[0]);
    replay(this.el, 'open');
  }

  #show(tab) {
    this.#leaveSpecies();
    this.#drawDock();
    this.tab = tab;
    this.last[this.menu] = tab;
    this.picking = false;
    this.body.replaceChildren();
    this.#render();
    this.body.scrollTop = 0;
  }

  #render() {
    $('menu-tabs').querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === this.tab)));
    this.menus[this.menu][this.tab][2](this.body);
    this.#keepFocus();
  }

  #renderBuddy(el) {
    renderBuddy(el, { ...this.s, catalog: this.catalog, picking: this.picking, picture: this.picture }, {
      choose: (id) => {
        this.picking = false;
        this.handlers.chooseBuddy?.(id);
        this.#render();
        el.scrollTop = 0;
      },
      togglePicker: () => {
        this.picking = !this.picking;
        this.#render();
      },
      about: (id) => this.openSpecies(id),
    });
  }

  /**
   * The level-up card; resolves when dismissed (tap) or after a few seconds.
   * @param {number} level
   * @param {{icon:string, color:string, count:number|string}[]} rewards  what came with it
   */
  levelUp(level, rewards) {
    return showMoment({ icon: 'ui:award', tint: 'var(--amber)', kicker: 'Level', title: String(level), big: true, rewards, autoCloseMs: 3600 });
  }
}

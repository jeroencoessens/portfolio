// The full-screen pages behind the profile and bag buttons. The main view stays nearly text-free; reading happens here.
// Each tab is its own module in ui/tabs/; this file only frames them and leads from one to the other.
//   • Profile (bottom-left): Me · Buddy · Walks
//   • Bag (bottom-right): Collection (and from there each species' own page) · Items · Care · Stamps
// The tabs are on top, with a number where something waits; the round X at the bottom goes one step back: from a species to the collection,
// then to the map. Plus the level-up card (a moment, ui/moment.js).
//
// Data comes in as services (read-only here); actions go out through handlers registered with on().

import { svgIcon } from '../data/icons.js';
import { HUE_OF } from '../data/theme.js';
import { WORDS } from '../data/words.js';
import { showMoment } from './moment.js';
import { say } from './format.js';
import { replay } from './motion.js';
import { closeButton } from './pieces.js';
import { renderMe } from './tabs/me.js';
import { renderBuddy } from './tabs/buddy.js';
import { renderWalks } from './tabs/walks.js';
import { renderItems } from './tabs/items.js';
import { renderCare } from './tabs/care.js';
import { renderStamps } from './tabs/stamps.js';
import { CollectionPage } from './tabs/collection.js';
import { SpeciesPage } from './tabs/species.js';

const $ = (id) => document.getElementById(id);
const W = WORDS.menus;
const TURNS = ['from-left', 'from-right']; // how a species page comes in
const AFTER_TAP_MS = 300; // on a phone the click comes a moment after your finger left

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
      <div class="tabs" id="menu-tabs" role="tablist"></div>
      <div class="menu-body" id="menu-body"></div>
      <div class="menu-body menu-species" id="menu-species" hidden></div>
      <button class="toy round low menu-step menu-prev" id="menu-prev" type="button" aria-label="${W.previous}" hidden>${svgIcon('ui:chevron-left')}</button>
      ${closeButton('menu-close')}
      <button class="toy round low menu-step menu-next" id="menu-next" type="button" aria-label="${W.next}" hidden>${svgIcon('ui:chevron-right')}</button>`;
    this.collection = new CollectionPage(services);
    this.species = new SpeciesPage(services);
    this.body = $('menu-body');
    this.page = $('menu-species');
    $('menu-tabs').addEventListener('click', (e) => {
      const { tab } = e.target.closest('[data-tab]')?.dataset || {};
      if (tab) this.#show(tab);
    });
    $('menu-close').addEventListener('click', () => this.#back());
    $('menu-prev').addEventListener('click', () => this.#step(-1));
    $('menu-next').addEventListener('click', () => this.#step(1));
    // Nothing is drawn again under a finger: a button that's made anew in between misses the tap.
    this.el.addEventListener('pointerdown', () => (this.touched = true), true);
    for (const up of ['pointerup', 'pointercancel']) {
      window.addEventListener(up, () => {
        this.touched = false;
        if (this.late) setTimeout(() => this.refresh(), AFTER_TAP_MS);
      }, true);
    }
    this.el.addEventListener('keydown', (e) => {
      e.stopPropagation(); // don't walk the demo player while this is open
      if (e.key === 'Escape') this.#back();
      if (this.page.hidden) return;
      if (e.key === 'ArrowLeft') this.#step(-1);
      if (e.key === 'ArrowRight') this.#step(1);
    });

    const picture = (id, look, size) => this.handlers.picture?.(this.byId.get(id), look, size);
    this.picture = picture;
    const openRolls = () => this.handlers.openRolls?.();
    const open = (id, look) => this.openSpecies(id, 'from-right', look);
    // id → [icon, render(bodyElement), how many things wait there]
    this.menus = {
      profile: {
        me: ['ui:user-round', (el) => renderMe(el, { ...this.s, catalog: this.catalog, byId: this.byId, picture, ctx: this.ctx }, { go: (menu, tab) => (menu === this.menu ? this.#show(tab) : this.#open(menu, tab)), open })],
        buddy: ['ui:paw-print', (el) => this.#renderBuddy(el)],
        walks: ['ui:footprints', (el) => renderWalks(el, this.s)],
      },
      bag: {
        collection: ['ui:photos', (el) => this.collection.render(el, { ctx: this.ctx, catalog: this.catalog, info: this.info, picture, open, openRolls }), () => this.s.inventory.count('roll')],
        items: ['ui:backpack', (el) => renderItems(el, this.s, { openRolls })],
        care: ['ui:hand-heart', (el) => renderCare(el, { ...this.s, byId: this.byId, picture, places: this.handlers.rescuePlaces?.() || [] }, { release: (uid) => this.handlers.release?.(uid), feed: (uid) => this.handlers.feed?.(uid) }), () => this.s.movement.readyCount],
        stamps: ['ui:stamp', (el) => renderStamps(el, { ...this.s, nearby: this.handlers.unstampedNearby?.() || [] })],
      },
    };
  }

  /**
   * Register callbacks: context() → the world now, chooseBuddy(id), release(uid), feed(uid), rescuePlaces() → [...], openRolls(),
   * holdFrames(id, look), unstampedNearby() → [...], picture(entry, look, size) → Promise<url|null>, coloured(hue): the crayon of the page
   * that's open now (data/theme.js), closed(), speciesOpened(entry).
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

  /** One view of the collection (core/field-guide.js SCOPES), with these words in its search field. place: a region, or where you are. */
  openCollection(view, text = '', place = null) {
    this.#open('bag', 'collection', [view, text, place]);
  }

  close() {
    if (!this.isOpen) return;
    this.el.hidden = true;
    this.#leaveSpecies();
    this.#leaveTab();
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
    this.collection.show('mine');
    if (this.tab === 'collection') this.body.scrollTop = 0;
  }

  /** Render what's open again (after items change, a level up, a km walked…). */
  refresh() {
    this.late = this.touched;
    if (!this.isOpen || this.el.inert || this.touched) return;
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
    this.body.inert = $('menu-tabs').inert = true; // they're still there, under this page
    this.page.replaceChildren();
    this.page.scrollTop = 0;
    this.species.open(this.page, this.byId.get(id), {
      context: () => this.ctx,
      info: this.info,
      byId: this.byId,
      picture: this.picture,
      hold: (species, shown) => this.handlers.holdFrames?.(species, shown),
      showRole: (role) => this.#sameRole(role),
      chooseBuddy: (buddy) => {
        this.handlers.chooseBuddy?.(buddy);
        this.refresh();
      },
    }, look);
    replay(this.page, turn, TURNS);
    this.#drawDock();
    this.#keepFocus();
    this.#colour();
    this.handlers.speciesOpened?.(this.byId.get(id));
  }

  /** Who else does that for nature: in the list you came from, otherwise in your film. */
  #sameRole(role) {
    const { view, place } = this.collection;
    this.openCollection(this.tab === 'collection' ? view : 'mine', this.collection.wordOf('role', role), place);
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

  /** One step back: from a species to the list, where you were looking last; from the list to the map. */
  #back() {
    if (this.page.hidden) return this.close();
    this.#leaveSpecies();
    this.#colour();
    this.#drawDock();
    const frame = this.body.querySelector(`.frame [data-species="${this.speciesId}"]`);
    if (this.speciesId !== this.cameFor) frame?.scrollIntoView({ block: 'nearest' }); // you may have stepped a long way
    frame?.focus({ preventScroll: true });
    this.#keepFocus();
  }

  #leaveSpecies() {
    this.page.hidden = true;
    this.page.replaceChildren();
    this.body.inert = $('menu-tabs').inert = false;
  }

  /** The page goes, and its pictures with it. */
  #leaveTab() {
    this.collection.rest();
    this.body.replaceChildren();
  }

  /** The crayon of the page: a tab has its own, a species that of what it does for nature. */
  #colour() {
    const page = HUE_OF.page[this.tab];
    const role = this.page.hidden ? null : HUE_OF.role[this.byId.get(this.speciesId).role];
    this.el.className = `overlay menu open hue-${role || page}`;
    this.handlers.coloured?.(role || page);
  }

  #drawDock() {
    const alone = this.page.hidden || this.#list.length < 2;
    $('menu-prev').hidden = alone;
    $('menu-next').hidden = alone;
    $('menu-close').setAttribute('aria-label', this.page.hidden ? W.close : W.back);
  }

  #open(menu, tab, look) {
    const tabs = this.menus[menu];
    this.menu = menu;
    this.el.hidden = false;
    this.el.setAttribute('aria-label', W[menu]);
    $('menu-tabs').innerHTML = Object.entries(tabs)
      .map(([id, [icon]]) => `<button type="button" class="tab" role="tab" data-tab="${id}">${svgIcon(icon, { size: 28 })}${W[id]}<b class="count" hidden></b></button>`)
      .join('');
    $('menu-close').focus({ preventScroll: true });
    this.#show(tab || this.last[menu] || Object.keys(tabs)[0], look);
    replay(this.el, 'open');
  }

  /** @param {string[]} [look]  the collection: its view, what's in its search field, and the region */
  #show(tab, look) {
    this.#leaveSpecies();
    this.#drawDock();
    this.#leaveTab();
    if (look) this.collection.show(...look);
    this.tab = tab;
    this.last[this.menu] = tab;
    this.picking = false;
    this.#colour();
    this.#render();
    this.body.scrollTop = 0;
  }

  #render() {
    const tabs = this.menus[this.menu];
    for (const b of $('menu-tabs').children) {
      const { tab } = b.dataset;
      const waiting = tab !== this.tab && tabs[tab][2]?.();
      b.setAttribute('aria-selected', String(tab === this.tab));
      b.lastElementChild.hidden = !waiting;
      b.lastElementChild.textContent = waiting || '';
    }
    tabs[this.tab][1](this.body);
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
   * @param {{icon:string, count:number}[]} rewards  what came with it
   */
  levelUp(level, rewards) {
    return showMoment({ icon: 'ui:award', hue: HUE_OF.page.me, title: say(WORDS.moment.level, level), sub: WORDS.moment.levelSub, rewards, autoCloseMs: 3600 });
  }
}

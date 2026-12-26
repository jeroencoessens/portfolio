// The full-screen pages behind the profile and bag buttons. The main view stays nearly text-free; reading happens here.
//   • Profile (bottom-left): Me · Buddy · Walks
//   • Bag (bottom-right): Collection (and from there each species' own page) · Items · Care · Stamps
// A page is a function in the part of the game it's about: the saves go in, its HTML comes out. This file draws it, listens to its buttons and
// leads from one page to the other; only the collection and a species' page keep something themselves, so those are classes.
// The tabs are on top, with a number where something waits; the round X at the bottom goes one step back: from a species to the collection,
// then to the map.

import { svgIcon } from '../../data/screens/icons.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { replay } from '../base/motion.js';
import { Overlay } from '../base/overlay.js';
import { drawPage } from '../base/page.js';
import { closeButton } from '../base/pieces.js';
import { carePage } from '../care/care.js';
import { CollectionPage } from '../collection/collection.js';
import { SpeciesPage } from '../collection/species.js';
import { stampsPage } from '../places/stamps.js';
import { itemsPage } from '../progress/items.js';
import { mePage } from '../progress/me.js';
import { buddyPage } from '../walking/buddy.js';
import { walksPage } from '../walking/walks.js';

const $ = (id) => document.getElementById(id);
const W = WORDS.menus;
const TURNS = ['from-left', 'from-right']; // how a species page comes in
const AFTER_TAP_MS = 300; // on a phone the click comes a moment after your finger left

/** The tabs of each menu: a pictogram, the page (the collection draws itself), and how many things wait there. */
const TABS = {
  profile: {
    me: { icon: 'ui:user-round', page: mePage },
    buddy: { icon: 'ui:paw-print', page: buddyPage },
    walks: { icon: 'ui:footprints', page: walksPage },
  },
  bag: {
    collection: { icon: 'ui:photos', waiting: ({ inventory }) => inventory.count('roll') },
    items: { icon: 'ui:backpack', page: itemsPage },
    care: { icon: 'ui:hand-heart', page: carePage, waiting: ({ care }) => care.readyCount },
    stamps: { icon: 'ui:stamp', page: stampsPage },
  },
};

export class Menus extends Overlay {
  /**
   * Its callbacks: context() → the world now, chooseBuddy(id), release(uid), feed(uid), openRolls(), holdFrames(id, look), picture(entry, look, size) →
   * Promise<url|null>, rescuePlaces() and unstampedNearby() → the nearest places, coloured(hue): the crayon of the page that's open now
   * (data/screens/theme.js), speciesOpened(entry), closed().
   * @param {{collection, inventory, progress, movement, care, passport}} saves
   */
  constructor(saves) {
    super('menu');
    this.saves = saves;
    this.species = { catalog: [], byId: new Map(), info: {} }; // see know()
    this.picking = false; // Buddy tab: showing the picker
    this.last = {}; // the tab each menu had open last
    this.el.innerHTML = `
      <div class="tabs" id="menu-tabs" role="tablist"></div>
      <div class="menu-body" id="menu-body"></div>
      <div class="menu-body menu-species" id="menu-species" hidden></div>
      <button class="toy round low menu-step menu-prev" id="menu-prev" type="button" aria-label="${W.previous}" hidden>${svgIcon('ui:chevron-left')}</button>
      ${closeButton('menu-close')}
      <button class="toy round low menu-step menu-next" id="menu-next" type="button" aria-label="${W.next}" hidden>${svgIcon('ui:chevron-right')}</button>`;
    this.body = $('menu-body');
    this.page = $('menu-species');
    this.collection = new CollectionPage(saves);
    this.speciesPage = new SpeciesPage(this.page, saves, {
      hold: (id, look) => this.handlers.holdFrames(id, look),
      role: (role) => this.#sameRole(role),
      buddy: (id) => this.handlers.chooseBuddy(id),
    });
    $('menu-tabs').addEventListener('click', (e) => {
      const { tab } = e.target.closest('[data-tab]')?.dataset || {};
      if (tab) this.#show(tab);
    });
    this.body.addEventListener('click', (e) => this.#tap(e.target.closest('button')?.dataset || {}));
    $('menu-close').addEventListener('click', () => this.back());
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
  }

  /** The species, once they're loaded: {catalog, byId}, and later {info} (data/wildlife/species-info.js), long before you can open a page. */
  know(species) {
    Object.assign(this.species, species);
  }

  /** What a page gets: the saves, the species, the callbacks, and the world now, which may change while it's open. */
  get #all() {
    const { saves, species, handlers, picking } = this;
    return { ...saves, ...species, ...handlers, picking, ctx: handlers.context() || {}, picture: (id, look, size) => handlers.picture(species.byId.get(id), look, size) };
  }

  /** Open a menu. tab: null = the one that was open last; look: for the collection, see openCollection */
  open(menu, tab = null, look = null) {
    const tabs = TABS[menu];
    this.menu = menu;
    this.el.hidden = false;
    this.el.setAttribute('aria-label', W[menu]);
    $('menu-tabs').innerHTML = Object.entries(tabs)
      .map(([id, { icon }]) => `<button type="button" class="tab" role="tab" data-tab="${id}">${svgIcon(icon, { size: 28 })}${W[id]}<b class="count" hidden></b></button>`)
      .join('');
    $('menu-close').focus({ preventScroll: true });
    this.#show(tab || this.last[menu] || Object.keys(tabs)[0], look);
    replay(this.el, 'open');
  }

  /** One view of the collection (core/collection/field-guide.js SCOPES), with these words in its search field. place: a region, or where you are. */
  openCollection(view, text = '', place = null) {
    this.open('bag', 'collection', [view, text, place]);
  }

  close() {
    if (!this.isOpen) return;
    this.el.hidden = true;
    this.#leaveSpecies();
    this.#leaveTab();
    this.handlers.closed();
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

  /** Draw what's open again (after items change, a level up, a km walked…). */
  refresh() {
    this.late = this.touched;
    if (!this.isOpen || this.el.inert || this.touched) return;
    this.#draw();
    if (!this.page.hidden) this.speciesPage.draw(this.#all);
    this.#keepFocus();
  }

  /** The keyboard stays in here, also when what had the focus is gone. */
  #keepFocus() {
    if (document.activeElement === document.body) this.el.focus({ preventScroll: true });
  }

  /** What the buttons on the pages do. The collection has some of its own. */
  #tap({ go, species, look, buddy, release, feed, act }) {
    const { handlers } = this;
    if (go) this.open(...go.split('/'));
    if (species) this.openSpecies(species, 'from-right', look);
    if (release) handlers.release(release);
    if (feed) handlers.feed(feed);
    if (act === 'rolls') handlers.openRolls();
    if (act === 'pick') this.#pick(!this.picking);
    if (buddy) {
      handlers.chooseBuddy(buddy);
      this.#pick(false);
      this.body.scrollTop = 0;
    }
  }

  #pick(picking) {
    this.picking = picking;
    this.#draw();
  }

  /** A species' own page, over whatever is open. Its arrows step through the list on screen. look: the one to show first. */
  openSpecies(id, turn = 'from-right', look = null) {
    const entry = this.species.byId.get(id);
    if (!entry) return;
    this.speciesId = id;
    if (this.page.hidden) {
      this.cameFor = id;
      $('menu-close').focus({ preventScroll: true });
    }
    this.page.hidden = false;
    this.body.inert = $('menu-tabs').inert = true; // they're still there, under this page
    this.page.replaceChildren();
    this.page.scrollTop = 0;
    this.speciesPage.open(entry, look, this.#all);
    replay(this.page, turn, TURNS);
    this.#drawDock();
    this.#keepFocus();
    this.#colour();
    this.handlers.speciesOpened(entry);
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
    return this.species.catalog.filter((e) => this.saves.collection.knows(e.id)).map((e) => e.id);
  }

  #step(by) {
    const list = this.#list;
    if (list.length < 2) return;
    this.openSpecies(list[(list.indexOf(this.speciesId) + by + list.length) % list.length], by < 0 ? 'from-left' : 'from-right');
  }

  key(e) {
    if (this.page.hidden) return;
    if (e.key === 'ArrowLeft') this.#step(-1);
    if (e.key === 'ArrowRight') this.#step(1);
  }

  /** One step back: from a species to the list, where you were looking last; from the list to the map. */
  back() {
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
    const hue = this.page.hidden ? HUE_OF.page[this.tab] : HUE_OF.role[this.species.byId.get(this.speciesId).role];
    this.el.className = `overlay menu open hue-${hue}`;
    this.handlers.coloured(hue);
  }

  #drawDock() {
    const alone = this.page.hidden || this.#list.length < 2;
    $('menu-prev').hidden = alone;
    $('menu-next').hidden = alone;
    $('menu-close').setAttribute('aria-label', this.page.hidden ? W.close : W.back);
  }

  /** @param {string[]|null} [look]  the collection: its view, what's in its search field, and the region */
  #show(tab, look = null) {
    this.#leaveSpecies();
    this.#drawDock();
    this.#leaveTab();
    if (look) this.collection.show(...look);
    this.tab = tab;
    this.last[this.menu] = tab;
    this.picking = false;
    this.#colour();
    this.#draw();
    this.body.scrollTop = 0;
  }

  #draw() {
    const all = this.#all;
    const tabs = TABS[this.menu];
    for (const b of $('menu-tabs').children) {
      const { tab } = b.dataset;
      const waiting = tab !== this.tab && tabs[tab].waiting?.(all);
      b.setAttribute('aria-selected', String(tab === this.tab));
      b.lastElementChild.hidden = !waiting;
      b.lastElementChild.textContent = waiting || '';
    }
    const { page } = tabs[this.tab];
    if (page) drawPage(this.body, page(all), all.picture);
    else this.collection.draw(this.body, all);
    this.#keepFocus();
  }
}

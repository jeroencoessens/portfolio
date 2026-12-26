// The full-screen pages behind the profile and bag buttons. The main view stays nearly text-free; reading happens here.
//   • Profile (bottom-left): Me · Buddy · Walks
//   • Bag (bottom-right): Collection (and from there each species' own page) · Items · Care · Stamps
// A page is a function in the part of the game it's about: the saves go in, its HTML comes out. This file draws it, listens to its buttons and
// leads from one page to the other; only the collection and a species' page keep something themselves, so those are classes.
// The tabs are on top, with a number where something waits; swipe for the next one, or for the next species (ui/base/swipe.js). The round X at
// the bottom goes one step back: from a species to the collection, then to the map.

import { svgIcon } from '../../data/screens/icons.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { PAIRS } from '../../data/wildlife/pairs.js';
import { replay } from '../base/motion.js';
import { Overlay } from '../base/overlay.js';
import { drawPage } from '../base/page.js';
import { closeButton } from '../base/pieces.js';
import { Swipe } from '../base/swipe.js';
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
const AFTER_TAP_MS = 300; // on a phone the click comes a moment after your finger left

/** The tabs of each menu: a pictogram, the page (the collection draws itself), and how many things wait there. */
const TABS = {
  profile: {
    me: { icon: 'ui:user-round', page: mePage },
    buddy: { icon: 'ui:paw-print', page: buddyPage },
    walks: { icon: 'ui:footprints', page: walksPage },
  },
  bag: {
    collection: { icon: 'ui:photos', waiting: ({ inventory, pairs, collection }) => inventory.count('roll') + pairs.ready(PAIRS, collection).length },
    items: { icon: 'ui:backpack', page: itemsPage },
    care: { icon: 'ui:hand-heart', page: carePage, waiting: ({ care }) => care.readyCount },
    stamps: { icon: 'ui:stamp', page: stampsPage },
  },
};

export class Menus extends Overlay {
  /**
   * Its callbacks: context() → the world now, chooseBuddy(id), release(uid), feed(uid), lookFor(id), joinPair(id), openRolls(), holdFrames(id, look), picture(entry, look, size) →
   * Promise<url|null>, rescuePlaces() and unstampedNearby() → the nearest places, coloured(hue): the crayon of the page that's open now
   * (data/screens/theme.js), speciesOpened(entry), closed().
   * @param {{collection, pairs, lookout, inventory, progress, movement, care, passport, sound}} saves
   */
  constructor(saves) {
    super('menu');
    this.saves = saves;
    this.species = { catalog: [], byId: new Map(), info: {} }; // see know()
    this.list = []; // the species you step through
    this.picking = false; // Buddy tab: showing the picker
    this.last = {}; // the tab each menu had open last
    this.el.innerHTML = `
      <div class="tabs" id="menu-tabs" role="tablist"></div>
      ${'<div class="menu-body" hidden></div>'.repeat(4)}
      <button class="toy round low menu-step menu-prev" id="menu-prev" type="button" aria-label="${W.previous}" hidden>${svgIcon('ui:chevron-left')}</button>
      ${closeButton('menu-close')}
      <button class="toy round low menu-step menu-next" id="menu-next" type="button" aria-label="${W.next}" hidden>${svgIcon('ui:chevron-right')}</button>`;
    this.collection = new CollectionPage(saves);
    // Two of each: the one you're on, and the one that comes in from the side.
    const [body, nextBody, ...species] = this.el.querySelectorAll('.menu-body');
    Object.assign(this, { body, nextBody });
    [this.speciesPage, this.nextSpecies] = species.map((el) => new SpeciesPage(el, saves, {
      hold: (id, look) => this.handlers.holdFrames(id, look),
      role: (role) => this.#sameRole(role),
      buddy: (id) => this.handlers.chooseBuddy(id),
      lookFor: (id) => this.handlers.lookFor(id),
      pair: (id) => this.openPair(id),
    }));
    this.swipe = new Swipe(this.el, {
      page: () => (this.page.hidden ? this.body : this.page),
      beside: (way, tab) => (this.page.hidden ? this.#tabBeside(way, tab) : this.#speciesBeside(way)),
      turned: () => (this.page.hidden ? this.#turnTab() : this.#turnSpecies()),
      left: (page) => this.#clear(page),
    });
    $('menu-tabs').addEventListener('click', (e) => {
      const { tab } = e.target.closest('[data-tab]')?.dataset || {};
      if (tab) this.#toTab(tab);
    });
    for (const el of [body, nextBody]) el.addEventListener('click', (e) => this.#tap(e.target.closest('button')?.dataset || {}));
    $('menu-close').addEventListener('click', () => this.back());
    $('menu-prev').addEventListener('click', () => this.swipe.go(-1));
    $('menu-next').addEventListener('click', () => this.swipe.go(1));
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

  /** The species' page, over the tab you came from; hidden: there's none open. */
  get page() {
    return this.speciesPage.el;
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

  /** One view of the collection (ui/collection/collection.js), with these words in its search field. place: a region, or where you are. */
  openCollection(view, text = '', place = null) {
    this.open('bag', 'collection', [view, text, place]);
  }

  /** The pairs, with this one open. */
  openPair(id) {
    this.openCollection('pairs', id);
    this.body.querySelector('[data-pair][open]')?.scrollIntoView({ block: 'center' });
  }

  close() {
    if (!this.isOpen) return;
    this.el.hidden = true;
    this.#leaveSpecies();
    this.#clear(this.body);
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
  }

  /** The keyboard stays in here, also when what had the focus is gone. */
  #keepFocus() {
    if (document.activeElement === document.body) this.el.focus({ preventScroll: true });
  }

  /** What the buttons on the pages do. The collection has some of its own. */
  #tap({ go, species, look, buddy, release, feed, lookout, join, face, act }) {
    const { handlers } = this;
    if (go) {
      const [menu, tab, ...where] = go.split('/');
      this.open(menu, tab, where.length ? where : null);
    }
    if (species) this.openSpecies(species, look);
    if (release) handlers.release(release);
    if (feed) handlers.feed(feed);
    if (lookout) handlers.lookFor(lookout);
    if (join) handlers.joinPair(join);
    if (face) {
      this.close();
      handlers.faceTo(face);
    }
    if (act === 'rolls') handlers.openRolls();
    if (act === 'pick') this.#pick(!this.picking);
    if (act === 'sound') {
      this.saves.sound.toggle();
      this.#draw();
    }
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

  /**
   * A species' own page, over whatever is open. Swiping and its arrows step through the collection's list when it's in there, otherwise
   * through everything you know. look: the one to show first.
   */
  openSpecies(id, look = null) {
    const { byId, catalog } = this.species;
    const entry = byId.get(id);
    if (!entry) return;
    this.swipe.settle();
    const { ids } = this.collection;
    this.list = this.tab === 'collection' && ids.includes(id) ? ids : catalog.filter((e) => this.saves.collection.knows(e.id)).map((e) => e.id);
    if (this.page.hidden) {
      this.cameFor = id;
      $('menu-close').focus({ preventScroll: true });
    }
    this.body.inert = $('menu-tabs').inert = true; // they're still there, under this page
    this.#clear(this.page);
    this.#drawSpecies(this.speciesPage, entry, look);
    this.page.hidden = false;
    this.page.scrollTop = 0;
    replay(this.page, 'from-right');
    this.#onSpecies();
  }

  #drawSpecies(page, entry, look = null) {
    page.el.className = `menu-body wide menu-species hue-${HUE_OF.role[entry.role]}`;
    page.open(entry, look, this.#all);
  }

  #onSpecies() {
    this.#drawDock();
    this.#keepFocus();
    this.#colour();
    this.handlers.speciesOpened(this.speciesPage.entry);
  }

  /** Who else does that for nature: in the list you came from (from a pair: who lives here), otherwise in your film. */
  #sameRole(role) {
    const { view, place } = this.collection;
    const list = this.tab !== 'collection' ? 'mine' : view === 'pairs' ? 'region' : view;
    this.openCollection(list, this.collection.wordOf('role', role), place);
  }

  /** The species on that side; after the last one the first. */
  #speciesBeside(way) {
    const { list } = this;
    if (list.length < 2) return null;
    this.#drawSpecies(this.nextSpecies, this.species.byId.get(list.at((list.indexOf(this.speciesPage.entry.id) + way) % list.length)));
    return this.nextSpecies.el;
  }

  #turnSpecies() {
    [this.speciesPage, this.nextSpecies] = [this.nextSpecies, this.speciesPage];
    this.#onSpecies();
  }

  /** The arrow keys do what the arrows and a swipe do. */
  key(e) {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (way && !e.target.closest('input')) this.swipe.go(way);
  }

  /** One step back: from a species to the list, where you were looking last; from the list to the map. */
  back() {
    if (this.page.hidden) return this.close();
    this.#leaveSpecies();
    this.#colour();
    this.#drawDock();
    const { id } = this.speciesPage.entry;
    const frame = this.body.querySelector(`.frame [data-species="${id}"]`);
    if (id !== this.cameFor) frame?.scrollIntoView({ block: 'nearest' }); // you may have stepped a long way
    frame?.focus({ preventScroll: true });
    this.#keepFocus();
  }

  #leaveSpecies() {
    this.swipe.settle();
    this.page.hidden = true;
    this.#clear(this.page);
    this.body.inert = $('menu-tabs').inert = false;
  }

  /** A page goes, and its pictures with it. */
  #clear(page) {
    if (page.contains(this.collection.page)) this.collection.rest();
    page.replaceChildren();
    this.#keepFocus();
  }

  /** The crayon of the page: a tab has its own, a species that of what it does for nature. */
  #colour() {
    const hue = this.page.hidden ? HUE_OF.page[this.tab] : HUE_OF.role[this.speciesPage.entry.role];
    this.el.className = `overlay menu open hue-${hue}`;
    this.handlers.coloured(hue);
  }

  #drawDock() {
    const alone = this.page.hidden || this.list.length < 2;
    $('menu-prev').hidden = alone;
    $('menu-next').hidden = alone;
    $('menu-close').setAttribute('aria-label', this.page.hidden ? W.close : W.back);
  }

  /** A tab, at once. @param {string[]|null} [look]  the collection: its view, what's in its search field, and the region */
  #show(tab, look = null) {
    this.#leaveSpecies();
    this.#clear(this.body);
    if (look) this.collection.show(...look);
    this.body.hidden = false;
    this.#onTab(tab);
    this.body.scrollTop = 0;
  }

  /** You tapped a tab: it comes in from its own side. The one you're on: from the top again. */
  #toTab(tab) {
    const all = Object.keys(TABS[this.menu]);
    const way = Math.sign(all.indexOf(tab) - all.indexOf(this.tab));
    if (way) this.swipe.go(way, tab);
    else this.#show(tab);
  }

  /** The tab on that side, or this one further on. */
  #tabBeside(way, tab) {
    const all = Object.keys(TABS[this.menu]);
    this.nextTab = tab || all[all.indexOf(this.tab) + way];
    if (!this.nextTab) return null;
    this.#drawTab(this.nextBody, this.nextTab);
    return this.nextBody;
  }

  #turnTab() {
    [this.body, this.nextBody] = [this.nextBody, this.body];
    this.#onTab(this.nextTab);
  }

  #onTab(tab) {
    this.tab = this.last[this.menu] = tab;
    this.picking = false;
    this.#drawDock();
    this.#colour();
    this.#draw();
  }

  #drawTab(el, tab) {
    const all = this.#all;
    const { page } = TABS[this.menu][tab];
    el.className = `menu-body hue-${HUE_OF.page[tab]}${page ? '' : ' wide'}`;
    if (page) drawPage(el, page(all), all.picture);
    else this.collection.draw(el, all);
  }

  /** The tab you're on, and the band with all of them. */
  #draw() {
    const tabs = TABS[this.menu];
    for (const b of $('menu-tabs').children) {
      const { tab } = b.dataset;
      const waiting = tab !== this.tab && tabs[tab].waiting?.(this.saves);
      b.setAttribute('aria-selected', String(tab === this.tab));
      b.lastElementChild.hidden = !waiting;
      b.lastElementChild.textContent = waiting || '';
    }
    this.#drawTab(this.body, this.tab);
    this.#keepFocus();
  }
}

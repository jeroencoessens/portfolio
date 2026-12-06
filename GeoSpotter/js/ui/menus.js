// The menu sheet behind the profile and bag buttons (a bottom sheet on phones, a centred card on
// wide screens). The main view stays nearly text-free; reading happens here. Each tab is its own
// module in ui/tabs/; this file only frames them and routes between them.
//   • Profile (bottom-left): Me · Buddy · Walks
//   • Bag (bottom-right): Items · Care · Stickers · Stamps
// Plus the level-up card (a moment, ui/moment.js).
//
// Data comes in as services (read-only here); actions go out through handlers registered with
// on(): chooseBuddy(id), release(uid), rescuePlaces() → [...], unstampedNearby() → [...].

import { svgIcon } from '../data/icons.js';
import { showMoment } from './moment.js';
import { esc } from './format.js';
import { renderMe } from './tabs/me.js';
import { renderBuddy } from './tabs/buddy.js';
import { renderWalks } from './tabs/walks.js';
import { renderItems } from './tabs/items.js';
import { renderCare } from './tabs/care.js';
import { renderStamps } from './tabs/stamps.js';
import { StickerBook } from './tabs/stickers.js';

const $ = (id) => document.getElementById(id);

export class Menus {
  /** @param {{cfg, collection, inventory, progress, movement, passport}} services */
  constructor(services) {
    this.s = services;
    this.cfg = services.cfg;
    this.catalog = [];
    this.byId = new Map();
    this.handlers = {};
    this.ctx = {};
    this.picking = false; // Buddy tab: showing the picker
    this.sheet = $('sheet');
    this.sheet.innerHTML = `
      <div class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div class="sheet-head">
          <h2 id="sheet-title"></h2>
          <button class="btn-round btn-small-round" id="sheet-close" type="button" aria-label="Close">${svgIcon('ui:x', { size: 20 })}</button>
        </div>
        <div class="sheet-tabs" id="sheet-tabs" role="tablist"></div>
        <div class="sheet-body" id="sheet-body"></div>
        <div class="sheet-guide" id="sheet-guide" hidden></div>
      </div>`;
    this.stickers = new StickerBook({ cfg: this.cfg, collection: services.collection, container: $('sheet-guide') });
    $('sheet-close').addEventListener('click', () => this.close());
    this.sheet.addEventListener('click', (e) => e.target === this.sheet && this.close());
    this.sheet.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close();
      e.stopPropagation();
    });

    // id → [icon, label, render(bodyElement)]. The sticker book has its own container.
    this.menus = {
      profile: {
        title: 'Profile',
        icon: 'ui:user-round',
        tabs: {
          me: ['ui:user-round', 'Me', (el) => renderMe(el, { ...this.s, catalog: this.catalog, ctx: this.ctx })],
          buddy: ['ui:paw-print', 'Buddy', (el) => this.#renderBuddy(el)],
          walks: ['ui:footprints', 'Walks', (el) => renderWalks(el, { cfg: this.cfg, movement: this.s.movement })],
        },
      },
      bag: {
        title: 'Bag',
        icon: 'ui:backpack',
        tabs: {
          items: ['ui:package', 'Items', (el) => renderItems(el, this.s)],
          care: ['ui:hand-heart', 'Care', (el) => renderCare(el, { cfg: this.cfg, movement: this.s.movement, byId: this.byId, places: this.handlers.rescuePlaces?.() || [] }, { release: (uid) => this.handlers.release?.(uid) })],
          stickers: ['ui:sticker', 'Stickers', null],
          stamps: ['ui:stamp', 'Stamps', (el) => renderStamps(el, { cfg: this.cfg, passport: this.s.passport, progress: this.s.progress, nearby: this.handlers.unstampedNearby?.() || [] })],
        },
      },
    };
  }

  /** Register callbacks: chooseBuddy(id), release(uid), rescuePlaces(), unstampedNearby(). */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  setCatalog(catalog) {
    this.catalog = catalog;
    this.byId = new Map(catalog.map((e) => [e.id, e]));
    this.stickers.setCatalog(catalog);
  }

  get isOpen() {
    return !this.sheet.hidden;
  }

  /** @param {{ctx:object, tab?:string}} o */
  openProfile({ ctx, tab = 'me' }) {
    this.#open('profile', tab, ctx);
  }

  openBag(tab = 'items', ctx = {}) {
    this.#open('bag', tab, ctx);
  }

  close() {
    this.sheet.hidden = true;
    this.current = null;
  }

  /** Re-render the open tab (after items change, a level up, a km walked…). */
  refresh() {
    if (!this.sheet.hidden && this.current) this.#render();
  }

  #open(menu, tab, ctx) {
    const M = this.menus[menu];
    this.current = menu;
    this.tab = M.tabs[tab] ? tab : Object.keys(M.tabs)[0];
    this.ctx = ctx || {};
    this.picking = false;
    $('sheet-title').innerHTML = `${svgIcon(M.icon, { size: 22 })}<span>${esc(M.title)}</span>`;
    const tabs = $('sheet-tabs');
    tabs.innerHTML = Object.entries(M.tabs)
      .map(([id, [icon, label]]) => `<button type="button" role="tab" data-tab="${id}">${svgIcon(icon, { size: 16 })}${label}</button>`)
      .join('');
    tabs.querySelectorAll('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        this.tab = b.dataset.tab;
        this.picking = false;
        this.#render();
      })
    );
    this.sheet.hidden = false;
    $('sheet-close').focus({ preventScroll: true });
    this.#render();
  }

  #render() {
    $('sheet-tabs').querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === this.tab)));
    const render = this.menus[this.current].tabs[this.tab][2];
    const body = $('sheet-body');
    $('sheet-guide').hidden = !!render;
    body.hidden = !render;
    if (render) render(body);
    else this.stickers.render(this.ctx);
  }

  #renderBuddy(el) {
    renderBuddy(el, { cfg: this.cfg, movement: this.s.movement, collection: this.s.collection, catalog: this.catalog, picking: this.picking }, {
      choose: (id) => {
        this.picking = false;
        this.handlers.chooseBuddy?.(id);
        this.#render();
      },
      togglePicker: () => {
        this.picking = !this.picking;
        this.#render();
      },
    });
  }

  /**
   * The level-up card; resolves when dismissed (tap) or after a few seconds.
   * @param {number} level
   * @param {Record<string, number>} gift  items added
   * @param {{icon:string, color:string, count:number|string}[]} extra  e.g. a foster care slot
   */
  levelUp(level, gift, extra = []) {
    const rewards = Object.entries(gift).map(([id, n]) => ({ icon: this.cfg.ITEMS[id]?.icon || 'ui:gift', color: this.cfg.ITEMS[id]?.color, count: n }));
    return showMoment({ icon: 'ui:award', tint: '#e7a800', kicker: 'Level', title: String(level), big: true, rewards: [...rewards, ...extra], autoCloseMs: 3600 });
  }
}

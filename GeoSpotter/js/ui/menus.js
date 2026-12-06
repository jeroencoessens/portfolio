// Menus behind the HUD buttons. The main view stays nearly text-free; reading happens here.
//   • Profile (bottom-left): Me (level, stats) · Buddy (your walking buddy) · Walks (goals, calendar, badges)
//   • Bag (bottom-right): Items · Care (rescued animals recovering) · Sticker book · Places
//   • Context (top-left): where and when you are, and what that means for wildlife.
//   • Level up: a moment card (ui/moment.js).

import { svgIcon } from '../data/icons.js';
import { FieldGuideUI, REALM_NAMES } from './field-guide.js';
import { renderBuddy, renderCare, renderWalks } from './walks-ui.js';
import { showMoment } from './moment.js';
import { xpForLevel } from '../core/progress.js';
import { esc, cap, km } from './format.js';

const $ = (id) => document.getElementById(id);

export const SEASON_ICON = { spring: 'ui:sprout', summer: 'ui:sun', autumn: 'ui:leaf', winter: 'ui:snowflake' };
export const DAYLIGHT_ICON = { day: 'ui:sun', twilight: 'ui:sunset', night: 'ui:moon' };
export const WEATHER_ICON = { clear: 'ui:sun', cloudy: 'ui:cloud', fog: 'ui:cloud-fog', rain: 'ui:cloud-rain', snow: 'ui:cloud-snow', storm: 'ui:cloud-lightning' };
// One line each on what the world state means for the game (shown in the context menu).
const SEASON_NOTE = {
  spring: ['ui:sprout', 'Spring: birds sing and nest, flowers open, frogs gather at ponds.'],
  summer: ['ui:sun', 'Summer: long days, butterflies, bees and dragonflies everywhere.'],
  autumn: ['ui:leaf', 'Autumn: mushrooms and berries; many birds head south.'],
  winter: ['ui:snowflake', 'Winter: insects hide and hedgehogs and bats sleep; birds and winter fungi are easier to spot.'],
};
const DAYLIGHT_NOTE = {
  day: ['ui:sun', 'Day: most birds and butterflies are about.'],
  twilight: ['ui:sunset', 'Dawn and dusk: the bird chorus; deer and bats come out.'],
  night: ['ui:moon', 'Night: owls, bats, foxes, badgers and moths.'],
};
const WEATHER_NOTE = {
  rain: ['ui:cloud-rain', 'Rain: snails, frogs, toads and some mushrooms come out (extra spawns).'],
  storm: ['ui:cloud-lightning', 'Storm: dark skies and heavy rain. Stay safe out there.'],
  snow: ['ui:cloud-snow', 'Snow: the ground turns white and ponds freeze. Look for tracks and winter birds.'],
  clear: ['ui:sun', 'Sunny: butterflies and lizards come out to bask (extra spawns).'],
  fog: ['ui:cloud-fog', 'Fog: misty views; the usual wildlife for the time of day.'],
};
const ZONE_NAMES = { tropical: 'Tropical', subtropical: 'Subtropical', temperate: 'Temperate', boreal: 'Boreal', polar: 'Polar', alpine: 'Alpine' };

const PROFILE_TABS = [
  ['me', 'ui:user-round', 'Me'],
  ['buddy', 'ui:paw-print', 'Buddy'],
  ['walks', 'ui:footprints', 'Walks'],
];
const BAG_TABS = [
  ['items', 'ui:package', 'Items'],
  ['care', 'ui:hand-heart', 'Care'],
  ['stickers', 'ui:sticker', 'Stickers'],
  ['places', 'ui:map', 'Places'],
];

export class Menus {
  /** @param {{cfg, collection, inventory, progress, movement}} o */
  constructor({ cfg, collection, inventory, progress, movement }) {
    this.cfg = cfg;
    this.collection = collection;
    this.inventory = inventory;
    this.progress = progress;
    this.movement = movement;
    this.catalog = [];
    this.byId = new Map();
    this.handlers = {};
    this.sheet = $('sheet');
    this.pop = $('ctxpop');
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
    this.guide = new FieldGuideUI({ cfg, collection, container: $('sheet-guide') });
    $('sheet-close').addEventListener('click', () => this.close());
    this.sheet.addEventListener('click', (e) => e.target === this.sheet && this.close());
    this.sheet.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close();
      e.stopPropagation();
    });
    this.pop.addEventListener('click', () => this.closeContext());
  }

  /** Register callbacks: chooseBuddy(speciesId), release(patientUid), rescuePlaces() → nearby places with an animal waiting. */
  on(handlers) {
    Object.assign(this.handlers, handlers);
  }

  setCatalog(catalog) {
    this.catalog = catalog;
    this.byId = new Map(catalog.map((e) => [e.id, e]));
    this.guide.setCatalog(catalog);
  }

  get isOpen() {
    return !this.sheet.hidden || !this.pop.hidden;
  }

  close() {
    this.sheet.hidden = true;
    this.current = null;
  }

  #open(title, icon) {
    this.closeContext();
    $('sheet-title').innerHTML = `${svgIcon(icon, { size: 22 })}<span>${esc(title)}</span>`;
    this.sheet.hidden = false;
    $('sheet-close').focus({ preventScroll: true });
  }

  #tabs(list, active, onPick) {
    const el = $('sheet-tabs');
    el.innerHTML = list
      .map(([id, icon, label]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === active}">${svgIcon(icon, { size: 16 })}${label}</button>`)
      .join('');
    el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => onPick(b.dataset.tab)));
  }

  get #tab() {
    return $('sheet-tabs').querySelector('[aria-selected="true"]')?.dataset.tab;
  }

  /** Re-render the open menu (after items change, a level up, a km walked…). */
  refresh() {
    if (this.sheet.hidden) return;
    if (this.current === 'bag') this.#renderBag(this.#tab || 'items');
    if (this.current === 'profile') this.#renderProfile(this.#tab || 'me');
  }

  // --- profile -----------------------------------------------------------------------------

  /** @param {{ctx:object, tab?:'me'|'buddy'|'walks'}} o */
  openProfile({ ctx, tab = 'me' }) {
    this.current = 'profile';
    this.ctx = ctx;
    this.picking = false;
    this.#open('Profile', 'ui:user-round');
    this.#tabs(PROFILE_TABS, tab, (t) => this.openProfile({ ctx: this.ctx, tab: t }));
    this.#renderProfile(tab);
  }

  #renderProfile(tab) {
    $('sheet-guide').hidden = true;
    const body = $('sheet-body');
    body.hidden = false;
    const d = { cfg: this.cfg, movement: this.movement, collection: this.collection, catalog: this.catalog, picking: this.picking };
    if (tab === 'buddy') {
      return renderBuddy(body, d, {
        choose: (id) => {
          this.picking = false;
          this.handlers.chooseBuddy?.(id);
          this.#renderProfile('buddy');
        },
        togglePicker: () => {
          this.picking = !this.picking;
          this.#renderProfile('buddy');
        },
      });
    }
    if (tab === 'walks') return renderWalks(body, d);

    const p = this.progress;
    const xp = p.total;
    const L = p.level;
    const a = xpForLevel(L);
    const b = xpForLevel(L + 1);
    const s = p.data.stats;
    const ctx = this.ctx || {};
    const inRealm = this.catalog.filter((e) => e.realms.includes('*') || e.realms.includes(ctx.realm));
    const found = inRealm.filter((e) => this.collection.has(e.id)).length;
    const stat = (icon, value, label) => `<div class="stat">${svgIcon(icon, { size: 22 })}<b>${value}</b><span>${label}</span></div>`;
    body.innerHTML = `
      <div class="level-card">
        <div class="level-num"><span>Level</span><b>${L}</b></div>
        <div class="level-bar"><i style="width:${Math.round(((xp - a) / (b - a)) * 100)}%"></i></div>
        <p>${xp - a} / ${b - a} XP to level ${L + 1}</p>
      </div>
      <div class="stats">
        ${stat('ui:sticker', `${found}/${inRealm.length}`, 'species here')}
        ${stat('ui:eye', s.observed || 0, 'observations')}
        ${stat('ui:hand', s.visited || 0, 'stops visited')}
        ${stat('ui:paw-print', s.cleared || 0, 'areas cleared')}
        ${stat('ui:lock-open', s.acted || 0, 'liberated')}
        ${stat('ui:heart', s.released || 0, 'released')}
        ${stat('ui:footprints', km(this.movement.data.totalM), 'walked')}
        ${stat('ui:route', km(this.movement.weekM), 'this week')}
        ${stat('ui:medal', this.movement.data.badges.length, 'badges')}
      </div>`;
  }

  // --- bag ---------------------------------------------------------------------------------

  openBag(tab = 'items', ctx = {}) {
    this.current = 'bag';
    this.ctx = ctx;
    this.#open('Bag', 'ui:backpack');
    this.#tabs(BAG_TABS, tab, (t) => this.openBag(t, this.ctx));
    this.#renderBag(tab);
  }

  #renderBag(tab) {
    const guide = $('sheet-guide');
    const body = $('sheet-body');
    guide.hidden = tab !== 'stickers';
    body.hidden = tab === 'stickers';
    if (tab === 'stickers') return this.guide.render(this.ctx);
    if (tab === 'care') {
      const places = this.handlers.rescuePlaces?.() || [];
      return renderCare(body, { cfg: this.cfg, movement: this.movement, byId: this.byId, places }, { release: (uid) => this.handlers.release?.(uid) });
    }
    if (tab === 'items') {
      const cur = Object.entries(this.cfg.ITEMS).filter(([, it]) => it.currency);
      const items = Object.entries(this.cfg.ITEMS).filter(([, it]) => !it.currency);
      const level = this.progress.level;
      body.innerHTML = `${cur
        .map(([id, it]) => `<div class="currency" style="--c:${it.color}">${svgIcon(it.icon, { size: 26, color: it.color })}<b>${this.inventory.count(id).toLocaleString()}</b><span>${esc(it.label)}</span><small>${esc(it.about)}</small></div>`)
        .join('')}
        <ul class="items">${items
          .map(([id, it]) => {
            const n = this.inventory.count(id);
            const locked = (it.minLevel || 0) > level;
            return `<li class="item${n ? '' : ' empty'}" style="--c:${it.color}">
            <span class="item-art">${svgIcon(it.icon, { size: 30, color: it.color })}</span>
            <b>${n}<small>/${it.max}</small></b>
            <span class="item-name">${esc(it.label)}</span>
            <span class="item-about">${esc(locked ? `From level ${it.minLevel}. ${it.about}` : it.about)}</span>
          </li>`;
          })
          .join('')}</ul>`;
      return;
    }
    // places
    const P = this.progress.data;
    const liberated = Object.keys(P.done).length;
    const cleared = Object.keys(P.cleared).length;
    const visitedNow = Object.values(P.visits).filter((t) => Date.now() - t < this.cfg.GAME.VISIT_COOLDOWN_MS).length;
    body.innerHTML = `
      <div class="stats">
        <div class="stat">${svgIcon('ui:lock-open', { size: 22 })}<b>${liberated}</b><span>places liberated</span></div>
        <div class="stat">${svgIcon('ui:paw-print', { size: 22 })}<b>${cleared}</b><span>areas cleared today</span></div>
        <div class="stat">${svgIcon('ui:hourglass', { size: 22 })}<b>${visitedNow}</b><span>stops cooling down</span></div>
      </div>
      <p class="muted">Visit a stop, then observe every animal and plant near it to clear the area: animals come out and roam there for a while.</p>`;
  }

  // --- context popover -------------------------------------------------------------------------

  /** @param {{ctx:object, biome:string|null|undefined}} o */
  openContext({ ctx, biome }) {
    if (!ctx) return;
    this.close();
    const B = this.cfg.BIOMES[biome];
    const wet = ctx.weather || 'unknown';
    const tile = (icon, big, small, cls = '') => `<div class="ctx-tile ${cls}">${svgIcon(icon, { size: 30 })}<b>${esc(big)}</b><span>${esc(small)}</span></div>`;
    const temp = ctx.tempC !== null && ctx.tempC !== undefined ? `${ctx.tempC} °C` : '';
    const notes = [SEASON_NOTE[ctx.season], DAYLIGHT_NOTE[ctx.daylight], WEATHER_NOTE[ctx.weather]].filter(Boolean);
    const row = (icon, label, value) => `<li>${svgIcon(icon, { size: 18 })}<span>${label}</span><b>${esc(value)}</b></li>`;
    const outNow = [
      ...new Map(
        this.catalog
          .filter((e) => (e.realms.includes('*') || e.realms.includes(ctx.realm)) && e.seasons.includes(ctx.season) && e.time.includes(ctx.daylight) && (!biome || e.biomes.includes(biome)))
          .map((e) => [e.art, e])
      ).values(),
    ].slice(0, 10);
    this.pop.innerHTML = `
      <div class="pop-panel" role="dialog" aria-label="Where and when">
        <div class="ctx-tiles">
          ${tile(SEASON_ICON[ctx.season], cap(ctx.season), ZONE_NAMES[ctx.zone] || '', `season-${ctx.season}`)}
          ${tile(DAYLIGHT_ICON[ctx.daylight], cap(ctx.daylight), ctx.hemisphere === 'south' ? 'Southern hemisphere' : 'Northern hemisphere', `time-${ctx.daylight}`)}
          ${tile(WEATHER_ICON[ctx.weather] || 'ui:cloud-sun', temp || cap(wet), temp ? cap(wet) : 'Weather', `weather-${wet}`)}
        </div>
        <p class="pop-sub">What this means</p>
        <ul class="ctx-notes">${notes.map(([icon, text]) => `<li>${svgIcon(icon, { size: 18 })}<span>${esc(text)}</span></li>`).join('')}</ul>
        <ul class="ctx-rows">
          ${row(B?.icon || 'ui:map-pin', 'Here', B ? B.label : biome === null ? 'Built-up (no wildlife)' : 'Loading map…')}
          ${row('ui:globe', 'Region', REALM_NAMES[ctx.realm] || ctx.realm)}
        </ul>
        ${outNow.length ? `<p class="pop-sub">Out now ${B ? `in this ${esc(B.label.toLowerCase())}` : 'here'}</p><div class="out-now">${outNow.map((e) => `<span style="--tint:${e.tint}" title="${esc(this.cfg.GROUPS[e.group] || '')}">${svgIcon(`art:${e.art}`, { size: 22, color: '#fff' })}</span>`).join('')}</div>` : ''}
      </div>`;
    this.pop.hidden = false;
  }

  closeContext() {
    this.pop.hidden = true;
  }

  // --- level up ----------------------------------------------------------------------------------

  /**
   * A short celebration; resolves when dismissed (tap) or after a few seconds.
   * @param {number} level
   * @param {Record<string, number>} gift  items added
   * @param {{icon:string, color:string, count:number|string}[]} extra  e.g. a foster care slot
   */
  levelUp(level, gift, extra = []) {
    const rewards = Object.entries(gift).map(([id, n]) => ({ icon: this.cfg.ITEMS[id]?.icon || 'ui:gift', color: this.cfg.ITEMS[id]?.color, count: n }));
    return showMoment({ icon: 'ui:award', tint: '#e7a800', kicker: 'Level', title: String(level), big: true, rewards: [...rewards, ...extra], autoCloseMs: 3600 });
  }
}

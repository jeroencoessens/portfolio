// Menus behind the HUD buttons. The main view stays nearly text-free; reading happens here.
//   • Profile (bottom-left): level, XP, stats, distance walked per biome.
//   • Bag (bottom-right): items, sticker book (field guide), places.
//   • Context (top-left): where and when you are, and what that means for wildlife.
//   • Level up: a short celebration card.

import { svgIcon } from '../data/icons.js';
import { FieldGuideUI, REALM_NAMES } from './field-guide.js';
import { xpForLevel } from '../core/progress.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
const km = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);

export const SEASON_ICON = { spring: 'ui:sprout', summer: 'ui:sun', autumn: 'ui:leaf', winter: 'ui:snowflake' };
export const DAYLIGHT_ICON = { day: 'ui:sun', twilight: 'ui:sunset', night: 'ui:moon' };
export const WEATHER_ICON = { clear: 'ui:sun', cloudy: 'ui:cloud', fog: 'ui:cloud-fog', rain: 'ui:cloud-rain', snow: 'ui:cloud-snow', storm: 'ui:cloud-lightning' };
const ZONE_NAMES = { tropical: 'Tropical', subtropical: 'Subtropical', temperate: 'Temperate', boreal: 'Boreal', polar: 'Polar', alpine: 'Alpine' };

export class Menus {
  /**
   * @param {{cfg, collection, inventory, progress, onClose?:Function}} o
   */
  constructor({ cfg, collection, inventory, progress }) {
    this.cfg = cfg;
    this.collection = collection;
    this.inventory = inventory;
    this.progress = progress;
    this.catalog = [];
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

  setCatalog(catalog) {
    this.catalog = catalog;
    this.guide.setCatalog(catalog);
  }

  get isOpen() {
    return !this.sheet.hidden || !this.pop.hidden;
  }

  close() {
    this.sheet.hidden = true;
    this.current = null;
    this.onClose?.();
  }

  #open(title, icon) {
    this.closeContext();
    $('sheet-title').innerHTML = `${svgIcon(icon, { size: 22 })}<span>${esc(title)}</span>`;
    this.sheet.hidden = false;
    $('sheet-close').focus({ preventScroll: true });
  }

  // --- profile -----------------------------------------------------------------------------

  /** @param {{ctx:object, walked:Record<string,number>}} o */
  openProfile({ ctx }) {
    this.current = 'profile';
    this.#open('Profile', 'ui:user-round');
    $('sheet-tabs').innerHTML = '';
    $('sheet-guide').hidden = true;
    const p = this.progress;
    const xp = p.total;
    const L = p.level;
    const a = xpForLevel(L);
    const b = xpForLevel(L + 1);
    const s = p.data.stats;
    const inRealm = this.catalog.filter((e) => e.realms.includes('*') || e.realms.includes(ctx?.realm));
    const found = inRealm.filter((e) => this.collection.has(e.id)).length;
    const walked = Object.entries(this.collection.data.walked).sort((x, y) => y[1] - x[1]);
    const total = walked.reduce((t, [, m]) => t + m, 0);
    const max = walked[0]?.[1] || 1;
    const stat = (icon, value, label) => `<div class="stat">${svgIcon(icon, { size: 22 })}<b>${value}</b><span>${label}</span></div>`;
    $('sheet-body').innerHTML = `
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
        ${stat('ui:footprints', km(total), 'walked')}
      </div>
      ${
        walked.length
          ? `<h3>Walked per biome</h3><ul class="bars">${walked
              .map(([biome, m]) => {
                const B = this.cfg.BIOMES[biome] || {};
                return `<li>${svgIcon(B.icon || 'ui:map-pin', { size: 16 })}<span>${esc(B.label || biome)}</span><i style="width:${Math.max(4, (m / max) * 100)}%;background:${B.color || '#8aa094'}"></i><em>${km(m)}</em></li>`;
              })
              .join('')}</ul>`
          : '<p class="muted">Walk with GPS on to log distance per biome.</p>'
      }`;
  }

  // --- bag ---------------------------------------------------------------------------------

  openBag(tab = 'items', ctx = {}) {
    this.current = 'bag';
    this.ctx = ctx;
    this.#open('Bag', 'ui:backpack');
    const tabs = [
      ['items', 'ui:package', 'Items'],
      ['stickers', 'ui:sticker', 'Sticker book'],
      ['places', 'ui:map', 'Places'],
    ];
    $('sheet-tabs').innerHTML = tabs
      .map(([id, icon, label]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === tab}">${svgIcon(icon, { size: 16 })}${label}</button>`)
      .join('');
    $('sheet-tabs').querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => this.openBag(b.dataset.tab, this.ctx)));
    this.#renderBagTab(tab);
  }

  #renderBagTab(tab) {
    const guide = $('sheet-guide');
    const body = $('sheet-body');
    guide.hidden = tab !== 'stickers';
    body.hidden = tab === 'stickers';
    if (tab === 'stickers') return this.guide.render(this.ctx);
    if (tab === 'items') {
      body.innerHTML = `<ul class="items">${Object.entries(this.cfg.ITEMS)
        .map(([id, it]) => {
          const n = this.inventory.count(id);
          return `<li class="item${n ? '' : ' empty'}" style="--c:${it.color}">
            <span class="item-art">${svgIcon(it.icon, { size: 30, color: it.color })}</span>
            <b>${n}<small>/${it.max}</small></b>
            <span class="item-name">${esc(it.label)}</span>
            <span class="item-about">${esc(it.about)}</span>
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

  /** Re-render the open menu (after items change, a level up…). */
  refresh() {
    if (this.sheet.hidden) return;
    if (this.current === 'bag') {
      const tab = $('sheet-tabs').querySelector('[aria-selected="true"]')?.dataset.tab || 'items';
      this.#renderBagTab(tab);
    }
  }

  // --- context popover -------------------------------------------------------------------------

  /** @param {{ctx:object, biome:string|null|undefined}} o */
  openContext({ ctx, biome }) {
    if (!ctx) return;
    this.close();
    const B = this.cfg.BIOMES[biome];
    const row = (icon, label, value) => `<li>${svgIcon(icon, { size: 18 })}<span>${label}</span><b>${esc(value)}</b></li>`;
    const outNow = [...new Map(
      this.catalog
        .filter((e) => (e.realms.includes('*') || e.realms.includes(ctx.realm)) && e.seasons.includes(ctx.season) && e.time.includes(ctx.daylight) && (!biome || e.biomes.includes(biome)))
        .map((e) => [e.art, e])
    ).values()].slice(0, 8);
    this.pop.innerHTML = `
      <div class="pop-panel" role="dialog" aria-label="Where and when">
        <ul class="ctx-rows">
          ${row(B?.icon || 'ui:map-pin', 'Here', B ? B.label : biome === null ? 'Built-up' : '…')}
          ${row(SEASON_ICON[ctx.season], 'Season', cap(ctx.season))}
          ${row(DAYLIGHT_ICON[ctx.daylight], 'Time', cap(ctx.daylight))}
          ${row(WEATHER_ICON[ctx.weather] || 'ui:cloud-sun', 'Weather', ctx.weather ? `${cap(ctx.weather)}${ctx.tempC !== null && ctx.tempC !== undefined ? ` · ${ctx.tempC} °C` : ''}` : 'Unknown')}
          ${row('ui:globe', 'Region', REALM_NAMES[ctx.realm] || ctx.realm)}
          ${row('ui:thermometer', 'Climate', ZONE_NAMES[ctx.zone] || ctx.zone)}
        </ul>
        ${outNow.length ? `<p class="pop-sub">Out now ${B ? `in this ${esc(B.label.toLowerCase())}` : ''}</p><div class="out-now">${outNow.map((e) => `<span style="--tint:${e.tint}" title="${esc(this.cfg.GROUPS[e.group] || '')}">${svgIcon(`art:${e.art}`, { size: 22, color: '#fff' })}</span>`).join('')}</div>` : ''}
      </div>`;
    this.pop.hidden = false;
  }

  closeContext() {
    this.pop.hidden = true;
  }

  // --- level up ----------------------------------------------------------------------------------

  /** A short celebration; resolves when dismissed (tap) or after a few seconds. */
  levelUp(level, gift) {
    const el = $('levelup');
    el.innerHTML = `<div class="levelup-card">${svgIcon('ui:award', { size: 44, color: '#e7a800' })}<p>Level</p><b>${level}</b>
      <div class="gift">${Object.entries(gift)
        .map(([id, n]) => `<span>${svgIcon(this.cfg.ITEMS[id]?.icon || 'ui:gift', { size: 22, color: this.cfg.ITEMS[id]?.color })}+${n}</span>`)
        .join('')}</div></div>`;
    el.hidden = false;
    return new Promise((resolve) => {
      const done = () => {
        el.hidden = true;
        el.removeEventListener('click', done);
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(done, 3200);
      el.addEventListener('click', done);
    });
  }
}

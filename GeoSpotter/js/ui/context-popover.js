// The popover behind the context button (top-left): where and when you are, what it means for
// wildlife, what's out now, and the data credits (the map has no (i) button; data/credits.js).

import { svgIcon } from '../data/icons.js';
import { CREDITS_HTML } from '../data/credits.js';
import { DAYLIGHT_ICON, DAYLIGHT_NOTE, REALM_NAMES, SEASON_ICON, SEASON_NOTE, WEATHER_ICON, WEATHER_NOTE, ZONE_NAMES } from '../data/world-labels.js';
import { esc, cap } from './format.js';
import { closeDock } from './close-dock.js';
import { outNow } from '../core/spawns.js';
import { groupLabel } from '../core/groups.js';

export class ContextPopover {
  /** @param {{cfg:object}} o */
  constructor({ cfg }) {
    this.cfg = cfg;
    this.catalog = [];
    this.el = document.getElementById('ctxpop');
    // A tap anywhere closes it (the bottom X too), except on a credits link; so does Escape.
    this.el.addEventListener('click', (e) => !e.target.closest('a') && this.close());
    window.addEventListener('keydown', (e) => e.key === 'Escape' && this.isOpen && this.close());
  }

  setCatalog(catalog) {
    this.catalog = catalog;
  }

  get isOpen() {
    return !this.el.hidden;
  }

  /** @param {{ctx:object, biome:string|null|undefined}} o */
  open({ ctx, biome }) {
    if (!ctx) return;
    const B = this.cfg.BIOMES[biome];
    const wet = ctx.weather || 'unknown';
    const tile = (icon, big, small, cls = '') => `<div class="ctx-tile ${cls}">${svgIcon(icon, { size: 30 })}<b>${esc(big)}</b><span>${esc(small)}</span></div>`;
    const temp = ctx.tempC !== null && ctx.tempC !== undefined ? `${ctx.tempC} °C` : '';
    const notes = [SEASON_NOTE[ctx.season], DAYLIGHT_NOTE[ctx.daylight], WEATHER_NOTE[ctx.weather]].filter(Boolean);
    const row = (icon, label, value) => `<li>${svgIcon(icon, { size: 18 })}<span>${label}</span><b>${esc(value)}</b></li>`;
    // One species per art archetype, out in this realm, season, time and biome.
    const out = [
      ...new Map(
        this.catalog
          .filter((e) => outNow(e, ctx) && (!biome || e.biomes.includes(biome)))
          .map((e) => [e.art, e])
      ).values(),
    ].slice(0, 10);
    this.el.innerHTML = `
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
        ${out.length ? `<p class="pop-sub">Out now ${B ? `in this ${esc(B.label.toLowerCase())}` : 'here'}</p><div class="out-now">${out.map((e) => `<span style="--tint:${e.tint}" title="${esc(groupLabel(this.cfg.GROUPS, e.group))}">${svgIcon(`art:${e.art}`, { size: 22, color: '#fff' })}</span>`).join('')}</div>` : ''}
        <p class="pop-credits">${CREDITS_HTML}</p>
      </div>
      ${closeDock('ctx-close')}`;
    this.el.hidden = false;
  }

  close() {
    this.el.hidden = true;
  }
}

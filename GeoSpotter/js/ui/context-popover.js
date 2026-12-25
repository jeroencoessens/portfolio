// The popover behind the context button (top-left): the season, the time of day and the weather, what that means for wildlife (one
// sentence, about what's special now) and which shapes could be around you, which is how you learn to tell the dark ones apart.
// Below that, whose map it is (the map has no (i) button; data/credits.js).

import { svgIcon } from '../data/icons.js';
import { MAP_CREDITS_HTML, MORE_CREDITS_HTML } from '../data/credits.js';
import * as LABELS from '../data/world-labels.js';
import { esc, cap } from './format.js';
import { closeDock } from './close-dock.js';
import { noteFor } from '../core/world.js';
import { likelyNow } from '../core/spawns.js';

const { DAYLIGHT_ICON, SEASON_ICON, WEATHER_ICON } = LABELS;
const MOST = 12; // shapes

export class ContextPopover {
  /** @param {{cfg:object}} o */
  constructor({ cfg }) {
    this.cfg = cfg;
    this.catalog = [];
    this.el = document.getElementById('ctxpop');
    // A tap anywhere closes it (the bottom X too), except on the credits; so does Escape.
    this.el.addEventListener('click', (e) => !e.target.closest('.pop-credits') && this.close());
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
    const { icon, label } = this.cfg.BIOMES[biome] || {};
    const known = ctx.tempC !== null && ctx.tempC !== undefined;
    const tile = (sign, text, cls) => `<div class="ctx-tile ${cls}">${svgIcon(sign, { size: 34 })}<b>${esc(text)}</b></div>`;
    // The likeliest species of each shape, the likeliest ones first.
    const likely = likelyNow(this.catalog, biome, ctx, this.cfg.SPAWNS);
    const out = likely.filter((e, i) => likely.findIndex((other) => other.art === e.art) === i).slice(0, MOST);
    this.el.innerHTML = `
      <div class="pop-panel" role="dialog" aria-label="Where and when">
        <div class="ctx-tiles">
          ${tile(SEASON_ICON[ctx.season], cap(ctx.season), `season-${ctx.season}`)}
          ${tile(DAYLIGHT_ICON[ctx.daylight], cap(ctx.daylight), `time-${ctx.daylight}`)}
          ${tile(WEATHER_ICON[ctx.weather] || 'ui:cloud-sun', known ? `${ctx.tempC} °C` : cap(ctx.weather) || 'Weather', `weather-${ctx.weather}`)}
        </div>
        <p>${esc(noteFor(ctx, LABELS))}</p>
        ${
          biome === null
            ? '<p>Wildlife is where the green and the water are, not between the houses.</p>'
            : out.length
              ? `<h3>${svgIcon(icon, { size: 20, title: label })}Around here now</h3><div class="out-now">${out.map((e) => `<span style="--tint:${e.tint}">${svgIcon(`art:${e.art}`, { size: 27, color: '#fff' })}</span>`).join('')}</div>`
              : ''
        }
        <details class="pop-credits small-print"><summary>${MAP_CREDITS_HTML}</summary>${MORE_CREDITS_HTML}</details>
      </div>
      ${closeDock('ctx-close')}`;
    this.el.hidden = false;
  }

  close() {
    this.el.hidden = true;
  }
}

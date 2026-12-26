// The sign behind the context button (top-left): the season, the time of day and the weather, what that means for wildlife (one
// sentence, about what's special now), and the way to what's out at this moment. Folded in below: who made the map (it has no (i)
// button; data/screens/credits.js).

import { svgIcon } from '../../data/screens/icons.js';
import { MAP_CREDITS_HTML, MORE_CREDITS_HTML } from '../../data/screens/credits.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import * as LABELS from '../../data/world/world-labels.js';
import { esc, cap, say } from '../base/format.js';
import { Overlay } from '../base/overlay.js';
import { closeButton, foldOf, pebble } from '../base/pieces.js';
import { noteFor, seasonThere } from '../../core/world/world.js';

const { DAYLIGHT_ICON, SEASON_ICON, WEATHER_ICON } = LABELS;

export class ContextPopover extends Overlay {
  constructor() {
    super('ctxpop');
    // A tap anywhere closes it (the X too), except on what's folded in.
    this.el.addEventListener('click', (e) => {
      if (e.target.closest('.fold')) return;
      this.close();
      if (e.target.closest('#ctx-out')) this.showOut();
    });
  }

  /**
   * @param {{ctx:object, nothingHere:boolean, out:number, showOut:() => void}} o
   *   nothingHere: you're between the houses; out: how many species could be out now; showOut: open the collection on them
   */
  open({ ctx, nothingHere, out, showOut }) {
    this.showOut = showOut;
    const season = seasonThere(ctx);
    const known = ctx.tempC !== null && ctx.tempC !== undefined;
    const sign = (icon, hue, text) => `<span>${pebble(icon, { hue, size: 44 })}<b>${esc(text)}</b></span>`;
    this.el.innerHTML = `
      <div class="card hanging">
        <div class="ctx-now">
          ${sign(SEASON_ICON[season], HUE_OF.season[season], cap(season))}
          ${sign(DAYLIGHT_ICON[ctx.daylight], HUE_OF.daylight[ctx.daylight], cap(ctx.daylight))}
          ${known || ctx.weather ? sign(WEATHER_ICON[ctx.weather] || 'ui:cloud-sun', HUE_OF.weather[ctx.weather], known ? `${ctx.tempC} °C` : cap(ctx.weather)) : ''}
        </div>
        <p>${esc(nothingHere ? WORDS.now.town : noteFor(ctx, LABELS))}</p>
        <button class="toy btn go wide" id="ctx-out" type="button">${svgIcon('ui:paw-print')}${say(WORDS.now.out, out)}</button>
        ${foldOf('', WORDS.intro.credits, `<p class="small-print">${MAP_CREDITS_HTML} · ${MORE_CREDITS_HTML}</p>`)}
      </div>
      ${closeButton('ctx-close')}`;
    this.el.setAttribute('aria-label', WORDS.hud.now);
    this.el.hidden = false;
    this.el.querySelector('#ctx-out').focus({ preventScroll: true });
  }

  close() {
    this.el.hidden = true;
  }
}

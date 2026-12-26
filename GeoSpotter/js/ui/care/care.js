// Bag → Care: the animals you rescued, getting better as you walk (and sooner with a meal), and their goodbye. Folded in: where others
// wait. Glue: js/app/care/care.js.

import { CONFIG } from '../../config.js';
import { groupHas } from '../../core/wildlife/groups.js';
import { svgIcon } from '../../data/screens/icons.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { coverPicture } from '../film/film.js';
import { esc, km, say } from '../base/format.js';
import { bar, fold, gifts, pebble } from '../base/pieces.js';

const W = WORDS.care;

export function carePage({ care, collection, inventory, byId, rescuePlaces }) {
  const meals = inventory.count('meal');

  const patient = (p) => {
    const e = byId.get(p.speciesId);
    if (!e) return '';
    const well = p.doneM >= p.needM;
    const left = well ? W.ready : say(W.toWalk, km(p.needM - p.doneM));
    const button = well
      ? `<button class="toy btn low go" type="button" data-release="${esc(p.uid)}">${groupHas(CONFIG.GROUPS, e, 'farmed') ? W.home : W.letGo}</button>`
      : meals
        ? `<button class="toy btn low" type="button" data-feed="${esc(p.uid)}" aria-label="${say(W.meal, km(CONFIG.MOVEMENT.CARE.MEAL_M))}">${W.feed}</button>`
        : '';
    return `<li class="card patient">
      <span class="portrait" style="background:${e.tint}" data-picture="${esc(coverPicture(collection, e.id))}">${svgIcon(`art:${e.art}`, { size: 40 })}</span>
      <div><b>${esc(e.name)}</b>${well ? '' : bar(p.doneM / p.needM, left)}<span class="small quiet">${left}</span></div>
      ${button}
    </li>`;
  };
  const places = rescuePlaces(); // the nearest ones where an animal waits
  const waiting = care.waiting.map((p) => byId.get(p.speciesId)).filter(Boolean);
  const place = ({ name, kind, distanceM, direction }) => {
    const { icon, symbolic } = CONFIG.POI_KINDS[kind];
    return `<li class="row">${pebble(icon, { hue: HUE_OF.kind[kind] })}<div class="row-words">${esc(name)}${symbolic ? `<br><span class="small quiet">${CONFIG.SCENES.LABEL}</span>` : ''}</div><b>${km(distanceM)} ${direction}</b></li>`;
  };

  return `
    ${
      care.inCare.length
        ? `<ul class="stack">${care.inCare.map(patient).join('')}</ul>
          <div class="lead-line">${waiting.length ? W.waiting : care.room > 0 ? say(W.room, care.room) : W.full}${gifts({ meal: meals })}</div>
          <div class="chips">${waiting.map((e) => pebble(`art:${e.art}`, { own: e.tint, title: esc(e.name) })).join('')}</div>`
        : `<p class="empty-line">${W.empty}</p>`
    }
    ${places.length ? fold('need', W.need, `<ul>${places.map(place).join('')}</ul>`) : ''}`;
}

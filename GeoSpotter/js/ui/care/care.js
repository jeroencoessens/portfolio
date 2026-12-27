// Bag → Care: the animals you rescued, getting better as you walk, and sooner with a meal.

import { CONFIG } from '../../config.js';
import { isWell } from '../../core/care/care.js';
import { groupHas } from '../../core/wildlife/groups.js';
import { svgIcon } from '../../render/base/icon.js';
import { WORDS } from '../../data/screens/words.js';
import { coverPicture } from '../film/film.js';
import { esc, km, say } from '../base/format.js';
import { bar, fold, gifts } from '../base/pieces.js';
import { nearestList } from '../places/nearest.js';
import { offerButton } from '../progress/shop.js';

const W = WORDS.care;

export function carePage({ care, collection, inventory, progress, byId, rescuePlaces }) {
  const meals = inventory.count('meal');

  const patient = (p) => {
    const e = byId.get(p.speciesId);
    if (!e) return '';
    const well = isWell(p);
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
  const { patients } = care.data;

  return `
    ${
      patients.length
        ? `<ul class="stack">${patients.map(patient).join('')}</ul>
          <div class="lead-line">${care.room ? say(W.room, care.room) : W.full}${meals ? gifts({ meal: meals }) : offerButton('meal', { inventory, progress })}</div>`
        : `<p class="empty-line">${W.empty}</p>`
    }
    ${places.length ? fold('need', W.need, nearestList(places)) : ''}`;
}

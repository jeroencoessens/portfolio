// Bag → Care: the animals you rescued, getting better as you walk, and sooner with a meal.

import { CONFIG } from '../../config.js';
import { isWell } from '../../core/care/care.js';
import { groupHas } from '../../core/wildlife/groups.js';
import { svgIcon } from '../../render/base/icon.js';
import { WORDS } from '../../data/screens/words.js';
import { coverPicture } from '../film/film.js';
import { esc, km, say } from '../base/format.js';
import { amount, bar, fold, gifts, nothingYet } from '../base/pieces.js';
import { nearestList } from '../places/nearest.js';
import { offerButton } from '../progress/shop.js';

const W = WORDS.care;

export function carePage({ care, collection, inventory, progress, byId, rescuePlaces }) {
  const meals = inventory.count('meal');

  const patient = (p) => {
    const e = byId.get(p.speciesId);
    if (!e) return '';
    const well = isWell(p);
    const [icon, word] = groupHas(CONFIG.GROUPS, e, 'farmed') ? ['ui:house', W.home] : ['ui:free', W.letGo];
    const left = km(p.needM - p.doneM);
    const button = well
      ? `<button class="toy btn low go" type="button" data-release="${esc(p.uid)}">${svgIcon(icon)}${word}</button>`
      : meals
        ? `<button class="toy btn low" type="button" data-feed="${esc(p.uid)}" aria-label="${say(W.meal, km(CONFIG.MOVEMENT.CARE.MEAL_M))}">${svgIcon('ui:meal')}${W.feed}</button>`
        : '';
    return `<li class="card patient">
      <span class="portrait" style="background:${e.tint}" data-picture="${esc(coverPicture(collection, e.id))}">${svgIcon(`art:${e.art}`, { size: 40 })}</span>
      <div><b>${esc(e.name)}</b>${well ? '' : bar(p.doneM / p.needM, say(W.toWalk, left)) + amount('ui:footprints', left, { size: 20 })}</div>
      ${button}
    </li>`;
  };
  const places = rescuePlaces(); // the nearest ones where an animal waits
  const { patients } = care.data;
  const { PLACES } = CONFIG.MOVEMENT.CARE;

  return `
    ${
      patients.length
        ? `<ul class="stack">${patients.map(patient).join('')}</ul>
          <div class="lead-line">${amount('ui:hand-heart', `${patients.length}/${PLACES}`, { title: say(W.room, patients.length, PLACES) })}${meals ? gifts({ meal: meals }) : offerButton('meal', { inventory, progress })}</div>`
        : nothingYet('ui:hand-heart', W.empty)
    }
    ${places.length ? fold('need', 'ui:map-pin', W.need, nearestList(places)) : ''}`;
}

// Bag → Care: the animals you rescued, getting better as you walk (and sooner with a meal), and their goodbye. Folded in: where others
// wait. Glue: js/app/care.js.

import { groupHas } from '../../core/groups.js';
import { svgIcon } from '../../data/icons.js';
import { HUE_OF } from '../../data/theme.js';
import { WORDS } from '../../data/words.js';
import { coverPicture } from '../film.js';
import { esc, km, say } from '../format.js';
import { drawPage } from '../page.js';
import { bar, fold, gifts, pebble, unfold } from '../pieces.js';

const W = WORDS.care;

/**
 * @param {{cfg, movement, collection, inventory, byId:Map<string, object>, picture:Function,
 *          places:{name:string, kind:string, distanceM:number, direction:string}[]}} d
 *   places: the nearest places where an animal waits; picture: see drawPage in ui/page.js
 * @param {{release:(uid:string)=>void, feed:(uid:string)=>void}} on
 */
export function renderCare(el, { cfg, movement, collection, inventory, byId, places, picture }, on) {
  const { slots } = movement.data.care;
  const meals = inventory.count('meal');

  const patient = (p) => {
    const e = byId.get(p.speciesId);
    if (!e) return '';
    const well = p.doneM >= p.needM;
    const left = well ? W.ready : say(W.toWalk, km(p.needM - p.doneM));
    const button = well
      ? `<button class="toy btn low go" type="button" data-release="${esc(p.uid)}">${groupHas(cfg.GROUPS, e, 'farmed') ? W.home : W.letGo}</button>`
      : meals
        ? `<button class="toy btn low" type="button" data-feed="${esc(p.uid)}" aria-label="${say(W.meal, km(cfg.MOVEMENT.CARE.MEAL_M))}">${W.feed}</button>`
        : '';
    return `<li class="card patient">
      <span class="portrait" style="background:${e.tint}" data-picture="${esc(coverPicture(collection, e.id))}">${svgIcon(`art:${e.art}`, { size: 40 })}</span>
      <div><b>${esc(e.name)}</b>${well ? '' : bar(p.doneM / p.needM, left)}<span class="small quiet">${left}</span></div>
      ${button}
    </li>`;
  };
  const room = slots.length - movement.inCare.length;
  const waiting = movement.waiting.map((p) => byId.get(p.speciesId)).filter(Boolean);
  const place = ({ name, kind, distanceM, direction }) => {
    const { icon, symbolic } = cfg.POI_KINDS[kind];
    return `<li class="row">${pebble(icon, { hue: HUE_OF.kind[kind] })}<div class="row-words">${esc(name)}${symbolic ? `<br><span class="small quiet">${cfg.SCENES.LABEL}</span>` : ''}</div><b>${km(distanceM)} ${direction}</b></li>`;
  };

  const page = drawPage(el, `
    ${
      movement.inCare.length
        ? `<ul class="stack">${movement.inCare.map(patient).join('')}</ul>
          <div class="lead-line">${waiting.length ? W.waiting : room > 0 ? say(W.room, room) : W.full}${gifts(cfg, { meal: meals })}</div>
          <div class="chips">${waiting.map((e) => pebble(`art:${e.art}`, { own: e.tint, title: esc(e.name) })).join('')}</div>`
        : `<p class="empty-line">${W.empty}</p>`
    }
    ${places.length ? fold('need', W.need, `<ul>${places.map(place).join('')}</ul>`) : ''}`, picture);
  if (!page) return;
  unfold(page);
  page.addEventListener('click', (e) => {
    const { release, feed } = e.target.closest('button')?.dataset || {};
    if (release) on.release(release);
    if (feed) on.feed(feed);
  });
}

// Bag → Care: the animals you rescued, getting better as you walk (and sooner with a meal), their goodbye, and where others wait.
// Glue: js/app/care.js.

import { groupHas } from '../../core/groups.js';
import { svgIcon } from '../../data/icons.js';
import { coverPicture } from '../film.js';
import { esc, km } from '../format.js';
import { drawPage } from '../page.js';
import { ring } from './parts.js';

/**
 * @param {{cfg, movement, collection, inventory, byId:Map<string, object>, picture:Function,
 *          places:{name:string, kind:string, distanceM:number, direction:string}[]}} d
 *   places: the nearest places where an animal waits; picture: see drawPage in ui/page.js
 * @param {{release:(uid:string)=>void, feed:(uid:string)=>void}} on
 */
export function renderCare(el, { cfg, movement, collection, inventory, byId, places, picture }, on) {
  const { slots } = movement.data.care;
  const meals = inventory.count('meal');
  const MEAL = cfg.ITEMS.meal;

  const portrait = (e) => `<span class="patient-art" style="--tint:${e.tint}" data-picture="${esc(coverPicture(collection, e.id))}">${svgIcon(`art:${e.art}`, { size: 28, color: '#fff', stroke: 2 })}</span>`;
  const card = (p) => {
    const e = byId.get(p.speciesId);
    if (!e) return '';
    const well = p.doneM >= p.needM;
    const goes = groupHas(cfg.GROUPS, e, 'farmed') ? ['To a sanctuary', 'Rehome'] : ['Ready to go home', 'Release'];
    const button = well
      ? `<button class="btn-game observe" type="button" data-release="${esc(p.uid)}">${goes[1]}</button>`
      : meals
        ? `<button class="btn-round btn-sm feed" type="button" data-feed="${esc(p.uid)}" aria-label="Give a meal: ${km(cfg.MOVEMENT.CARE.MEAL_M)} less to go">${svgIcon(MEAL.icon, { size: 24, color: MEAL.color })}<i class="btn-badge">${meals}</i></button>`
        : '';
    return `<li class="patient${well ? ' ready' : ''}">
      <div class="ring-wrap">${ring(p.doneM / p.needM, well ? 'var(--green)' : 'var(--rose)', 72)}${portrait(e)}</div>
      <div class="patient-info"><b>${esc(e.name)}</b><span>${well ? goes[0] : `${svgIcon('ui:footprints', { size: 17 })}${km(p.needM - p.doneM)}`}</span></div>
      ${button}
    </li>`;
  };
  const queue = movement.waiting.map((p) => byId.get(p.speciesId)).filter(Boolean);
  const place = (pl) => {
    const { color, icon, symbolic } = cfg.POI_KINDS[pl.kind];
    return `<li style="--c:${color}">${svgIcon(icon, { size: 22, color })}<span>${esc(pl.name)}${symbolic ? `<small>${cfg.SCENES.LABEL}</small>` : ''}</span><b>${km(pl.distanceM)} ${pl.direction}</b></li>`;
  };

  const html = `
    ${
      movement.inCare.length
        ? `<h3>In your care <span>${movement.inCare.length} of ${slots.length} places</span></h3><ul class="patients">${movement.inCare.map(card).join('')}</ul>${
            queue.length ? `<p class="queue" aria-label="Waiting for a place: ${esc(queue.map((e) => e.name).join(', '))}">${svgIcon('ui:hourglass', { size: 20 })}Next${queue.map(portrait).join('')}</p>` : ''
          }`
        : `<div class="empty-card">${svgIcon('ui:hand-heart', { size: 40, color: 'var(--rose)' })}<p>Animals you rescue get better here as you walk. Follow a beam of light on the map to find one.</p></div>`
    }
    ${places.length ? `<h3>They need you</h3><ul class="rescue-places">${places.map(place).join('')}</ul>` : ''}`;
  drawPage(el, html, picture)?.addEventListener('click', (e) => {
    const { release, feed } = e.target.closest('button')?.dataset || {};
    if (release) on.release(release);
    if (feed) on.feed(feed);
  });
}

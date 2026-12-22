// Bag → Care: rescued animals recovering with your km, care slots, their goodbye, and the nearest rescue places. Glue: js/app/care.js.

import { groupHas } from '../../core/groups.js';
import { svgIcon } from '../../data/icons.js';
import { PATIENT_FROM } from '../../data/world-labels.js';
import { esc, km } from '../format.js';
import { ring } from './parts.js';

/**
 * @param {{cfg, movement, byId:Map<string, object>, places:{name:string, kind:string, distanceM:number, direction:string}[]}} d
 *   places: the nearest rescue places with an animal waiting
 * @param {{release:(uid:string)=>void}} on
 */
export function renderCare(el, { cfg, movement, byId, places = [] }, on) {
  const C = movement.data.care;
  const R = cfg.MOVEMENT.CARE;
  const card = (p) => {
    const e = byId.get(p.speciesId);
    if (!e) return '';
    const ready = p.slot && p.doneM >= p.needM;
    const farmed = groupHas(cfg.GROUPS, e, 'farmed'); // it moves to a sanctuary instead of into the wild
    const status = !p.slot ? 'Waiting for a free care slot' : !ready ? `${km(p.needM - p.doneM)} of walking to go` : farmed ? 'Recovered: a sanctuary has room' : 'Recovered: ready to go home';
    return `<li class="patient${ready ? ' ready' : ''}${p.slot ? '' : ' waiting'}" style="--tint:${e.tint}">
      <div class="ring-wrap">${ring(p.doneM / p.needM, ready ? '#3ccf6b' : '#ff6f91', 62)}<span class="patient-art">${svgIcon(`art:${e.art}`, { size: 26, color: '#fff', stroke: 2 })}</span></div>
      <div class="patient-info"><b>${esc(e.name)}</b><span>${PATIENT_FROM[p.source] || ''}</span><span class="patient-status">${status}</span></div>
      ${ready ? `<button class="btn-game observe" type="button" data-release="${esc(p.uid)}">${svgIcon('ui:heart', { size: 20 })}<span>${farmed ? 'Rehome' : 'Release'}</span></button>` : ''}
    </li>`;
  };
  const slots = C.slots
    .map((s) => `<span class="chip">${svgIcon(s.permanent ? 'ui:house' : 'ui:hand-heart', { size: 14 })}${s.permanent ? 'Home burrow' : `Foster · ${s.uses} left`}</span>`)
    .join('');
  el.innerHTML = `
    <div class="chip-line">${slots}</div>
    ${
      C.patients.length
        ? `<ul class="patients">${[...movement.inCare, ...movement.waiting].map(card).join('')}</ul>`
        : `<div class="empty-card">${svgIcon('ui:hand-heart', { size: 34 })}<p>Animals you rescue recover here while you walk. Look for the tall light beams on the map: <b>red</b> at zoos and factory farms, <b>orange</b> at symbolic scenes (new ones every few hours), <b>pink</b> at sanctuaries (one animal a day).</p></div>`
    }
    <h3>Rescue places nearby <span>beams on the map</span></h3>
    ${
      places.length
        ? `<ul class="rescue-places">${places
            .map((pl) => {
              const K = cfg.POI_KINDS[pl.kind] || {};
              return `<li style="--c:${K.color}">${svgIcon(K.icon, { size: 18, color: K.color })}<span>${esc(pl.name)}${K.symbolic ? ` <small>${cfg.SCENES.LABEL}</small>` : ''}</span><b>${km(pl.distanceM)} ${pl.direction}</b></li>`;
            })
            .join('')}</ul>`
        : '<p class="muted">None loaded around you yet. Zoom out on the map to look for beams further away.</p>'
    }
    <p class="muted">${C.released ? `${C.released} ${C.released === 1 ? 'animal' : 'animals'} helped so far. ` : ''}More care slots: every ${R.FOSTER_PER_LEVELS} levels and the ${Object.keys(cfg.MOVEMENT.WEEKLY_REWARDS).find((k) => cfg.MOVEMENT.WEEKLY_REWARDS[k].foster)} km weekly goal (each foster slot helps ${R.FOSTER_USES} animals).</p>`;
  el.querySelectorAll('[data-release]').forEach((b) => b.addEventListener('click', () => on.release(b.dataset.release)));
}

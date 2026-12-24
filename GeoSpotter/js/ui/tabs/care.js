// Bag → Care: rescued animals recovering with your km, care slots, their goodbye, and the nearest rescue places. Glue: js/app/care.js.

import { groupHas } from '../../core/groups.js';
import { svgIcon } from '../../data/icons.js';
import { PATIENT_FROM } from '../../data/world-labels.js';
import { coverPicture } from '../film.js';
import { esc, km } from '../format.js';
import { drawPage } from '../page.js';
import { counted, headCard, ring } from './parts.js';

/**
 * @param {{cfg, movement, collection, byId:Map<string, object>, places:{name:string, kind:string, distanceM:number, direction:string}[], picture:Function}} d
 *   places: the nearest rescue places with an animal waiting; picture: see drawPage in ui/page.js
 * @param {{release:(uid:string)=>void}} on
 */
export function renderCare(el, { cfg, movement, collection, byId, places, picture }, on) {
  const C = movement.data.care;
  const R = cfg.MOVEMENT.CARE;
  const card = (p) => {
    const e = byId.get(p.speciesId);
    if (!e) return '';
    const ready = p.slot && p.doneM >= p.needM;
    const farmed = groupHas(cfg.GROUPS, e, 'farmed'); // it moves to a sanctuary instead of into the wild
    const status = !p.slot ? 'Waiting for a free care slot' : !ready ? `${km(p.needM - p.doneM)} of walking to go` : farmed ? 'Recovered: a sanctuary has room' : 'Recovered: ready to go home';
    return `<li class="patient${ready ? ' ready' : ''}${p.slot ? '' : ' waiting'}" style="--tint:${e.tint}">
      <div class="ring-wrap">${ring(p.doneM / p.needM, ready ? 'var(--green)' : 'var(--rose)', 62)}<span class="patient-art" data-picture="${esc(coverPicture(collection, e.id))}">${svgIcon(`art:${e.art}`, { size: 26, color: '#fff', stroke: 2 })}</span></div>
      <div class="patient-info"><b>${esc(e.name)}</b><span>${PATIENT_FROM[p.source] || ''}</span><span class="patient-status">${status}</span></div>
      ${ready ? `<button class="btn-game observe" type="button" data-release="${esc(p.uid)}">${svgIcon('ui:heart', { size: 20 })}<span>${farmed ? 'Rehome' : 'Release'}</span></button>` : ''}
    </li>`;
  };
  const n = C.patients.length;
  const foster = C.slots.filter((s) => !s.permanent);
  const uses = foster.reduce((sum, s) => sum + s.uses, 0);
  const html = `
    ${headCard({
      color: 'var(--rose)',
      share: movement.inCare.length / C.slots.length,
      mark: n,
      title: n ? `${n} ${n === 1 ? 'animal' : 'animals'} in your care` : 'Nobody in your care',
      sub: 'They recover while you walk.',
      facts: [
        ['ui:house', counted(C.slots.length - foster.length, 'home burrow')],
        ...(foster.length ? [['ui:hand-heart', `${counted(foster.length, 'foster place')} (for ${uses} more)`]] : []),
        ...(C.released ? [['ui:sprout', `${counted(C.released, 'animal')} helped so far`]] : []),
      ],
    })}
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
              const K = cfg.POI_KINDS[pl.kind];
              return `<li style="--c:${K.color}">${svgIcon(K.icon, { size: 18, color: K.color })}<span>${esc(pl.name)}${K.symbolic ? ` <small>${cfg.SCENES.LABEL}</small>` : ''}</span><b>${km(pl.distanceM)} ${pl.direction}</b></li>`;
            })
            .join('')}</ul>`
        : '<p class="muted">None loaded around you yet. Zoom out on the map to look for beams further away.</p>'
    }
    <p class="muted">More room: every ${R.FOSTER_PER_LEVELS} levels and the ${Object.keys(cfg.MOVEMENT.WEEKLY_REWARDS).find((k) => cfg.MOVEMENT.WEEKLY_REWARDS[k].foster)} km weekly goal (each foster place helps ${R.FOSTER_USES} animals).</p>`;
  drawPage(el, html, picture)?.addEventListener('click', (e) => {
    const patient = e.target.closest('[data-release]');
    if (patient) on.release(patient.dataset.release);
  });
}

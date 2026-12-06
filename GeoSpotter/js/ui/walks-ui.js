// Movement screens (docs/MOVEMENT-REWARDS.md): the Buddy and Walks tabs of the profile and the
// Care tab of the bag. Rendering and taps only; the rules live in core/movement.js.

import { svgIcon } from '../data/icons.js';
import { bondLevel, dayKey } from '../core/movement.js';
import { esc, km } from './format.js';

const clamp01 = (f) => Math.min(1, Math.max(0, f || 0));

/** A progress ring (SVG) with content laid on top by CSS (.ring-wrap > span). */
function ring(fraction, color, size = 64) {
  const r = 26;
  const len = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 60 60" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="30" cy="30" r="${r}" class="ring-track"/>
    <circle cx="30" cy="30" r="${r}" class="ring-fill" style="stroke:${color};stroke-dasharray:${len.toFixed(1)};stroke-dashoffset:${(len * (1 - clamp01(fraction))).toFixed(1)}"/>
  </svg>`;
}

const stat = (icon, value, label) => `<div class="stat">${svgIcon(icon, { size: 22 })}<b>${value}</b><span>${label}</span></div>`;

/** Reward icons for a drop table like {film: 10, berry: 3, foster: 1}. */
function rewardIcons(cfg, rewards) {
  return Object.entries(rewards)
    .map(([id, n]) => {
      const it = id === 'foster' ? { icon: 'ui:hand-heart', color: '#ff6f91' } : cfg.ITEMS[id] || {};
      return `<span>${svgIcon(it.icon || 'ui:gift', { size: 16, color: it.color })}${n}</span>`;
    })
    .join('');
}

// --- profile → Buddy -------------------------------------------------------------------------

/**
 * @param {HTMLElement} el
 * @param {{cfg, movement, collection, catalog:object[], picking:boolean}} d
 * @param {{choose:(id:string)=>void, togglePicker:()=>void}} on
 */
export function renderBuddy(el, { cfg, movement, collection, catalog, picking }, on) {
  const B = cfg.MOVEMENT.BUDDY;
  const id = movement.data.buddyId;
  const entry = id ? catalog.find((e) => e.id === id) : null;
  let html = '';
  if (entry) {
    const bond = movement.buddyBond;
    const L = bondLevel(bond.hearts, B.LEVELS);
    const from = L ? B.LEVELS[L - 1] : 0;
    const to = B.LEVELS[L];
    const per = B.M_PER_HEART[entry.rarity] || 1000;
    const fav = cfg.BIOMES[entry.biomes[0]];
    html += `
      <div class="buddy-card" style="--tint:${entry.tint}">
        <div class="ring-wrap">${ring(bond.progressM / per, '#ff6f91', 92)}<span class="buddy-art">${svgIcon(`art:${entry.art}`, { size: 40, color: '#fff', stroke: 1.8 })}</span></div>
        <div class="buddy-info">
          <b>${esc(entry.name)}</b>
          <span class="buddy-level">${svgIcon('ui:heart', { size: 16, color: '#ff6f91' })}Bond level ${L} · ${bond.hearts} hearts</span>
          <div class="level-bar"><i style="width:${to ? Math.round(((bond.hearts - from) / (to - from)) * 100) : 100}%;background:#ff6f91"></i></div>
          <span class="muted">${to ? `${to - bond.hearts} hearts to level ${L + 1}` : 'Best friends'} · next heart in ${km(per - bond.progressM)}</span>
        </div>
      </div>
      <div class="chip-line">
        ${fav ? `<span class="chip">${svgIcon(fav.icon, { size: 14 })}Loves ${esc(fav.label.toLowerCase())}: ×${B.FAVOURITE_MULTIPLIER} there</span>` : ''}
        <span class="chip">${svgIcon('ui:footprints', { size: 14 })}${km(bond.km)} together</span>
      </div>
      <h3>Your bond unlocks</h3>
      <ul class="perks">${B.PERKS.map(
        (p, i) => `<li class="${L > i ? 'on' : ''}">${svgIcon(L > i ? p.icon : 'ui:lock', { size: 18 })}<span>${esc(p.label)}</span><em>${B.LEVELS[i]} ♥</em></li>`
      ).join('')}</ul>
      <button class="btn-quiet" type="button" data-act="pick">${picking ? 'Keep this buddy' : 'Change buddy'}</button>`;
  } else {
    html += `<div class="empty-card">${svgIcon('ui:paw-print', { size: 34 })}<p>Choose a buddy from your sticker book. It walks beside you, and every km you walk together makes your bond stronger.</p></div>`;
  }
  if (!entry || picking) {
    const eligible = catalog
      .filter((e) => B.GROUPS.includes(e.group) && collection.has(e.id))
      .sort((a, b) => a.name.localeCompare(b.name));
    html += eligible.length
      ? `<h3>Choose a buddy</h3><ul class="tiles">${eligible
          .map((e) => {
            const hearts = movement.data.bonds[e.id]?.hearts || 0;
            const fav = cfg.BIOMES[e.biomes[0]];
            return `<li><button type="button" class="tile tile-btn found${e.id === id ? ' current' : ''}" data-buddy="${esc(e.id)}" style="--tint:${e.tint}">
              <span class="tile-art">${svgIcon(`art:${e.art}`, { size: 28, color: '#fff', stroke: 2 })}</span>
              <span class="tile-name">${esc(e.name)}</span>
              <span class="tile-meta">${hearts ? `${hearts} ♥ · ` : ''}loves ${esc((fav?.label || '').toLowerCase())}</span>
            </button></li>`;
          })
          .join('')}</ul>`
      : '<p class="muted">Observe an animal first: a bird, a mammal, an insect, a frog… (plants, fungi and fish stay where they are).</p>';
  }
  el.innerHTML = html;
  el.querySelector('[data-act="pick"]')?.addEventListener('click', () => on.togglePicker());
  el.querySelectorAll('[data-buddy]').forEach((b) => b.addEventListener('click', () => on.choose(b.dataset.buddy)));
}

// --- profile → Walks -------------------------------------------------------------------------

/** @param {{cfg, movement}} d */
export function renderWalks(el, { cfg, movement }) {
  const M = cfg.MOVEMENT;
  const D = movement.data;
  const goals = M.WEEKLY_KM;
  const reached = movement.weekReached;
  const weekM = movement.weekM;
  const maxM = goals[goals.length - 1] * 1000;

  // This month, Monday first. Shade = distance; a star = a long walk.
  const now = new Date();
  const y = now.getFullYear();
  const mo = now.getMonth();
  const lead = (new Date(y, mo, 1).getDay() + 6) % 7;
  const daysIn = new Date(y, mo + 1, 0).getDate();
  let out = 0;
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<span></span>');
  for (let d = 1; d <= daysIn; d++) {
    const m = D.days[dayKey(new Date(y, mo, d))] || 0;
    if (m > 0) out++;
    const shade = m === 0 ? 0 : m < 1000 ? 1 : m < 3000 ? 2 : 3;
    const long = m >= M.LONG_WALK_KM * 1000;
    cells.push(`<span class="d l${shade}${d === now.getDate() ? ' today' : ''}" title="${m ? km(m) : ''}">${d}${long ? '<i>★</i>' : ''}</span>`);
  }
  const month = now.toLocaleDateString(undefined, { month: 'long' });

  const biomes = Object.entries(D.biomes).sort((a, b) => b[1] - a[1]);
  const top = biomes[0]?.[1] || 1;

  el.innerHTML = `
    <div class="stats">
      ${stat('ui:footprints', km(movement.todayM), 'today')}
      ${stat('ui:route', km(weekM), 'this week')}
      ${stat('ui:medal', km(D.totalM), 'all time')}
    </div>
    <h3>Weekly goals <span>Monday to Sunday</span></h3>
    <div class="week-track"><i style="width:${(clamp01(weekM / maxM) * 100).toFixed(1)}%"></i>${goals
      .map((g) => `<b class="${reached.includes(g) ? 'on' : ''}" style="left:${((g * 1000) / maxM) * 100}%"></b>`)
      .join('')}</div>
    <ul class="goals">${goals
      .map((g) => `<li class="${reached.includes(g) ? 'on' : ''}">${svgIcon(reached.includes(g) ? 'ui:check' : 'ui:route', { size: 18 })}<b>${g} km</b><span class="goal-gifts">${rewardIcons(cfg, M.WEEKLY_REWARDS[g])}</span></li>`)
      .join('')}</ul>
    <h3>${esc(month)} <span>${out} ${out === 1 ? 'day' : 'days'} out</span></h3>
    <div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((h) => `<b>${h}</b>`).join('')}${cells.join('')}</div>
    <h3>Distance badges</h3>
    <div class="badges">${M.BADGES_KM.map(
      (k) => `<span class="badge${D.badges.includes(`km${k}`) ? ' on' : ''}">${svgIcon('ui:medal', { size: 22 })}<b>${k} km</b></span>`
    ).join('')}</div>
    ${
      biomes.length
        ? `<h3>Walked per biome <span>badge at ${M.BIOME_BADGE_KM} km</span></h3><ul class="bars">${biomes
            .map(([b, m]) => {
              const B = cfg.BIOMES[b] || {};
              const badge = D.badges.includes(`biome:${b}`);
              return `<li>${svgIcon(B.icon || 'ui:map-pin', { size: 16 })}<span>${esc(B.label || b)}</span><i style="width:${Math.max(4, (m / top) * 100)}%;background:${B.color || '#8aa094'}"></i><em>${badge ? svgIcon('ui:medal', { size: 14, color: '#e7a800' }) : ''}${km(m)}</em></li>`;
            })
            .join('')}</ul>`
        : ''
    }
    <p class="muted">Distance counts while the game is open: walking and running fully, biking half, vehicles not at all. Counting with the game closed needs the phone app.</p>`;
}

// --- bag → Care --------------------------------------------------------------------------------

const SOURCE = {
  liberated: 'Rescued from captivity',
  sanctuary: 'From the sanctuary',
  cleared: 'Found hurt near a cleared area',
  test: 'Test patient (debug)',
};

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
    const status = !p.slot ? 'Waiting for a free care slot' : ready ? 'Recovered: ready to go home' : `${km(p.needM - p.doneM)} of walking to go`;
    return `<li class="patient${ready ? ' ready' : ''}${p.slot ? '' : ' waiting'}" style="--tint:${e.tint}">
      <div class="ring-wrap">${ring(p.doneM / p.needM, ready ? '#3ccf6b' : '#ff6f91', 62)}<span class="patient-art">${svgIcon(`art:${e.art}`, { size: 26, color: '#fff', stroke: 2 })}</span></div>
      <div class="patient-info"><b>${esc(e.name)}</b><span>${esc(SOURCE[p.source] || '')}</span><span class="patient-status">${status}</span></div>
      ${ready ? `<button class="btn-game observe" type="button" data-release="${esc(p.uid)}">${svgIcon('ui:heart', { size: 20 })}<span>Release</span></button>` : ''}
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
        : `<div class="empty-card">${svgIcon('ui:hand-heart', { size: 34 })}<p>Animals you rescue recover here while you walk. Look for the tall light beams on the map: <b>red</b> at zoos and enclosures (liberate them), <b>pink</b> at sanctuaries (one animal a day).</p></div>`
    }
    <h3>Rescue places nearby <span>beams on the map</span></h3>
    ${
      places.length
        ? `<ul class="rescue-places">${places
            .map((pl) => {
              const K = cfg.POI_KINDS[pl.kind] || {};
              return `<li style="--c:${K.color}">${svgIcon(pl.kind === 'sanctuary' ? 'ui:heart' : 'ui:lock', { size: 18, color: K.color })}<span>${esc(pl.name)}</span><b>${km(pl.distanceM)} ${pl.direction}</b></li>`;
            })
            .join('')}</ul>`
        : '<p class="muted">None loaded around you yet. Zoom out on the map to look for beams further away.</p>'
    }
    <p class="muted">${C.released ? `${C.released} released so far. ` : ''}More care slots: every ${R.FOSTER_PER_LEVELS} levels and the 25 km weekly goal (each foster slot helps ${R.FOSTER_USES} animals).</p>`;
  el.querySelectorAll('[data-release]').forEach((b) => b.addEventListener('click', () => on.release(b.dataset.release)));
}

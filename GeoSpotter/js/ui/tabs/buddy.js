// Profile → Buddy: your walking buddy (bond, perks) and the picker. Rules: core/movement.js; glue: js/app/buddy.js.

import { svgIcon } from '../../data/icons.js';
import { bondLevel } from '../../core/movement.js';
import { groupHas } from '../../core/groups.js';
import { esc, km, perkLabel } from '../format.js';
import { ring } from './parts.js';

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
        (p, i) => `<li class="${L > i ? 'on' : ''}">${svgIcon(L > i ? p.icon : 'ui:lock', { size: 18 })}<span>${esc(perkLabel(B, p))}</span><em>${B.LEVELS[i]} ♥</em></li>`
      ).join('')}</ul>
      <button class="btn-quiet" type="button" data-act="pick">${picking ? 'Keep this buddy' : 'Change buddy'}</button>`;
  } else {
    html += `<div class="empty-card">${svgIcon('ui:paw-print', { size: 34 })}<p>Choose a buddy from your sticker book. It walks beside you, and every km you walk together makes your bond stronger.</p></div>`;
  }
  if (!entry || picking) {
    const eligible = catalog
      .filter((e) => groupHas(cfg.GROUPS, e, 'buddy') && collection.has(e.id))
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

// Profile → Buddy: your walking buddy (bond, perks) and the picker. Rules: core/movement.js; glue: js/app/buddy.js.

import { svgIcon } from '../../data/icons.js';
import { bondLevel } from '../../core/movement.js';
import { canBeBuddy } from '../../core/groups.js';
import { coverFrame, coverPicture, drawPage, filmFrame } from '../film.js';
import { esc, km, perkLabel } from '../format.js';
import { headCard } from './parts.js';

/**
 * @param {HTMLElement} el
 * @param {{cfg, movement, collection, catalog:object[], picking:boolean, picture:Function}} d  picture: see drawPage in ui/film.js
 * @param {{choose:(id:string)=>void, togglePicker:()=>void, about:(id:string)=>void}} on
 */
export function renderBuddy(el, { cfg, movement, collection, catalog, picking, picture }, on) {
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
    const share = to ? (bond.hearts - from) / (to - from) : 1;
    html += `
      ${headCard({
        color: '#ff6f91',
        share: bond.progressM / per,
        mark: svgIcon(`art:${entry.art}`, { size: 40, color: '#fff', stroke: 1.8 }),
        picture: coverPicture(collection, id),
        title: esc(entry.name),
        sub: `Bond level ${L} · ${to ? `${to - bond.hearts} ${to - bond.hearts === 1 ? 'heart' : 'hearts'} to level ${L + 1}` : 'best friends'}`,
        extra: `<div class="level-bar"><i style="width:${Math.round(share * 100)}%;background:#ff6f91"></i></div>`,
        facts: [
          ['ui:heart', `next heart in ${km(per - bond.progressM)}`],
          ['ui:footprints', `${km(bond.km)} together`],
          ...(fav ? [[fav.icon, `loves ${esc(fav.label.toLowerCase())}: ×${B.FAVOURITE_MULTIPLIER} there`]] : []),
        ],
      })}
      <h3>Your bond unlocks</h3>
      <ul class="perks">${B.PERKS.map(
        (p, i) => `<li class="${L > i ? 'on' : ''}">${svgIcon(L > i ? p.icon : 'ui:lock', { size: 18 })}<span>${esc(perkLabel(B, p))}</span><em>${B.LEVELS[i]} ♥</em></li>`
      ).join('')}</ul>
      <button class="btn-quiet" type="button" data-act="pick">${picking ? 'Keep this buddy' : 'Change buddy'}</button>
      <button class="btn-quiet" type="button" data-act="about">About this species</button>`;
  } else {
    html += `<div class="empty-card">${svgIcon('ui:paw-print', { size: 34 })}<p>Choose a buddy from your collection. It walks beside you, and every km you walk together makes your bond stronger.</p></div>`;
  }
  if (!entry || picking) {
    const eligible = catalog
      .filter((e) => canBeBuddy(cfg.GROUPS, e) && collection.has(e.id))
      .sort((a, b) => a.name.localeCompare(b.name));
    html += eligible.length
      ? `<h3>Choose a buddy</h3><ul class="film">${eligible
          .map((e) => {
            const hearts = movement.data.bonds[e.id]?.hearts;
            const fav = cfg.BIOMES[e.biomes[0]];
            const sub = `<span class="frame-sub">${hearts ? `${hearts} ♥` : fav ? `loves ${esc(fav.label.toLowerCase())}` : ''}</span>`;
            return filmFrame({ data: `data-buddy="${esc(e.id)}"`, icon: `art:${e.art}`, name: e.name, sub, ...coverFrame(collection, e, cfg), rarity: e.rarity, tint: e.tint, cls: e.id === id ? 'current' : '' });
          })
          .join('')}</ul>`
      : '<p class="muted">Photograph an animal first: a bird, a mammal, an insect, a frog… (plants, fungi and fish stay where they are).</p>';
  }
  drawPage(el, html, picture);
  el.querySelector('[data-act="pick"]')?.addEventListener('click', () => on.togglePicker());
  el.querySelector('[data-act="about"]')?.addEventListener('click', () => on.about(id));
  el.querySelectorAll('[data-buddy]').forEach((b) => b.addEventListener('click', () => on.choose(b.dataset.buddy)));
}

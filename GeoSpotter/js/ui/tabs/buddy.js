// Profile → Buddy: who walks with you, how far you are to the next heart, what your bond brings, and the picker. Rules:
// core/movement.js; glue: js/app/buddy.js.

import { svgIcon } from '../../data/icons.js';
import { bondLevel } from '../../core/movement.js';
import { canBeBuddy } from '../../core/groups.js';
import { coverFrame, coverPicture, filmFrame } from '../film.js';
import { esc, km, perkLabel } from '../format.js';
import { drawPage } from '../page.js';
import { goals, hero } from './parts.js';

/**
 * @param {HTMLElement} el
 * @param {{cfg, movement, collection, catalog:object[], picking:boolean, picture:Function}} d  picture: see drawPage in ui/page.js
 * @param {{choose:(id:string)=>void, togglePicker:()=>void, about:(id:string)=>void}} on
 */
export function renderBuddy(el, { cfg, movement, collection, catalog, picking, picture }, on) {
  const B = cfg.MOVEMENT.BUDDY;
  const id = movement.data.buddyId;
  const entry = id ? catalog.find((e) => e.id === id) : null;
  const home = (e) => cfg.BIOMES[e.biomes[0]]; // where its hearts come faster
  const says = (i) => `${B.LEVELS[i]} ♥: ${perkLabel(B, B.PERKS[i])}`;
  let html = '';
  if (entry) {
    const bond = movement.buddyBond;
    const L = bondLevel(bond.hearts, B.LEVELS);
    const per = B.M_PER_HEART[entry.rarity];
    const { icon, color, label } = home(entry) || {};
    html += `
      ${hero({
        color: 'var(--rose)',
        share: bond.progressM / per,
        mark: svgIcon(`art:${entry.art}`, { size: 64, color: '#fff', stroke: 1.8 }),
        picture: coverPicture(collection, id),
        title: esc(entry.name),
        sub: `<i>${svgIcon('ui:heart', { size: 18, color: 'var(--rose)' })}${bond.hearts}</i><i>${svgIcon('ui:footprints', { size: 18 })}${km(per - bond.progressM)}</i>${icon ? `<i title="Twice as fast here: ${esc(label)}">${svgIcon(icon, { size: 18, color })}×${B.FAVOURITE_MULTIPLIER}</i>` : ''}`,
      })}
      ${goals(B.PERKS.map((p, i) => ({ mark: svgIcon(L > i ? p.icon : 'ui:lock', { size: 25 }), under: `${B.LEVELS[i]} ♥`, on: L > i, data: `data-perk="${i}" aria-label="${esc(says(i))}"` })), 'var(--rose)')}
      <p class="perk">${esc(says(Math.min(L, B.PERKS.length - 1)))}</p>
      <div class="two-buttons">
        <button class="btn-white" type="button" data-act="pick">${svgIcon('ui:paw-print', { size: 20 })}${picking ? 'Keep this one' : 'Change'}</button>
        <button class="btn-white" type="button" data-act="about">${svgIcon('ui:book', { size: 20 })}About it</button>
      </div>`;
  } else {
    html += `<div class="empty-card">${svgIcon('ui:paw-print', { size: 40, color: 'var(--rose)' })}<p>Who walks with you? The further you go together, the closer you get.</p></div>`;
  }
  if (!entry || picking) {
    const eligible = catalog.filter((e) => canBeBuddy(cfg.GROUPS, e) && collection.has(e.id)).sort((a, b) => a.name.localeCompare(b.name));
    html += eligible.length
      ? `<ul class="film pick">${eligible
          .map((e) => {
            const hearts = movement.data.bonds[e.id]?.hearts;
            const hint = hearts ? `${hearts} ♥` : home(e) ? svgIcon(home(e).icon, { size: 18 }) : '';
            return filmFrame({ data: `data-buddy="${esc(e.id)}"`, icon: `art:${e.art}`, name: e.name, sub: `<span class="frame-hint">${hint}</span>`, ...coverFrame(collection, e, cfg), tint: e.tint, cls: e.id === id ? 'current' : '' });
          })
          .join('')}</ul>`
      : '<p class="muted">Photograph an animal first: plants, fungi and fish stay where they are.</p>';
  }
  const page = drawPage(el, html, picture);
  page?.addEventListener('click', (e) => {
    const { act, buddy, perk } = e.target.closest('button')?.dataset || {};
    if (act === 'pick') on.togglePicker();
    if (act === 'about') on.about(id);
    if (perk) page.querySelector('.perk').textContent = says(perk);
    if (buddy) on.choose(buddy);
  });
}

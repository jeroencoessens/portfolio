// Profile → Buddy: who walks with you, how far you are to the next heart, and the picker. What your bond brings is folded in. Rules:
// core/movement.js; glue: js/app/buddy.js.

import { svgIcon } from '../../data/icons.js';
import { bondLevel } from '../../core/movement.js';
import { canBeBuddy } from '../../core/groups.js';
import { WORDS } from '../../data/words.js';
import { coverFrame, coverPicture, filmFrame } from '../film.js';
import { esc, km, perkLabel, say } from '../format.js';
import { drawPage } from '../page.js';
import { bar, facts, fold, unfold } from '../pieces.js';

const W = WORDS.buddy;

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
  let html = '';
  if (entry) {
    const bond = movement.buddyBond;
    const L = bondLevel(bond.hearts, B.LEVELS);
    const per = B.M_PER_HEART[entry.rarity];
    const toHeart = say(W.toHeart, km(per - bond.progressM));
    const land = home(entry);
    html = `
      <div class="card">
        <div class="who">
          <span class="portrait" style="background:${entry.tint}" data-picture="${esc(coverPicture(collection, id))}">${svgIcon(`art:${entry.art}`, { size: 64 })}</span>
          <div><h2 class="big">${esc(entry.name)}</h2><p class="hearts">${svgIcon('ui:heart', { size: 28 })}${bond.hearts}</p></div>
        </div>
        ${bar(bond.progressM / per, toHeart)}
        <p class="lead-line">${toHeart}</p>
      </div>
      <div class="columns">
        <button class="toy btn" type="button" data-act="pick">${picking ? W.keep : W.change}</button>
        <button class="toy btn" type="button" data-act="about">${W.about}</button>
      </div>
      ${picking ? '' : fold('bond', W.bond, facts([land && [land.icon, esc(say(W.twice, land.label.toLowerCase()))], ...B.PERKS.map((perk, i) => [L > i ? perk.icon : 'ui:lock', `${L > i ? '' : `<b>${B.LEVELS[i]} ♥</b> `}${esc(perkLabel(B, perk))}`])]))}`;
  }
  if (!entry || picking) {
    const eligible = catalog.filter((e) => canBeBuddy(cfg.GROUPS, e) && collection.has(e.id)).sort((a, b) => a.name.localeCompare(b.name));
    const frame = (e) => {
      const hearts = movement.data.bonds[e.id]?.hearts;
      return filmFrame({ data: `data-buddy="${esc(e.id)}"`, icon: `art:${e.art}`, name: e.name, sub: hearts ? `<span class="frame-hint">${hearts} ♥</span>` : '', ...coverFrame(collection, e, cfg), tint: e.tint, cls: e.id === id ? 'current' : '' });
    };
    if (!entry && eligible.length) html = `<h2 class="big">${W.who}</h2>`;
    html += eligible.length ? `<ul class="film pick">${eligible.map(frame).join('')}</ul>` : `<p class="empty-line">${W.none}</p>`;
  }
  const page = drawPage(el, html, picture);
  if (!page) return;
  unfold(page);
  page.addEventListener('click', (e) => {
    const { act, buddy } = e.target.closest('button')?.dataset || {};
    if (act === 'pick') on.togglePicker();
    if (act === 'about') on.about(id);
    if (buddy) on.choose(buddy);
  });
}

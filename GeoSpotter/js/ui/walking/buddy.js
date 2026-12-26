// Profile → Buddy: who walks with you, how far you are to the next heart, and the picker. What your bond brings is folded in. Rules:
// core/walking/movement.js; glue: js/app/walking/buddy.js.

import { CONFIG } from '../../config.js';
import { svgIcon } from '../../data/screens/icons.js';
import { bondLevel } from '../../core/walking/movement.js';
import { canBeBuddy } from '../../core/wildlife/groups.js';
import { WORDS } from '../../data/screens/words.js';
import { coverFrame, coverPicture, filmFrame } from '../film/film.js';
import { esc, km, say } from '../base/format.js';
import { bar, facts, fold } from '../base/pieces.js';

const W = WORDS.buddy;

/** What a perk of the bond says (CONFIG.MOVEMENT.BUDDY.PERKS), with its numbers filled in. */
export const perkLabel = ({ label }) => label.replace('{gift}', km(CONFIG.MOVEMENT.BUDDY.GIFT_EVERY_M)).replace('{sense}', km(CONFIG.MOVEMENT.BUDDY.SENSE_RADIUS_M));

/** picking: you're choosing another one */
export function buddyPage({ movement, collection, catalog, byId, picking }) {
  const B = CONFIG.MOVEMENT.BUDDY;
  const id = movement.data.buddyId;
  const entry = byId.get(id);
  let html = '';
  if (entry) {
    const bond = movement.buddyBond;
    const L = bondLevel(bond.hearts, B.LEVELS);
    const per = B.M_PER_HEART[entry.rarity];
    const toHeart = say(W.toHeart, km(per - bond.progressM));
    const land = CONFIG.BIOMES[entry.biomes[0]]; // where its hearts come faster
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
        <button class="toy btn" type="button" data-species="${esc(id)}">${W.about}</button>
      </div>
      ${picking ? '' : fold('bond', W.bond, facts([land && [land.icon, esc(say(W.twice, land.label.toLowerCase()))], ...B.PERKS.map((perk, i) => [L > i ? perk.icon : 'ui:lock', `${L > i ? '' : `<b>${B.LEVELS[i]} ♥</b> `}${esc(perkLabel(perk))}`])]))}`;
  }
  if (!entry || picking) {
    const eligible = catalog.filter((e) => canBeBuddy(CONFIG.GROUPS, e) && collection.has(e.id)).sort((a, b) => a.name.localeCompare(b.name));
    const frame = (e) => {
      const hearts = movement.data.bonds[e.id]?.hearts;
      return filmFrame({ data: `data-buddy="${esc(e.id)}"`, icon: `art:${e.art}`, name: e.name, sub: hearts ? `<span class="frame-hint">${hearts} ♥</span>` : '', ...coverFrame(collection, e), tint: e.tint, cls: e.id === id ? 'current' : '' });
    };
    if (!entry && eligible.length) html = `<h2 class="big">${W.who}</h2>`;
    html += eligible.length ? `<ul class="film pick">${eligible.map(frame).join('')}</ul>` : `<p class="empty-line">${W.none}</p>`;
  }
  return html;
}

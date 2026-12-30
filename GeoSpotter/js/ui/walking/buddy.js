// Profile → Buddy: who walks with you, how far you are to the next heart, and the picker.

import { CONFIG } from '../../config.js';
import { svgIcon } from '../../render/base/icon.js';
import { bondLevel } from '../../core/walking/movement.js';
import { canBeBuddy } from '../../core/wildlife/groups.js';
import { WORDS } from '../../data/screens/words.js';
import { coverFrame, coverPicture, filmFrame } from '../film/film.js';
import { esc, km, say } from '../base/format.js';
import { amount, bar, facts, fold, leadsTo, nothingYet } from '../base/pieces.js';

const W = WORDS.buddy;

/** A perk of the bond, with its numbers filled in. */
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
    const left = km(per - bond.progressM);
    const toHeart = say(W.toHeart, left);
    const land = CONFIG.BIOMES[entry.biomes[0]]; // where its hearts come faster
    html = `
      <div class="card">
        <div class="who">
          <button type="button" class="toy portrait" style="background:${entry.tint}" data-species="${esc(id)}" data-picture="${esc(coverPicture(collection, id))}" aria-label="${esc(say(W.about, entry.name))}">${svgIcon(`art:${entry.art}`, { size: 64 })}</button>
          <div><h2 class="big">${esc(entry.name)}</h2><p class="hearts">${svgIcon('ui:heart', { size: 28 })}${bond.hearts}</p></div>
        </div>
        <span class="corner"><button type="button" class="toy round low" data-act="pick" aria-label="${picking ? W.keep : W.change}">${svgIcon(picking ? 'ui:x' : 'ui:swap')}</button></span>
        ${bar(bond.progressM / per, toHeart)}
        ${leadsTo(amount('ui:footprints', left), svgIcon('ui:heart'), toHeart)}
      </div>
      ${picking ? '' : fold('bond', 'ui:heart', W.bond, facts([land && [land.icon, esc(say(W.twice, land.label.toLowerCase()))], ...B.PERKS.map((perk, i) => [L > i ? perk.icon : 'ui:lock', `${L > i ? '' : `<b>${B.LEVELS[i]} ♥</b> `}${esc(perkLabel(perk))}`])]))}`;
  }
  if (!entry || picking) {
    const eligible = catalog.filter((e) => canBeBuddy(CONFIG.GROUPS, e) && collection.has(e.id)).sort((a, b) => a.name.localeCompare(b.name));
    const frame = (e) => {
      const hearts = movement.data.bonds[e.id]?.hearts;
      return filmFrame({ data: `data-buddy="${esc(e.id)}"`, icon: `art:${e.art}`, name: e.name, sub: hearts ? `<span class="frame-hint">${hearts} ♥</span>` : '', ...coverFrame(collection, e), tint: e.tint, cls: e.id === id ? 'current' : '' });
    };
    if (!entry && eligible.length) html = `<h2 class="big">${W.who}</h2>`;
    html += eligible.length ? `<ul class="film pick">${eligible.map(frame).join('')}</ul>` : nothingYet('ui:paw-print', W.none);
  }
  return html;
}

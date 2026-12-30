// Bag → Collection → Pairs: two small frames of film and a riddle each. They open in place, one at a time.

import { CONFIG } from '../../config.js';
import { missingOf, pairList, pairXp } from '../../core/collection/pairs.js';
import { groupNoun } from '../../core/wildlife/groups.js';
import { WORDS } from '../../data/screens/words.js';
import { BONDS, PAIRS } from '../../data/wildlife/pairs.js';
import { filmFrame, framePicture, speciesFrame } from '../film/film.js';
import { cap, esc, itemIcon, say, sayMany } from '../base/format.js';
import { fold, foldLine, gains, howFarLine, openFold, pebble } from '../base/pieces.js';
import { chanceText, homeText, lookButton } from './finding.js';

const W = WORDS.pairs;

export const openPair = (id) => openFold(`pair/${id}`);

/** The two on film; once they're together as one piece, one step finer. small: only their pictures, for in a line */
function duo(pair, { pairs, collection, lookout, byId }, small) {
  const one = pairs.stateOf(pair, collection) === 'made';
  const { icon, hue } = BONDS[pair.bond];
  const frames = [pair.a, pair.b].map((id) => {
    const frame = speciesFrame(byId.get(id), collection, { sought: lookout.has(id), finer: one ? 1 : 0 });
    return small ? `<span class="frame${frame.picture ? '' : ' blank'}"${frame.tint ? ` style="--own:${frame.tint}"` : ''}><span class="frame-film">${framePicture(frame)}</span></span>` : filmFrame(frame);
  });
  const seam = one ? pebble(icon, { hue, size: small ? 16 : 30 }) : '';
  return small ? `<span class="duo small${one ? ' one' : ''}">${frames.join('')}${seam}</span>` : `<div class="duo${one ? ' one' : ''}"><ul>${frames.join('')}</ul>${seam}</div>`;
}

/** A pair in one line. d: see pairsPage */
export function pairLine(pair, d) {
  const { pairs, collection, byId } = d;
  const called = (id) => (collection.knows(id) ? byId.get(id).name : groupNoun(CONFIG.GROUPS, byId.get(id)));
  const [missing] = missingOf(pair, collection);
  const line = {
    none: () => `${cap(called(pair.a))} & ${called(pair.b)}`,
    half: () => say(W.find, called(missing)),
    ready: () => W.ready,
    made: () => BONDS[pair.bond].name,
  }[pairs.stateOf(pair, collection)]();
  return `${duo(pair, d, true)}<span class="row-words">${esc(pair.title)}<small>${esc(line)}</small></span>`;
}

/** What's in it when it's open. joined: you put them together just now */
function inside(pair, d, joined) {
  const { pairs, collection, lookout, byId, ctx } = d;
  const { name, text } = BONDS[pair.bond];
  const pay = gains(Object.entries({ xp: pairXp(pair, byId, CONFIG.PAIRS), ...CONFIG.PAIRS.GIFT }).map(([id, count]) => ({ icon: id === 'xp' ? 'ui:star' : itemIcon(id), count })));
  const missing = byId.get(missingOf(pair, collection)[0]);
  return {
    none: () => '',
    half: () => `<p><b>${esc(chanceText(missing, ctx))}</b><br>${esc(homeText(missing, ctx))}</p>${lookButton(missing, { lookout, ctx })}`,
    ready: () => `${pay}<button type="button" class="toy btn go wide" data-join="${pair.id}">${W.join}</button>`,
    made: () => `${joined ? pay : ''}<p>${esc(pair.why)}</p><p><b>${name}.</b> ${text}</p>`,
  }[pairs.stateOf(pair, collection)]();
}

/**
 * @param {{pairs:import('../../core/collection/pairs.js').Pairs, collection, lookout, byId:Map<string, object>, ctx:object}} d  ctx: the world now
 * @param {string|null} joined  the one you put together just now: it stays where it was
 */
export function pairsPage(d, joined) {
  const { pairs, collection, byId, ctx } = d;
  const list = pairList(PAIRS, { saved: pairs, collection, byId, regions: ctx.regions, groups: CONFIG.GROUPS });
  const row = (pair) => {
    const is = pair.id === joined ? 'joined' : pairs.stateOf(pair, collection);
    return foldLine(`name="pair" data-fold="pair/${pair.id}" data-pair="${pair.id}" data-state="${is}"`, pairLine(pair, d), duo(pair, d) + inside(pair, d, is === 'joined'));
  };
  const part = (title, some) => (some.length ? `<section>${title && `<h3>${title}<span>${some.length}</span></h3>`}<div class="pair-list">${some.map(row).join('')}</div></section>` : '');
  const bonds = Object.values(BONDS).map(({ name, icon, hue, text }) => `<li class="row">${pebble(icon, { hue })}<span class="row-words"><b>${name}</b><br>${text}</span></li>`);
  return `
    ${list.done ? '' : `<p>${W.what}</p>`}
    ${howFarLine(W.here, list.done, list.total, say(W.done, list.done, list.total))}
    ${part('', PAIRS.filter((p) => p.id === joined || list.ready.includes(p)))}
    ${part(W.half, list.half)}
    ${part(W.made, list.made.filter((p) => p.id !== joined))}
    ${part(W.none, list.here)}
    ${part(W.far, list.far)}
    ${list.elsewhere ? `<p class="quiet">${sayMany(W.elsewhere, list.elsewhere)}</p>` : ''}
    ${fold('bonds', 'ui:pair', W.bonds, `<ul>${bonds.join('')}</ul>`)}`;
}

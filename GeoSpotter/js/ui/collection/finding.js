// How to find a species, for its own page (species.js) and for a pair with a half missing (pairs.js): when to look, where it's at home, and the
// button to look out for it.

import { CONFIG } from '../../config.js';
import { nextSeason } from '../../core/collection/field-guide.js';
import { groupHas } from '../../core/wildlife/groups.js';
import { chanceNow } from '../../core/wildlife/habitat.js';
import { homeHere, seasonsHere } from '../../core/world/regions.js';
import { svgIcon } from '../../data/screens/icons.js';
import { WORDS } from '../../data/screens/words.js';
import { REGIONS } from '../../data/world/regions.js';
import { WHEN_ABOUT } from '../../data/world/world-labels.js';
import { listOf, say } from '../base/format.js';

const W = WORDS.species;
const FEW = 3; // regions, for a species you don't know yet

/** Regions in a sentence: "Lapland, the Alps and Siberia"; most: this many, and the rest as a number. */
export function regionList(ids, most = Infinity) {
  const names = ids.map((id) => (id === '*' ? W.everywhere : REGIONS[id].name.replace(/^The /, 'the ')));
  return listOf(names.length > most ? [...names.slice(0, most - 1), say(W.more, names.length - most + 1)] : names, W.and);
}

/** Could you meet it right now, and if not, when? ctx: the world now */
export function chanceText(entry, ctx) {
  const seasons = seasonsHere(entry, ctx.regions);
  return {
    now: W.now,
    time: say(W.time, listOf(entry.time.map((t) => WHEN_ABOUT[t]), W.or)),
    season: say(W.season, nextSeason(seasons, ctx.season)),
    visits: say(W.visits, listOf(seasons, W.or)),
    region: W.far,
  }[chanceNow(entry, ctx, CONFIG.GROUPS)];
}

/** Where it's at home. Its region for someone here comes first: that's how local it is. */
export function homeText(entry, { regions }, known) {
  if (entry.lives.includes('*')) return W.world;
  const own = homeHere(entry, regions)?.region;
  return say(W.home, regionList([...entry.lives].sort((a, b) => (b === own) - (a === own)), known ? Infinity : FEW));
}

/** Look out for it (app/wildlife/lookout.js), or not any more: where it lives, and as long as you do. */
export function lookButton(entry, { lookout, ctx }) {
  const on = lookout.has(entry.id);
  if (!on && (groupHas(CONFIG.GROUPS, entry, 'farmed') || !homeHere(entry, ctx.regions))) return '';
  return `<button type="button" class="toy btn wide" data-lookout="${entry.id}" aria-pressed="${on}">${svgIcon('ui:binoculars')}${on ? W.looking : W.lookOut}</button>`;
}

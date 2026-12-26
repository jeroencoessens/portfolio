// A picture as a frame of film: what it's printed on says how rare it is. The rarity of the species, one better for a Perfect shot (or a
// lucky frame on a lost roll) and for its whole shot list, and a shiny is always the last one. Numbers: CONFIG.ROLLS. Pure; port 1:1.

import { homeOf } from '../wildlife/groups.js';
import { hashString } from '../base/hash.js';
import { mixHex } from '../base/colour.js';
import { SHINY } from '../wildlife/skins.js';

/** The finish of a frame: an index of FINISHES. better: so many finishes better than the species' own. */
export function finishOf(entry, look, better, rules) {
  const last = rules.FINISHES.length - 1;
  return look === SHINY ? last : Math.min(last - 1, rules.FINISH_OF[entry.rarity] + better);
}

/** The finish of a look you have (core/collection/collection.js picturesOf): your photo's or the found frame's, whichever is better. −1: neither. */
export const bestFinish = (entry, look, { photo, perfect, complete, found }, rules) =>
  Math.max(photo ? finishOf(entry, look, Number(!!perfect) + Number(!!complete), rules) : -1, found ? found.finish : -1);

/**
 * A look in the collection as a frame. The animal, the place and the light are your photo's, or the found frame's as long as you
 * have no photo of it. With neither it's a portrait: you only know the species from caring for one.
 * @param {{photo?:object, perfect?:boolean, complete?:boolean, found?:object}} have  core/collection/collection.js picturesOf
 */
export function frameOf(entry, look, have, { rules, groups }) {
  const { photo, found } = have;
  const shown = photo || found || {};
  return {
    entry,
    look,
    finish: photo || found ? bestFinish(entry, look, have, rules) : finishOf(entry, look, 0, rules),
    biome: shown.biome || homeOf(groups, entry),
    daylight: shown.daylight || entry.time[0],
    size: shown.size,
    build: shown.build,
    seed: photo?.view?.seed ?? found?.seed ?? hashString(`${entry.id}/${look}`),
  };
}

/** The colours a frame is printed in: those of a biome, darker at dusk and at night. The tables: data/film/film.js. */
export function printColours(biome, daylight, { DARK, DARKER, DAY, DEEP_SUN }) {
  const day = DAY[biome];
  const dark = DARK[daylight];
  const c = dark ? Object.fromEntries(Object.keys(day).map((k) => [k, mixHex(day[k], dark[k], DARKER[k])])) : day;
  return { ...c, deep: DEEP_SUN[daylight] };
}

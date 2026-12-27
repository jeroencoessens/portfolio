// What a look is printed on (its finish, an index of CONFIG.ROLLS.FINISHES), and a look as a frame of film.

import { homeOf } from '../wildlife/groups.js';
import { hashString } from '../base/hash.js';
import { mixHex } from '../base/colour.js';
import { SHINY } from '../wildlife/skins.js';

/** better: so many finishes up from the species' own. Only a shiny gets the last one. */
export function finishOf(entry, look, better, rules) {
  const last = rules.FINISHES.length - 1;
  return look === SHINY ? last : Math.min(last - 1, rules.FINISH_OF[entry.rarity] + better);
}

/** The finer one of your photo and the found frame (picturesOf in core/collection/collection.js); −1: neither. */
export const bestFinish = (entry, look, { photo, perfect, complete, found }, rules) =>
  Math.max(photo ? finishOf(entry, look, Number(!!perfect) + Number(!!complete), rules) : -1, found ? found.finish : -1);

/** A look as a frame: the animal, the place and the light of your photo, or else of the found frame. With neither it's a portrait. have: picturesOf() */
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

/** Those of the biome, darker in twilight and at night. The tables: data/film/film.js */
export function printColours(biome, daylight, { DARK, DARKER, DAY, DEEP_SUN }) {
  const day = DAY[biome];
  const dark = DARK[daylight];
  const c = dark ? Object.fromEntries(Object.keys(day).map((k) => [k, mixHex(day[k], dark[k], DARKER[k])])) : day;
  return { ...c, deep: DEEP_SUN[daylight] };
}

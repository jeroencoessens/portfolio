// Golden rows: lost rolls: what's on them, and what a frame is printed on (js/core/film/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { REGIONS } from '../../js/data/world/regions.js';
import { CATALOG } from '../../js/data/wildlife/catalog.js';
import { SPECIES_INFO } from '../../js/data/wildlife/species-info.js';
import { groupHas } from '../../js/core/wildlife/groups.js';
import { allLooks } from '../../js/core/wildlife/skins.js';
import * as FILM from '../../js/data/film/film.js';
import { APPROACHES, ROLES } from '../../js/data/wildlife/types.js';
import { WORDS } from '../../js/data/screens/words.js';
import { DAYLIGHT_ICON, WHEN_TAKEN } from '../../js/data/world/world-labels.js';
import { bestFinish, finishOf, frameOf, printColours } from '../../js/core/film/finish.js';
import { wordsOn } from '../../js/core/film/frame-words.js';
import { clueOf, placesFor, poolOf, rollOdds, rollSeed, sparePollen, whatsOnIt } from '../../js/core/film/rolls.js';
import { digest, ENTRY, IN, T0 } from './kit.js';

const lostIn = (id) => CONFIG.ROLLS.PLACES.find((p) => p.id === id);
const ON_A_ROLL = { catalog: CATALOG, groups: CONFIG.GROUPS, skins: CONFIG.SKINS, rules: CONFIG.ROLLS, table: REGIONS };
const ALL_LOOKS = Object.fromEntries(CATALOG.map((e) => [e.id, allLooks(CONFIG.SKINS)]));
const PHOTO = { at: T0, tier: 'sharp', biome: 'park', daylight: 'night', size: 0.4, build: 0.6, view: { seed: 77 } };
const FOUND = { at: T0, finish: 3, biome: 'forest', daylight: 'twilight', size: 0.1, build: 0.2, seed: 99 };

export const tables = {
  // What you guess by, for everything that can be on a roll.
  'rolls.clueOf': { ask: (id) => clueOf(ENTRY(id), SPECIES_INFO[id]), rows: CATALOG.filter((e) => !groupHas(CONFIG.GROUPS, e, 'farmed')).map((e) => [e.id]) },
  'rolls.placesFor': { ask: (realm) => placesFor(realm, CONFIG.ROLLS).map((p) => p.id), rows: Object.keys(IN).map((realm) => [realm]) },
  'rolls.poolOf': {
    ask: (where) => {
      const ids = poolOf(lostIn(where), CATALOG, CONFIG.GROUPS, REGIONS).map((e) => e.id);
      return [digest(ids), ids.slice(0, 5)];
    },
    rows: CONFIG.ROLLS.PLACES.map((p) => [p.id]),
  },
  'rolls.rollSeed': { ask: rollSeed, rows: [[1, 0], [1, 1], [3141592653, 0], [3141592653, 1000]] },
  // What's on one, when you know nothing, one look, every look, or every look but one (that's the one).
  'rolls.whatsOnIt': {
    ask: (where, realm, opened, known, but) => whatsOnIt({ ...ON_A_ROLL, place: lostIn(where), regions: IN[realm], known: known === 'all' ? { ...ALL_LOOKS, ...but } : known, seed: rollSeed(3141592653, opened) }),
    rows: [
      ['indomalayan', 'palearctic', 0, {}], ['night', 'palearctic', 1, { 'tawny-owl': ['classic'] }], ['palearctic', 'nearctic', 2, {}], ['australasian', 'palearctic', 3, 'all'],
      ...[0, 1, 2, 3, 4].map((n) => ['australasian', 'palearctic', n, 'all', { 'laughing-kookaburra': ['classic', 'golden', 'dusky', 'frost'] }]),
    ],
  },
  'finish.printColours': { ask: (biome, daylight) => printColours(biome, daylight, FILM), rows: [['forest', 'day'], ['forest', 'night'], ['beach', 'twilight'], ['urban', 'night']] },
  'finish.finishOf': { ask: (id, look, better) => finishOf(ENTRY(id), look, better, CONFIG.ROLLS), rows: [['european-robin', 'classic'], ['european-robin', 'shiny'], ['eurasian-otter', 'frost'], ['bengal-tiger', 'classic']].flatMap((f) => [0, 1, 2].map((better) => [...f, better])) },
  'finish.bestFinish': { ask: (id, look, have) => bestFinish(ENTRY(id), look, have, CONFIG.ROLLS), rows: [{}, { photo: PHOTO }, { photo: PHOTO, perfect: true }, { photo: PHOTO, complete: true }, { photo: PHOTO, perfect: true, complete: true }, { found: FOUND }, { photo: PHOTO, perfect: true, found: FOUND }].map((have) => ['european-robin', 'classic', have]) },
  'finish.frameOf': {
    ask: (id, look, have) => frameOf(ENTRY(id), look, have, { rules: CONFIG.ROLLS, groups: CONFIG.GROUPS }),
    rows: [{ photo: PHOTO, perfect: true }, { photo: PHOTO, found: FOUND }, { found: FOUND }].map((have) => ['european-robin', 'dusky', have]).concat([['bengal-tiger', 'classic', { photo: { at: T0 } }], ['laying-hen', 'classic', {}]]),
  },
  'frameWords.wordsOn': {
    ask: (id, look, daylight, size, build) => wordsOn({ entry: ENTRY(id), look, daylight, size, build }, SPECIES_INFO[id], CONFIG, { print: WORDS.print, roles: ROLES, approaches: APPROACHES, daylightIcon: DAYLIGHT_ICON, whenTaken: WHEN_TAKEN }),
    rows: [['european-robin', 'classic', 'day', 0.4, 0.6], ['european-robin', 'golden', 'twilight'], ['tawny-owl', 'shiny', 'night', 1, 1], ['laying-hen', 'classic', 'day', 0, 0], ['english-oak', 'classic', 'day', 0.5, 0.5]],
  },
  'rolls.rollOdds': { ask: (where, known) => rollOdds({ ...ON_A_ROLL, place: lostIn(where), regions: IN.palearctic, known: known ? ALL_LOOKS : {} }, 200), rows: [['indomalayan', false], ['night', false], ['australasian', true]] },
  'rolls.sparePollen': { ask: (frames) => sparePollen(frames.map(([id, news]) => ({ entry: ENTRY(id), news })), CONFIG.SNAP.POLLEN), rows: [[[]], [[['european-robin', 'spare'], ['bengal-tiger', 'spare'], ['red-fox', 'new']]]] },
};

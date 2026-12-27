// Golden rows and stories: the collection, the field guide and searching (js/core/collection/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { REGIONS } from '../../js/data/world/regions.js';
import { CATALOG } from '../../js/data/wildlife/catalog.js';
import { PAIRS } from '../../js/data/wildlife/pairs.js';
import { SPECIES_INFO } from '../../js/data/wildlife/species-info.js';
import { FILTERS, LETTERS, THREATENED } from '../../js/data/collection/search.js';
import { groupHas } from '../../js/core/wildlife/groups.js';
import { rollSeed, sparePollen, whatsOnIt } from '../../js/core/film/rolls.js';
import { Collection, shotScore, viewOf } from '../../js/core/collection/collection.js';
import { canMeet, frameNumbers, guideEntries, homeSections, howFar, finestFinds, nextSeason, nthFact, placeProgress, rescuedFrom } from '../../js/core/collection/field-guide.js';
import { Lookout, nearestOf } from '../../js/core/collection/lookout.js';
import { missingOf, pairList, Pairs, pairsOf, pairXp } from '../../js/core/collection/pairs.js';
import { aboutSpecies, filtersFor, inOrder, searchSpecies, SearchWords, wordOf } from '../../js/core/collection/search.js';
import { CAMDEN, DAY, digest, ENTRY, IN, MINUTE, SECOND, T0, VIC } from './kit.js';

const WORDS = new SearchWords(FILTERS, LETTERS);
const ABOUT = ['european-robin', 'common-swift', 'tawny-owl', 'laying-hen', 'capybara', 'peacock-butterfly', 'rock-pigeon'].map((id) => [id]);
const listed = (it, scope, realm) => guideEntries({ scope, catalog: CATALOG, groups: CONFIG.GROUPS, collection: it, regions: IN[realm] });
const asked = (it, season, daylight) => (e) => aboutSpecies(e, { collection: it, ctx: { season, daylight, regions: IN.palearctic }, threatened: (id) => THREATENED.includes(SPECIES_INFO[id].status) });
const WORLD = { realm: 'palearctic', season: 'winter', daylight: 'day', weather: null, tempC: 3.5, zone: 'temperate' };
const BY_ID = new Map(CATALOG.map((e) => [e.id, e]));
const PAIR = (id) => PAIRS.find((p) => p.id === id);
/** A collection of which only one thing is asked: did you meet it? */
const met = (...ids) => ({ has: (id) => ids.includes(id) });
const [OAK, ROWAN] = ['eurasian-jay+english-oak', 'bohemian-waxwing+rowan'];
const frame = (entry, look, finish, n) => ({ entry, look, finish, biome: 'forest', daylight: 'day', size: 0.5, build: 0.25, seed: n });

export const tables = {
  'collection.shotScore': { ask: shotScore, rows: [[{}], [{ tier: 'clear', bonuses: [] }], [{ tier: 'perfect', bonuses: ['a', 'b', 'c'] }]] },
  // What it takes to take a photo again: whole degrees, and nothing that isn't known.
  'collection.viewOf': {
    ask: viewOf,
    rows: [
      [{ facing: 359.6, yaw: -12.4, zoom: 0.456, seed: 77, zone: 'temperate', ground: 'frost', sun: { azimuth: 205.5, altitude: -3.5 } }],
      [{ facing: -360, yaw: 725.5, zoom: 1, seed: 4000000000, zone: 'tropical', ground: null, sun: { azimuth: 12.2, altitude: 61.5 } }],
    ],
  },
  'search.wordOf': { ask: (filter, id) => wordOf(FILTERS, filter, id), rows: [['shot', 'ease'], ['role', 'pollinator'], ['season', 'winter']] },
  'search.plain': { ask: (text) => WORDS.plain(text), rows: [['Tūī'], ['’Apapane'], ["Cooper's  hawk"], ['  Grey-headed (flying) fox '], ['BÄR & Löwe'], ['7-spot'], ['10 spots'], ['!?'], ['']] },
  'search.parse': {
    ask: (text) => WORDS.parse(text),
    rows: [[''], [' , & ! '], ['Red fox'], ['birds, mammals & rare'], ['birds,!rare|! night;winter : Fox'], ['!!birds'], ['& birds,'], ['robin!'], ['birds !rare'], ['bird!swan'], ['birds, trees ! rare!night']],
  },
  'search.parts': { ask: (plain) => WORDS.parts(plain), rows: [['fox'], ['very rare fox'], ['rare fox'], ['night heron'], ['farm animals at ease'], ['very']] },
  'search.isOn': { ask: (text, word) => WORDS.isOn(text, word), rows: [['', 'birds'], ['bird', 'birds'], ['trees, Birds & rare', 'birds'], ['!birds', 'birds'], ['birds of prey', 'birds'], ['rare', 'very rare'], ['birds !rare', 'birds'], ['birds !rare', 'rare']] },
  // A button puts its word next to the others of its filter, and takes it out again; what you typed yourself stays.
  'search.toggle': {
    ask: (text, word) => WORDS.toggle(text, word),
    rows: [
      ['', 'birds'], ['birds', 'mammals'], ['birds, mammals', 'birds'], ['birds', 'birds'], ['ow', 'rare'], ['ow & rare', 'rare'], ['!birds', 'birds'], ['birds & rare', 'very rare'], ['Bird & Fox', 'birds'],
      ['!birds & rare', 'fish'], ['birds, fox', 'mammals'], ['birds & birds, trees', 'birds'], ['  Fox  ', 'macro'], ['birds !rare', 'mammals'],
    ],
  },
  'search.suggest': {
    ask: (text, most) => WORDS.suggest(text, most),
    rows: [['b', 6], ['bi', 6], ['Birds', 6], ['fox & ni', 6], ['mush', 6], ['!ra', 6], ['very', 6], ['se', 1], ['zz', 6], ['birds, ', 6], ['fa', 6], ['', 6], ['birds !ra', 6]],
  },
  'search.finish': { ask: (text, word) => WORDS.finish(text, word), rows: [['fox & ni', 'night'], ['mus', 'mushrooms'], ['birds,!ra', 'rare'], [' ! ra', 'rare'], ['birds !ra', 'rare']] },
  // The whole catalogue, when you know all of it, or nothing: how many, and the first five.
  'search.searchSpecies': {
    ask: (text, known) => {
      const found = searchSpecies(CATALOG, text, WORDS, (e) => ({ known, met: known, looks: [], seasons: e.seasons }));
      return [digest(found.map((e) => e.id)), found.slice(0, 5).map((e) => e.id)];
    },
    rows: [
      ...['', '!', 'fox', 'FOX', 'red fox', 'fox red', 'vulp', 'ulpes', 'birds, mammals & rare', 'very rare bird', 'rare bird', 'night heron', 'night & heron', '!birds & owl', 'tui', 'Tūī', 'rare', 'bee cafe & trees', 'macro, scenic', 'landscape', 'winter & beach & !birds', 'dawn', 'city night', 'fish', 'xyz', '!xyz', 'met', 'unknown', 'perfect', 'mush', 'mu', 'birds & very', 'fox & mush', 'golden', '!golden', 'golden & birds', 'shiny', 'birds !rare', 'bird!swan'].map((text) => [text, true]),
      ...['fox', '!fox', 'birds', 'red & mammals', 'unknown', 'bi', 'fo', 'xyz & bi', 'golden'].map((text) => [text, false]),
    ],
  },
  'search.inOrder': {
    ask: (order, ids) => inOrder(ids.map(ENTRY), order, WORDS).map((e) => e.id),
    rows: ['newest', 'name', 'rarest'].map((order) => [order, ['red-fox', 'tui', 'bengal-tiger', 'mallard', 'european-robin', 'barn-owl', 'arctic-fox']]),
  },
  'pairs.pairsOf': { ask: (id) => pairsOf(PAIRS, id).map((p) => p.id), rows: [['english-oak'], ['common-frog'], ['red-fox']] },
  'pairs.pairXp': { ask: (id) => pairXp(PAIR(id), BY_ID, CONFIG.PAIRS), rows: PAIRS.map(({ id }) => [id]) },
  'lookout.nearestOf': {
    ask: (ids, ...animals) => nearestOf(ids, animals.map(([species, d]) => ({ species, d }))),
    rows: [[[]], [['red-fox']], [['red-fox', 'mallard'], ['mallard', 80], ['red-fox', 900.5], ['mallard', 79.9], ['tui', 1], ['mallard', 79.9]], [['tui', 'red-fox'], ['red-fox', 0]]],
  },
  'fieldGuide.canMeet': { ask: (id) => Object.keys(IN).filter((realm) => canMeet(ENTRY(id), IN[realm], CONFIG.GROUPS)), rows: ABOUT },
  'fieldGuide.nthFact': {
    ask: (id, nth, loaded = true) => nthFact(ENTRY(id), loaded ? SPECIES_INFO[id] : undefined, nth),
    rows: [['red-fox', 0], ['red-fox', 1], ['red-fox', 2], ['red-fox', 3], ['red-fox', 7], ['red-fox', 5, false], ['pig', 1]],
  },
  'fieldGuide.nextSeason': { ask: nextSeason, rows: [[['spring', 'summer'], 'winter'], [['spring', 'summer'], 'summer'], [['summer', 'autumn'], 'summer'], [['winter'], 'winter'], [['autumn', 'winter'], 'spring']] },
  'fieldGuide.rescuedFrom': { ask: (id) => rescuedFrom(ENTRY(id), CONFIG.POI_KINDS, CONFIG.FARMS.TYPES), rows: CATALOG.filter((e) => groupHas(CONFIG.GROUPS, e, 'farmed')).map((e) => [e.id]) },
};

export const classes = {
  // The species you've met come with each question.
  Pairs: {
    new: (store) => new Pairs({ store }),
    events: ['changed'],
    stateOf: (it, pair, ...ids) => [it.stateOf(PAIR(pair), met(...ids)), missingOf(PAIR(pair), met(...ids))],
    ready: (it, ...ids) => it.ready(PAIRS, met(...ids)).map((p) => p.id),
    make: (it, pair, now, ...ids) => it.make(PAIR(pair), met(...ids), now),
    list: (it, realm, ...ids) => {
      const { elsewhere, done, total, ...parts } = pairList(PAIRS, { saved: it, collection: met(...ids), byId: BY_ID, regions: IN[realm], groups: CONFIG.GROUPS });
      return [Object.fromEntries(Object.entries(parts).map(([part, pairs]) => [part, pairs.length > 9 ? digest(pairs.map((p) => p.id)) : pairs.map((p) => p.id)])), elsewhere, done, total];
    },
  },
  Lookout: { new: (store) => new Lookout({ most: CONFIG.LOOKOUT.MOST, store }), events: ['changed'] },
  Collection: {
    new: (store) => new Collection({ store, skins: CONFIG.SKINS, rolls: CONFIG.ROLLS }),
    events: ['changed'],
    observe: (it, id, ...given) => it.observe(ENTRY(id), ...given),
    markReleased: (it, id, ...given) => it.markReleased(ENTRY(id), ...given),
    entries: (it, scope, realm) => listed(it, scope, realm).map((e) => e.id),
    sections: (it, realm) => homeSections(listed(it, 'region', realm), it, IN[realm], CONFIG.GROUPS),
    frameNumbers: (it) => frameNumbers(it),
    finestFinds: (it, most) => finestFinds(it, CATALOG, CONFIG.ROLLS, most).map(({ entry, look, finish, at }) => [entry.id, look, finish, at]),
    placeProgress: (it, realm) => placeProgress(IN[realm], { catalog: CATALOG, groups: CONFIG.GROUPS, collection: it }),
    howFar: (it, ...ids) => howFar(ids.map(ENTRY), it),
    about: (it, id, season, daylight) => asked(it, season, daylight)(ENTRY(id)),
    search: (it, scope, text, season, daylight) => searchSpecies(listed(it, scope, 'palearctic'), text, WORDS, asked(it, season, daylight)).map((e) => e.id),
    filters: (it, scope, season, daylight) => filtersFor(listed(it, scope, 'palearctic'), FILTERS, asked(it, season, daylight)).map((f) => [f.title, f.folded, f.words]),
    openRoll: (it, where, realm, player, now) => {
      const [place, known] = [CONFIG.ROLLS.PLACES.find((p) => p.id === where), it.looksKnown()];
      const roll = whatsOnIt({ catalog: CATALOG, groups: CONFIG.GROUPS, skins: CONFIG.SKINS, rules: CONFIG.ROLLS, table: REGIONS, place, regions: IN[realm], known, seed: rollSeed(player, it.data.rolls) });
      const frames = it.addRoll(roll, place, now);
      return [frames.map((f) => `${f.entry.id}/${f.look}/${f.finish}: ${f.news}`), sparePollen(frames, CONFIG.SNAP.POLLEN)];
    },
    addRoll: (it, frames, place, now) => it.addRoll(frames.map((f) => ({ ...f, entry: ENTRY(f.entry) })), { id: place }, now),
  },
};

export const stories = [
  {
    title: 'One species, photographed again and again',
    of: 'Collection',
    steps: [
      ['observe', 'red-fox', { instance: '1_1:1', biome: 'park', skin: 'golden', size: 0.4, build: 0.5 }, WORLD, { tier: 'clear', bonuses: [], film: 'film', lat: 51.53134999, lng: -0.16005 }, T0],
      ['observe', 'red-fox', { instance: '1_1:1', biome: 'park', skin: 'golden', size: 0.4, build: 0.5 }, WORLD, { tier: 'perfect', bonuses: [] }, T0 + 1], // the same one
      ['observe', 'red-fox', { instance: '1_2:1', biome: 'forest', skin: 'golden', size: 0.2, build: 0.5 }, WORLD, { tier: 'sharp', bonuses: [], buddy: 'mallard' }, T0 + 2],
      ['observe', 'red-fox', { instance: '1_3:1', biome: 'park', skin: 'golden', size: 0.9, build: 0.5 }, WORLD, { tier: 'clear', bonuses: ['light'] }, T0 + 3], // as good: the first one stays
      ['observe', 'red-fox', { instance: '1_4:1', biome: 'park', skin: 'golden' }, WORLD, { tier: 'perfect', bonuses: [] }, T0 + 4],
      ['observe', 'red-fox', { instance: '1_5:1', biome: 'park', skin: 'golden' }, WORLD, { tier: 'sharp', bonuses: ['moment', 'closeup', 'light'], lat: 51.53135001, lng: -0.16005 }, T0 + 5], // better, and it was perfect once
      ['observe', 'red-fox', { instance: '1_6:1', biome: 'park', skin: 'golden', shiny: true }, WORLD, { tier: 'sharp', bonuses: ['moment', 'closeup', 'light'] }, T0 + 6],
      ['cover', 'red-fox'], ['looksOf', 'red-fox'], ['picturesOf', 'red-fox', 'golden'], ['totals'], ['firstAt', 'red-fox'],
      ['setArea', 'red-fox', 'golden', T0 + 4, CAMDEN, T0 + 8], ['setArea', 'red-fox', 'golden', T0 + 5, null, T0 + 8], ['setArea', 'mallard', 'golden', T0 + 5, VIC, T0 + 8],
      ['setArea', 'red-fox', 'golden', T0 + 5, CAMDEN, T0 + 8], ['setArea', 'red-fox', 'golden', T0 + 5, VIC, T0 + 9], ['setArea', 'red-fox', 'shiny', T0 + 6, VIC, T0 + 9],
      ['triesOf', 'red-fox'], ['tried', 'red-fox', T0 + 9], ['tried', 'red-fox', T0 + 9], ['tried', 'mallard', T0 + 9], ['triesOf', 'red-fox'], // films that came to nothing…
      ['observe', 'red-fox', { instance: '1_7:1', biome: 'park', skin: 'golden' }, WORLD, { tier: 'clear', bonuses: [] }, T0 + 9], ['triesOf', 'red-fox'], ['triesOf', 'mallard'], // …until it's sharp
      ['collectedAtCellSince', '1_1', T0], ['collectedAtCellSince', '1_1', T0 + 1], ['collectedAtCellSince', '1', T0], ['isCollected', '1_1:1'], ['isCollected', '1_1:2'],
    ],
  },
  {
    title: 'A shot list: what a photo that you did not keep adds, and all of it',
    of: 'Collection',
    save: {
      species: { 'red-fox': { count: 3, firstAt: T0, lastAt: T0, atEase: 1, shots: ['ease', 'moment', 'light'] }, mallard: { count: 1, firstAt: T0, lastAt: T0, shots: [] } },
      looks: { 'red-fox': { classic: { count: 3, firstAt: T0, lastAt: T0, perfect: true, photo: { at: T0, tier: 'perfect', bonuses: ['moment', 'light'], film: 'film' } } }, mallard: { classic: { count: 1, firstAt: T0, lastAt: T0, photo: { at: T0 } } } },
    },
    steps: [
      ['shotsOf', 'red-fox'], ['shotsOf', 'mallard'], ['shotsOf', 'bengal-tiger'],
      ...[['hand'], ['hand', 'closeup'], ['ease', 'beat']].flatMap((bonuses, i) => [
        ['observe', 'red-fox', { instance: `4_${i}:1`, biome: 'park', skin: 'classic', list: ['ease', 'moment', 'closeup', 'light', 'hand', 'beat'] }, WORLD, { tier: 'clear', bonuses, circle: 70 + i }, T0 + 1 + i],
        ['shotsOf', 'red-fox'], ['picturesOf', 'red-fox', 'classic'],
      ]),
      ['finestFinds', 3], ['picturesOf', 'red-fox', 'dusky'], ['totals'],
    ],
  },
  {
    title: 'What the save of the collection forgets',
    of: 'Collection',
    steps: [
      ...[0, 2 * DAY, 2 * DAY + 1].flatMap((later, i) => [
        ['observe', 'mallard', { instance: `2_${i}:1`, biome: 'water' }, WORLD, { tier: 'clear', bonuses: [] }, T0 + later],
        ['isCollected', '2_0:1'],
      ]),
      ['record', 'mallard'], ['reset', T0 + 3 * DAY], ['totals'],
    ],
  },
  {
    title: 'Cared for, seen, and met at last',
    of: 'Collection',
    save: { species: {}, rolls: 2 },
    steps: [
      ['knows', 'laying-hen'], ['markReleased', 'laying-hen', T0], ['markReleased', 'laying-hen', T0 + 1], ['has', 'laying-hen'], ['cover', 'laying-hen'],
      ['addRoll', [frame('toco-toucan', 'classic', 1, 1), frame('toco-toucan', 'dusky', 2, 2), frame('laying-hen', 'classic', 0, 3)], 'neotropic', T0 + 2],
      ['has', 'toco-toucan'], ['knows', 'toco-toucan'], ['knownIds'], ['cover', 'toco-toucan'], ['foundOf', 'mallard'], ['totals'],
      ['addRoll', [frame('toco-toucan', 'classic', 1, 4), frame('toco-toucan', 'dusky', 3, 5), frame('toco-toucan', 'shiny', 4, 6)], 'night', T0 + 3],
      ['cover', 'toco-toucan'], ['firstAt', 'toco-toucan'], ['firstAt', 'laying-hen'], ['firstAt', 'mallard'], ['looksKnown'],
      ['observe', 'toco-toucan', { instance: '3_1:1', biome: 'forest', skin: 'classic', size: 0.5, build: 0.5 }, WORLD, { tier: 'clear', bonuses: [] }, T0 + 4], // your own photo comes first
      ['cover', 'toco-toucan'], ['picturesOf', 'toco-toucan', 'classic'], ['firstAt', 'toco-toucan'], ['totals'],
      ['addRoll', [frame('toco-toucan', 'classic', 2, 7), frame('toco-toucan', 'classic', 2, 8)], 'neotropic', T0 + 5],
    ],
  },
  {
    title: 'What the guide and search say about it', // met, cared for, and seen on a lost roll: the tiger only there, the capybara before it was met
    of: 'Collection',
    steps: [
      ...['european-robin', 'red-fox', 'capybara', 'english-oak'].map((id, i) => ['observe', id, { instance: `1_${i}:5`, biome: 'park' }, WORLD, { tier: 'clear', bonuses: [] }, T0 + i * MINUTE]),
      ['markReleased', 'laying-hen', T0 + 30 * SECOND], ['addRoll', [frame('bengal-tiger', 'classic', 1, 1), frame('capybara', 'classic', 1, 2)], 'neotropic', T0 + 90 * SECOND],
      ['observe', 'red-fox', { instance: '2_1:5', biome: 'forest', shiny: true }, WORLD, { tier: 'perfect', bonuses: ['ease'] }, T0 + 9 * MINUTE],
      ['entries', 'mine', 'palearctic'], ['frameNumbers'], ['sections', 'palearctic'], ['sections', 'neotropic'], ['howFar'], ['howFar', 'red-fox', 'bengal-tiger', 'mallard'], ['finestFinds', 99], ['finestFinds', 2],
      ...Object.keys(IN).map((realm) => ['placeProgress', realm]),
      ...['european-robin', 'common-swift', 'tawny-owl', 'laying-hen', 'capybara', 'red-fox', 'bengal-tiger'].flatMap((id) => [['about', id, 'winter', 'night'], ['about', id, 'summer', 'day']]),
      ['search', 'region', 'now', 'summer', 'day'], ...['now', 'met', 'seen', 'unknown & farm', 'perfect', 'at ease, seen', 'shiny', 'threatened', 'tiger'].map((text) => ['search', 'region', text, 'winter', 'night']),
      ...['met', 'seen', 'unknown', 'perfect', 'shiny', 'robin, tiger & !birds'].map((text) => ['search', 'mine', text, 'winter', 'night']),
      ['filters', 'mine', 'winter', 'night'], ['filters', 'region', 'winter', 'night'], ['filters', 'region', 'summer', 'day'],
      // In order of what you photographed last: also a look you had, when the new photo isn't better.
      ...['red-fox', 'bengal-tiger', 'laying-hen', 'mallard'].flatMap((id) => [['latestLook', id], ['lastAt', id]]),
      ['observe', 'red-fox', { instance: '3_1:5', biome: 'park' }, WORLD, { tier: 'clear', bonuses: [] }, T0 + 10 * MINUTE], ['latestLook', 'red-fox'], ['cover', 'red-fox'],
      ['observe', 'european-robin', { instance: '3_2:5', biome: 'park', skin: 'golden' }, WORLD, { tier: 'clear', bonuses: [] }, T0 + 11 * MINUTE], ['entries', 'mine', 'palearctic'], ['frameNumbers'],
      // The finest film first, then the rarest, the newest, and by id.
      ...[['tawny-owl', 12], ['rock-pigeon', 13], ['mallard', 13], ['common-swift', 9], ['snowy-owl', 8], ['great-tit', 14]].map(([id, m], i) => ['observe', id, { instance: `4_${i}:5`, biome: 'park' }, WORLD, { tier: i > 3 ? 'perfect' : 'clear', bonuses: [] }, T0 + m * MINUTE]),
      ['finestFinds', 99], ['totals'],
    ],
  },
  {
    title: 'A jay, its oak, and the pairs that are left',
    of: 'Pairs',
    steps: [
      ['stateOf', OAK], ['stateOf', OAK, 'english-oak'], ['stateOf', OAK, 'eurasian-jay', 'english-oak'], ['make', OAK, T0], ['make', OAK, T0, 'eurasian-jay'],
      ...Object.keys(IN).map((realm) => ['list', realm]),
      ['list', 'palearctic', 'eurasian-jay', 'english-oak', 'bohemian-waxwing', 'king-protea', 'great-hornbill', 'silver-birch', 'red-fox'],
      ['ready'], ['ready', 'eurasian-jay', 'english-oak', 'bohemian-waxwing', 'rowan'],
      ['make', OAK, T0, 'eurasian-jay', 'english-oak'], ['make', OAK, T0 + 1, 'eurasian-jay', 'english-oak'], ['ready', 'eurasian-jay', 'english-oak', 'bohemian-waxwing', 'rowan'], ['stateOf', OAK, 'eurasian-jay', 'english-oak'],
      ['make', ROWAN, T0 + 2, 'bohemian-waxwing', 'rowan'],
      ['list', 'palearctic', 'eurasian-jay', 'english-oak', 'bohemian-waxwing', 'rowan'], ['list', 'neotropic', 'eurasian-jay', 'english-oak', 'bohemian-waxwing', 'rowan'],
      ['reset'], ['stateOf', OAK, 'eurasian-jay', 'english-oak'],
    ],
  },
  { title: 'A pair you put together before', of: 'Pairs', save: { made: { [OAK]: T0 } }, steps: [['stateOf', OAK], ['make', OAK, T0 + 1, 'eurasian-jay', 'english-oak']] },
  {
    title: 'Three to look out for, a fourth, and one that is found',
    of: 'Lookout',
    steps: [
      ['ids'], ['has', 'red-fox'], ['toggle', 'red-fox'], ['has', 'red-fox'], ['toggle', 'mallard'], ['tried', { 'red-fox': false, tui: false }], ['tried', { 'red-fox': false, mallard: false }],
      ['tries', 'red-fox'], ['tries', 'mallard'], ['tries', 'tui'], ['toggle', 'tui'], ['toggle', 'barn-owl'], ['ids'], ['found', 'red-fox'], ['found', 'tui'], ['ids'],
      ['tried', { mallard: true, 'barn-owl': false }], ['tries', 'mallard'], ['tries', 'barn-owl'], ['toggle', 'mallard'], ['ids'], ['reset'], ['ids'],
    ],
  },
  { title: 'A look out from before', of: 'Lookout', save: { list: [{ id: 'mallard', tries: 2 }] }, steps: [['tries', 'mallard'], ['toggle', 'tui'], ['ids']] },
  {
    title: 'Fifteen rolls from one small place', // something new on each, as long as there is
    of: 'Collection',
    steps: [
      ['observe', 'sulphur-crested-cockatoo', { instance: '1_1:5', biome: 'park', skin: 'classic' }, WORLD, { tier: 'perfect', bonuses: [] }, T0],
      { do: ['openRoll', 'australasian', 'palearctic', 3141592653, T0 + MINUTE], times: 14, every: MINUTE }, ['openRoll', 'australasian', 'palearctic', 3141592653, T0 + 15 * MINUTE], ['totals'],
    ],
  },
];

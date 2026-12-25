// The half of tools/check.py that runs the game's own modules, in JavaScriptCore (every Mac has it). Prints one JSON:
// the golden outputs as they'd be saved, the page docs/CONTENT.md, and what's wrong with the data.

import { CONFIG } from '../js/config.js';
import { CATALOG, CATALOG_VERSION } from '../js/data/catalog.js';
import { CREDITS } from '../js/data/credits.js';
import { DARK, DARKER, DAY, POSES, TEXTURE_OF } from '../js/data/film.js';
import { svgIcon } from '../js/data/icons.js';
import { CREATURES, PAINT, PLACES } from '../js/data/models.js';
import { clueOf } from '../js/core/rolls.js';
import { SEASONS } from '../js/core/world.js';
import { MEASURES, SPECIES_INFO, STATUS } from '../js/data/species-info.js';
import { APPROACHES, ROLES } from '../js/data/types.js';
import * as LABELS from '../js/data/world-labels.js';
import { BUILD } from '../js/version.js';
import { contentPage } from './content.js';
import { printed } from './golden-kit.js';
import { runGolden } from './golden.js';

const { REALM_NAMES } = LABELS;
const wrong = [];
const expect = (fine, what) => fine || wrong.push(what);
/** Every value of a list is one of these. */
const allOf = (list, values, what) => (list || []).forEach((v) => expect(values.includes(v), `${what}: ${v}`));
/** A closed table has all of its keys (the rules have no fallbacks). */
const full = (table, keys, what) => expect(keys.every((k) => k in table), `${what}: ${Object.keys(table)} instead of ${keys}`);

function species() {
  const seen = new Set();
  const lists = { realms: ['*', ...Object.keys(REALM_NAMES)], biomes: Object.keys(CONFIG.BIOMES), seasons: ['spring', 'summer', 'autumn', 'winter'], time: ['day', 'twilight', 'night'], weather: ['rain', 'snow', 'clear'] };
  for (const e of CATALOG) {
    expect(!seen.has(e.id), `two species with the id ${e.id}`);
    seen.add(e.id);
    expect(CONFIG.GROUPS[e.group], `${e.id}: no group ${e.group}`);
    expect(CONFIG.RARITY[e.rarity], `${e.id}: no rarity ${e.rarity}`);
    expect(CREATURES[e.art], `${e.id}: no model ${e.art}`);
    expect(ROLES[e.role] && APPROACHES[e.approach], `${e.id}: its types are ${e.role} and ${e.approach}`);
    expect((e.role === 'free') === !!CONFIG.GROUPS[e.group]?.farmed, `${e.id}: only farm animals are just free`);
    expect(!!e.realms.length !== !!CONFIG.GROUPS[e.group]?.farmed, `${e.id}: only farm animals live nowhere`);
    for (const [field, values] of Object.entries(lists)) allOf(e[field], values, `${e.id}: ${field}`);
    allOf(Object.keys(e.coat || {}), Object.keys(PAINT), `${e.id}: coat`);
    const info = SPECIES_INFO[e.id];
    expect(info, `${e.id}: nothing in species-info.js`);
    expect(!info || !e.realms.length || clueOf(e, info), `${e.id}: every fact gives its name away, so there's nothing to guess by on a lost roll`);
  }
  for (const [id, info] of Object.entries(SPECIES_INFO)) {
    expect(seen.has(id), `species-info.js: ${id} isn't in the catalogue`);
    expect(MEASURES[info.size[0]] && info.size[1] < info.size[2], `${id}: size ${info.size}`);
    expect(!info.weight || info.weight[0] < info.weight[1], `${id}: weight ${info.weight}`);
    expect(!info.status || STATUS[info.status], `${id}: status ${info.status}`);
    expect(info.family && info.spot && info.facts.length === 2, `${id}: a family, a tip and two facts`);
  }
}

/** The two types: everybody helps somebody, and each has its icon. */
function types() {
  for (const [id, { helps, icon }] of Object.entries(ROLES)) {
    allOf(helps, Object.keys(ROLES).filter((r) => r !== 'free'), `role ${id}: helps`);
    expect(helps.length || id === 'free', `role ${id} helps nobody`);
    expect(svgIcon(icon).includes('<path'), `role ${id}: no icon ${icon}`);
    expect(CATALOG.some((e) => e.role === id), `role ${id}: no species has it`);
  }
  for (const [id, { icon }] of Object.entries(APPROACHES)) {
    expect(svgIcon(icon).includes('<path'), `approach ${id}: no icon ${icon}`);
    expect(CATALOG.some((e) => e.approach === id), `approach ${id}: no species has it`);
  }
  full(CONFIG.SNAP.APPROACH, Object.keys(APPROACHES), 'SNAP.APPROACH');
  allOf(Object.keys(CONFIG.SNAP.APPROACH), Object.keys(APPROACHES), 'SNAP.APPROACH');
  allOf(Object.keys(CONFIG.BLOOM.LIKED_BY), Object.keys(ROLES), 'BLOOM.LIKED_BY');
}

/** What a part of a model may say (data/models.js): its shape, with how many sizes each takes, and what else. */
const FORMS = { sphere: [1, 3], dome: [1, 3], cylinder: [3, 4], cone: [2, 3], box: [3, 3], ico: [1, 1], circle: [1, 4], ring: [3, 3], torus: [4, 4], shape: [1, 1], prism: [2, 2], heart: [1, 1] };
const PART = ['g', 'm', 's', 'r', 'p', 'pair', 'around', 'two', 'o', 'ground', 'a', 'at', 'float', 'spin', 'when'];

function models() {
  for (const [name, model] of [...Object.entries(CREATURES), ...Object.entries(PLACES)]) {
    for (const part of model.parts) {
      const [form, ...sizes] = part.g;
      const [least, most] = FORMS[form] || [];
      expect(sizes.length >= least && sizes.length <= most, `model ${name}: ${JSON.stringify(part.g)}`);
      expect(PAINT[part.m], `model ${name}: no paint ${part.m}`);
      expect(!part.a || part.at, `model ${name}: a moving part without a pivot`);
      allOf(Object.keys(part), PART, `model ${name}`);
    }
  }
  for (const art of Object.keys(CREATURES)) expect(svgIcon(`art:${art}`).includes('<path'), `no icon art:${art}`);
}

function places() {
  const ids = CATALOG.map((e) => e.id);
  const kinds = Object.keys(CONFIG.POI_KINDS);
  for (const [id, k] of Object.entries(CONFIG.POI_KINDS)) {
    expect(PLACES[k.asset], `place ${id}: no model ${k.asset}`);
    expect(k.stop || k.act, `place ${id}: neither a stop nor something to do`);
    allOf(Object.keys({ ...k.drops, ...k.daily }), Object.keys(CONFIG.ITEMS), `place ${id}: drops`);
    allOf(k.animals, ids, `place ${id}: animals`);
    allOf(k.wildlife?.art, Object.keys(CREATURES), `place ${id}: wildlife`);
  }
  const { TAGS, TILE_VALUES, NEED_A_NAME, NAMES, COVER, PARK_GRASS, USE } = CONFIG.MAP_CLASSES;
  const values = TAGS.flatMap(([, list]) => list);
  allOf(TAGS.map(([, , kind]) => kind), kinds, 'MAP_CLASSES.TAGS: kind');
  for (const v of new Set(values)) expect(new Set(TAGS.filter(([, list]) => list.includes(v)).map(([, , kind]) => kind)).size === 1, `MAP_CLASSES.TAGS: ${v} is in two kinds`);
  allOf(TILE_VALUES, values, 'MAP_CLASSES.TILE_VALUES');
  allOf(NEED_A_NAME, TILE_VALUES, 'MAP_CLASSES.NEED_A_NAME');
  allOf(Object.keys(NAMES), values, 'MAP_CLASSES.NAMES');
  allOf([...Object.values(COVER), ...Object.values(USE)], Object.keys(CONFIG.BIOMES), 'MAP_CLASSES: biome');
  expect(COVER.grass && PARK_GRASS.length, 'MAP_CLASSES: grass');
  for (const [land, scenes] of Object.entries(CONFIG.SCENES.KINDS)) allOf(Object.keys(scenes), kinds, `scenes on ${land}`);
  for (const type of Object.values(CONFIG.FARMS.TYPES)) allOf(type.animals, ids, `farm type ${type.name}`);
  allOf(CONFIG.ROLLS.PLACES.map((p) => p.cover), ids, 'the pouch of a lost roll');
  allOf(CONFIG.ROLLS.PLACES.map((p) => p.id), ['night', ...Object.keys(REALM_NAMES)], 'where a lost roll was lost');
}

/** What the world is like has words for everything it can be, and the credits are text and links (both apps read them). */
function words() {
  const seasons = SEASONS, daylight = ['day', 'twilight', 'night'];
  const keys = { SEASON_ICON: seasons, SEASON_NOTE: seasons, DAYLIGHT_ICON: daylight, DAYLIGHT_NAMES: daylight, DAYLIGHT_NOTE: ['twilight', 'night'], WHEN_ABOUT: daylight, WHEN_TAKEN: daylight,
    WEATHER_ICON: ['clear', 'cloudy', 'fog', 'rain', 'snow', 'storm'], WEATHER_NOTE: ['clear', 'rain', 'snow', 'storm'], MORE_IN: ['rain', 'snow', 'clear'], AREA_NAMES: CONFIG.AREAS.KINDS };
  for (const [name, all] of Object.entries(keys)) full(LABELS[name], all, `world-labels.js ${name}`);
  for (const [source, parts] of Object.entries(CREDITS))
    for (const part of parts) expect(typeof part === 'string' || (part.length === 2 && part[1].startsWith('https://')), `credits.js ${source}: ${JSON.stringify(part)}`);
}

/** Rarity, films, tiers… index closed tables: whoever adds one fills in every table. */
function tables() {
  const { SPAWNS, SNAP, CLEAR, MOVEMENT, ROLLS, RARITY } = CONFIG;
  const byRarity = { 'SPAWNS.RARITY_WEIGHT': SPAWNS.RARITY_WEIGHT, 'SPAWNS.POINTS': SPAWNS.POINTS, 'SNAP.ESCAPE_BASE': SNAP.ESCAPE_BASE, 'SNAP.POLLEN': SNAP.POLLEN, 'SNAP.RING.SPEED': SNAP.RING.SPEED, 'SNAP.RING.WINDOW': SNAP.RING.WINDOW, 'CLEAR.RARITY_BOOST': CLEAR.RARITY_BOOST, 'BUDDY.M_PER_HEART': MOVEMENT.BUDDY.M_PER_HEART, 'CARE.NEED_M': MOVEMENT.CARE.NEED_M, 'CARE.RELEASE_XP': MOVEMENT.CARE.RELEASE_XP, 'CARE.RELEASE_POLLEN': MOVEMENT.CARE.RELEASE_POLLEN, 'ROLLS.WEIGHT': ROLLS.WEIGHT, 'ROLLS.FINISH_OF': ROLLS.FINISH_OF };
  for (const [name, table] of Object.entries(byRarity)) full(table, Object.keys(RARITY), name);
  full(SPAWNS.DENSITY, Object.keys(CONFIG.BIOMES), 'SPAWNS.DENSITY');
  full(MOVEMENT.BAND_CREDIT, ['walk', 'run', 'bike', 'vehicle'], 'MOVEMENT.BAND_CREDIT');
  full(DAY, Object.keys(CONFIG.BIOMES), 'film.js DAY');
  for (const colours of [...Object.values(DAY), ...Object.values(DARK)]) full(colours, Object.keys(DARKER), 'film.js: the colours of a backdrop');
  allOf(Object.keys(POSES), ['standing', ...Object.keys(CREATURES)], 'film.js: a pose');
  full(TEXTURE_OF, Object.keys(CONFIG.GROUPS), 'film.js TEXTURE_OF');
  full(SNAP.EXPOSURE.EV, ['day', 'twilight', 'night'], 'SNAP.EXPOSURE.EV');
  allOf(Object.keys(SNAP.EXPOSURE.LESS_IN), Object.keys(LABELS.WEATHER_ICON), 'SNAP.EXPOSURE.LESS_IN');
  for (const { film } of Object.values(CONFIG.ITEMS).filter((i) => i.film)) expect(film.iso && film.window && film.escape, 'a film without its speed');
}

species();
types();
models();
places();
words();
tables();
const golden = Object.fromEntries(Object.entries(runGolden()).map(([name, result]) => [name, `${printed(result)}\n`]));
print(JSON.stringify({ build: BUILD.number, catalogVersion: CATALOG_VERSION, wrong, golden, content: contentPage() }));

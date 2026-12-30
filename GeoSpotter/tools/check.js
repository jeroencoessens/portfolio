// The half of tools/check.py that runs the game's own modules, in JavaScriptCore. Prints one JSON: what's wrong with the data and the style,
// and the golden outputs, docs/CONTENT.md and css/theme.css as they'd be saved.

import { CONFIG } from '../js/config.js';
import { CATALOG } from '../js/data/wildlife/catalog.js';
import { CREDITS } from '../js/data/screens/credits.js';
import { DARK, DARKER, DAY, INKS, POSES, TEXTURE_OF } from '../js/data/film/film.js';
import { ICONS } from '../js/data/screens/icons.js';
import { CREATURES, MARKS, PAINT, PAINT_LIKE, PLACES } from '../js/data/models/models.js';
import { QUIRKS } from '../js/data/models/quirks.js';
import { isStill } from '../js/core/wildlife/groups.js';
import { ATMOSPHERE } from '../js/data/world/atmosphere.js';
import { paletteFor } from '../js/core/world/atmosphere.js';
import { REGIONS } from '../js/data/world/regions.js';
import { homeHere, inside, realmAt, regionsAt } from '../js/core/world/regions.js';
import { clueOf } from '../js/core/film/rolls.js';
import { DAYLIGHTS, SEASONS } from '../js/core/world/world.js';
import { HAS, SearchWords } from '../js/core/collection/search.js';
import { FILTERS, LETTERS, THREATENED } from '../js/data/collection/search.js';
import { BONDS, PAIRS } from '../js/data/wildlife/pairs.js';
import { MEASURES, SPECIES_INFO, STATUS, THREATS } from '../js/data/wildlife/species-info.js';
import { contrast } from '../js/data/screens/crayons.js';
import { COLORS, CRAYONS, HUE_OF } from '../js/data/screens/theme.js';
import { APPROACHES, ROLES } from '../js/data/wildlife/types.js';
import { WORDS } from '../js/data/screens/words.js';
import * as LABELS from '../js/data/world/world-labels.js';
import { BUILD } from '../js/version.js';
import { contentPage, REALMS } from './content.js';
import { ENTRY, printed } from './golden/kit.js';
import { fontFiles, themeCss } from './theme.js';
import { runGolden } from './golden.js';
import { piecesUss } from './uss.js';

const { print, read } = globalThis; // JavaScriptCore's own

const wrong = [];
const expect = (fine, what) => fine || wrong.push(what);
/** Every value of a list is one of these. */
const allOf = (list, values, what) => (list || []).forEach((v) => expect(values.includes(v), `${what}: there is no ${v}`));
/** A closed table has all of its keys (the rules have no fallbacks). */
const full = (table, keys, what) => keys.forEach((k) => expect(k in table, `${what}: nothing for ${k}`));

const SENTENCE = /[.!?]'?$/;
const HEX = /^#[0-9a-f]{6}$/;

/** The paints a coat may name for a shape: those of its parts, and those they follow. */
function paintsOf(art) {
  const paints = ['main', ...(CREATURES[art]?.parts ?? []).map((p) => p.m)];
  return [...paints, ...Object.entries(PAINT_LIKE).filter(([like]) => paints.includes(like)).map(([, other]) => other)];
}

function species() {
  const seen = new Set();
  const regions = Object.keys(REGIONS);
  const lists = { lives: regions, winters: regions, brought: regions, away: regions, biomes: Object.keys(CONFIG.BIOMES), seasons: SEASONS, time: DAYLIGHTS, weather: ['rain', 'snow', 'clear'] };
  for (const e of CATALOG) {
    expect(!seen.has(e.id), `two species with the id ${e.id}`);
    seen.add(e.id);
    expect(CONFIG.GROUPS[e.group], `${e.id}: no group ${e.group}`);
    expect(CONFIG.RARITY[e.rarity], `${e.id}: no rarity ${e.rarity}`);
    expect(CREATURES[e.art], `${e.id}: no model ${e.art}`);
    expect(ROLES[e.role] && APPROACHES[e.approach], `${e.id}: its types are ${e.role} and ${e.approach}`);
    expect((e.role === 'free') === !!CONFIG.GROUPS[e.group]?.farmed, `${e.id}: only farm animals are just free`);
    for (const [field, values] of Object.entries(lists)) allOf(e[field], values, `${e.id}: ${field}`);
    if (e.visits) allOf(e.visits.regions, regions, `${e.id}: visits`), allOf(e.visits.seasons, SEASONS, `${e.id}: visits`);
    const homes = [...e.lives, ...e.winters, ...e.brought, ...(e.visits?.regions ?? [])];
    expect(!!homes.length !== !!CONFIG.GROUPS[e.group]?.farmed, `${e.id}: only farm animals are at home nowhere`);
    expect(new Set(homes).size === homes.length, `${e.id}: a region twice, in ${homes.join(' ')}`);
    for (const id of e.away) expect(e.seasons.includes('winter') && ['lives', 'brought'].includes(homeHere(e, regionsAt(...REGIONS[id].at, REGIONS))?.how), `${e.id}: it can't be away from ${id} in winter if it's never there then`);
    expect(e.biomes.length, `${e.id}: no biome`);
    expect(e.fact.length <= 150 && SENTENCE.test(e.fact), `${e.id}: too long, or no full stop: ${e.fact}`);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(e.tint.slice(i, i + 2), 16));
    const light = 0.299 * r + 0.587 * g + 0.114 * b;
    expect(light > 45 && light < 175, `${e.id}: a white icon doesn't stand out on ${e.tint}`);
    allOf(Object.keys(e.coat || {}), paintsOf(e.art), `${e.id}: the coat of a ${e.art}`);
    for (const colour of [e.tint, ...Object.values(e.coat || {})]) expect(HEX.test(colour), `${e.id}: ${colour} is no colour`);
    const info = SPECIES_INFO[e.id];
    expect(info, `${e.id}: nothing in species-info.js`);
    expect(!info || !homes.length || clueOf(e, info), `${e.id}: every fact gives its name away, so there's nothing to guess by on a lost roll`);
  }
  for (const [id, info] of Object.entries(SPECIES_INFO)) {
    expect(seen.has(id), `species-info.js: ${id} isn't in the catalogue`);
    expect(MEASURES[info.size[0]] && info.size[1] > 0 && info.size[1] < info.size[2], `${id}: size ${info.size}`);
    expect(!info.weight || (info.weight[0] > 0 && info.weight[0] < info.weight[1]), `${id}: weight ${info.weight}`);
    expect(ENTRY(id)?.group !== 'tree' || info.size[2] > 200, `${id}: a tree of ${info.size[2]} cm (sizes are in centimetres)`);
    expect(!info.status || STATUS[info.status], `${id}: status ${info.status}`);
    const [why, unwell] = [info.threats?.length || 0, info.status === 'NT' || THREATENED.includes(info.status)];
    expect(unwell ? why === 1 || why === 2 : !why, `threats.js: ${id} (${info.status}) is in ${why} of them`);
    expect(!info.family.startsWith('undefined') && info.food && info.spot && [1, 2].includes(info.facts.length), `${id}: a family, what it eats, a tip and one or two facts`);
    for (const text of [info.spot, ...info.facts]) expect(text.length <= 170 && SENTENCE.test(text), `${id}: too long, or no full stop: ${text}`);
  }
}

/** Ids that exist, a pictogram, and what helps in the same line. */
function threats() {
  for (const [id, { icon, text, of }] of Object.entries(THREATS)) {
    expect(ICONS[icon] && /\bhelps?\b/.test(text) && text.length <= 100, `threats.js ${id}: ${text}`);
    allOf(of, Object.keys(SPECIES_INFO), `threats.js ${id}`);
  }
}

function pairs() {
  for (const [id, { icon, hue, text }] of Object.entries(BONDS)) expect(ICONS[icon] && CRAYONS[hue] && SENTENCE.test(text), `pairs.js ${id}: an icon, a crayon and a sentence`);
  expect(new Set(PAIRS.flatMap(({ a, b }) => [`${a}+${b}`, `${b}+${a}`])).size === 2 * PAIRS.length, 'pairs.js: two species are a pair twice');
  const towns = Object.values(REGIONS).filter((r) => r.at).map((r) => regionsAt(...r.at, REGIONS));
  for (const { id, a, b, bond, title, why } of PAIRS) {
    const [one, other] = [a, b].map((half) => CATALOG.find((e) => e.id === half));
    expect(one && other && a !== b && BONDS[bond], `pairs.js ${id}: two species and a bond`);
    if (one && other) expect(towns.some((here) => homeHere(one, here) && homeHere(other, here)), `pairs.js ${id}: nowhere can you meet both`);
    expect(title.length <= 26 && why.length <= 170 && SENTENCE.test(why), `pairs.js ${id}: too long, or no full stop`);
  }
}

/** In order of ring, each around its own place (at), in the parts of the world it says, and no two with the same species. */
function regions() {
  const all = Object.entries(REGIONS);
  all.forEach(([id, { name, ring, parts, at, shapes }], i) => {
    expect(name && ring >= (all[i - 1]?.[1].ring ?? 1), `region ${id}: out of order`);
    if (!shapes) return;
    expect(shapes.some((corners) => inside(...at, corners)), `region ${id}: ${at} isn't in it`);
    expect(parts.includes(realmAt(...at)), `region ${id}: ${at} is ${realmAt(...at)}`);
    allOf(parts, REALMS, `region ${id}: part`);
    expect(CATALOG.some((e) => e.lives.includes(id)), `region ${id}: nothing lives there`);
  });
  const shown = all.filter(([, { ring }]) => ring < 3).map(([id, { ring, at }]) => {
    const here = regionsAt(...at, REGIONS);
    expect(here[0].ring === ring, `region ${id}: at ${at} you'd see ${here[0].id} first`);
    return here.map((r) => r.id).join(' ');
  });
  expect(new Set(shown).size === shown.length, `two regions show the same species: ${shown.filter((x, i) => shown.indexOf(x) !== i)}`);
}

function types() {
  for (const [id, { helps }] of Object.entries(ROLES)) {
    allOf(helps, Object.keys(ROLES).filter((r) => r !== 'free'), `role ${id}: helps`);
    expect(helps.length || id === 'free', `role ${id} helps nobody`);
    expect(CATALOG.some((e) => e.role === id), `role ${id}: no species has it`);
  }
  for (const id of Object.keys(APPROACHES)) expect(CATALOG.some((e) => e.approach === id), `approach ${id}: no species has it`);
  full(CONFIG.SNAP.APPROACH, Object.keys(APPROACHES), 'SNAP.APPROACH');
  allOf(Object.keys(CONFIG.SNAP.APPROACH), Object.keys(APPROACHES), 'SNAP.APPROACH');
  allOf(Object.keys(CONFIG.CORNER.GUESTS.LIKED_BY), Object.keys(ROLES), 'CORNER.GUESTS.LIKED_BY');
  full(CONFIG.CORNER.CHANCE, Object.keys(CONFIG.RARITY), 'CORNER.CHANCE');
}

/** What a part of a model may say: its form (g), with the least and the most sizes that takes, and all of its fields. */
const FORMS = { sphere: [1, 3], dome: [1, 3], cylinder: [3, 4], cone: [2, 3], box: [3, 3], ico: [1, 1], octa: [1, 1], circle: [1, 4], ring: [3, 3], torus: [4, 4], shape: [1, 1], prism: [2, 2], heart: [1, 1] };
const PART = ['g', 'm', 's', 'r', 'p', 'pair', 'around', 'two', 'o', 'ground', 'a', 'at', 'float', 'spin', 'when', 'only'];

function models() {
  full(MARKS, ['gem', 'chevron', 'spark'], 'models.js MARKS');
  for (const [name, model] of [CREATURES, PLACES, MARKS].flatMap(Object.entries)) {
    for (const part of model.parts) {
      const [form, ...sizes] = part.g;
      const [least, most] = FORMS[form] || [];
      expect(sizes.length >= least && sizes.length <= most, `model ${name}: ${JSON.stringify(part.g)}`);
      expect(PAINT[part.m], `model ${name}: no paint ${part.m}`);
      expect(!part.a || part.at, `model ${name}: a moving part without a pivot`);
      allOf(Object.keys(part), PART, `model ${name}`);
    }
  }
  for (const art of new Set(CATALOG.filter((e) => !isStill(CONFIG.GROUPS, e)).map((e) => e.art))) {
    expect(Object.values(QUIRKS).filter(({ of }) => of.includes(art)).length === 1, `quirks.js: ${art} needs one quirk`);
  }
  for (const [name, { of, keys }] of Object.entries(QUIRKS)) {
    const [times, poses] = [0, 1].map((i) => keys.map((key) => key[i]));
    allOf(of, Object.keys(CREATURES), `quirk ${name}`);
    expect(times[0] === 0 && times.at(-1) === 1 && times.every((t, i) => !i || t > times[i - 1]), `quirk ${name}: from 0 to 1, in order`);
    for (const pose of [poses[0], poses.at(-1)]) expect(!Object.keys(pose).length, `quirk ${name}: begins and ends as always`);
    allOf(poses.flatMap(Object.keys), ['up', 'nod', 'tilt', 'turn', 'wide', 'tall'], `quirk ${name}`);
  }
  const drawn = Object.keys(ICONS).filter((key) => key.startsWith('art:')).map((key) => key.slice(4));
  for (const art of Object.keys(CREATURES)) expect(drawn.includes(art), `no icon art:${art}`);
  for (const art of drawn) expect(CREATURES[art], `art:${art} is the icon of no model`);
  for (const [key, path] of Object.entries(ICONS)) expect(/^M[MLHVCQZ\d. -]+$/.test(path), `${key}: the app only draws absolute M L H V C Q Z`);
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
  const { TAGS, SHEDS, NAMELESS, TILE_VALUES, NEED_A_NAME, NAMES, COVER, PARK_GRASS, USE } = CONFIG.MAP_CLASSES;
  const values = TAGS.flatMap(([, list]) => list);
  allOf(TAGS.map(([, , kind]) => kind), kinds, 'MAP_CLASSES.TAGS: kind');
  for (const v of new Set(values)) expect(new Set(TAGS.filter(([, list]) => list.includes(v)).map(([, , kind]) => kind)).size === 1, `MAP_CLASSES.TAGS: ${v} is in two kinds`);
  allOf(TILE_VALUES, values, 'MAP_CLASSES.TILE_VALUES');
  allOf(NEED_A_NAME, TILE_VALUES, 'MAP_CLASSES.NEED_A_NAME');
  allOf([...Object.keys(NAMES), ...SHEDS], values, 'MAP_CLASSES: value');
  allOf(NAMELESS, kinds, 'MAP_CLASSES.NAMELESS');
  allOf([...Object.values(COVER), ...Object.values(USE).filter((biome) => biome !== null)], Object.keys(CONFIG.BIOMES), 'MAP_CLASSES: biome');
  expect(COVER.grass && PARK_GRASS.length, 'MAP_CLASSES: grass');
  for (const [land, scenes] of Object.entries(CONFIG.SCENES.KINDS)) allOf(Object.keys(scenes), kinds, `scenes on ${land}`);
  for (const type of Object.values(CONFIG.FARMS.TYPES)) allOf(type.animals, ids, `farm type ${type.name}`);
  allOf(CONFIG.ROLLS.PLACES.map((p) => p.cover), ids, 'the pouch of a lost roll');
  allOf(CONFIG.ROLLS.PLACES.map((p) => p.id), ['night', ...REALMS], 'where a lost roll was lost');
}

/** There are words for everything the world can be like, and the credits are text and links. */
function words() {
  const seasons = SEASONS, daylight = DAYLIGHTS;
  const keys = { SEASON_ICON: seasons, SEASON_NOTE: seasons, DAYLIGHT_ICON: daylight, DAYLIGHT_NAMES: daylight, DAYLIGHT_NOTE: ['twilight', 'night'], WHEN_ABOUT: daylight, WHEN_TAKEN: daylight,
    WEATHER_ICON: ['clear', 'cloudy', 'fog', 'rain', 'snow', 'storm'], WEATHER_NOTE: ['clear', 'rain', 'snow', 'storm'], MORE_IN: ['rain', 'snow', 'clear'], AREA_NAMES: CONFIG.AREAS.KINDS, NOT_AT_HOME: ['brought', 'visits', 'farm'] };
  for (const [name, all] of Object.entries(keys)) full(LABELS[name], all, `world-labels.js ${name}`);
  for (const [source, parts] of Object.entries(CREDITS))
    for (const part of parts) expect(typeof part === 'string' || (part.length === 2 && part[1].startsWith('https://')), `credits.js ${source}: ${JSON.stringify(part)}`);
}

/** Every group, rarity, look… has its words to search for; none is there twice, or holds a sign that means something. */
function search() {
  const { GROUPS, RARITY, BIOMES, SKINS } = CONFIG;
  const looks = ['shiny', ...SKINS.LIST.slice(1).map((s) => s.id)];
  const ids = { group: Object.keys(GROUPS), rarity: Object.keys(RARITY), look: looks, time: DAYLIGHTS, season: SEASONS, biome: Object.keys(BIOMES), role: Object.keys(ROLES), approach: Object.keys(APPROACHES) };
  for (const [filter, all] of Object.entries(ids)) {
    const { words } = FILTERS.find((f) => f.id === filter);
    full(words, all, `search.js ${filter}`);
    allOf(Object.keys(words), all, `search.js ${filter}`);
  }
  const all = FILTERS.flatMap((f) => Object.values(f.words).flat());
  const words = new SearchWords(FILTERS, LETTERS);
  const plain = all.map((word) => words.plain(word));
  for (const [i, word] of all.entries()) expect(!/[&|,:;!]/.test(word) && word === word.toLowerCase() && plain.indexOf(plain[i]) === i, `search.js: ${word} has a sign or a capital, or is there twice`);
  for (const { id } of FILTERS) expect(HAS[id], `search.js: core/collection/search.js can't answer ${id}`);
  for (const e of CATALOG) expect(!/[^a-z0-9 \-/()]/.test([...`${e.name} ${e.sci}`.toLowerCase()].map((c) => LETTERS[c] ?? c).join('')), `search.js: a letter of ${e.name} (${e.sci}) isn't in LETTERS`);
  allOf(THREATENED, Object.keys(STATUS), 'search.js THREATENED');
}

/** Every layer of the map has colours of the palette, and every table of the atmosphere something for each season. */
function looks() {
  const palette = Object.keys(paletteFor({ season: 'summer', daylight: 'day' }, ATMOSPHERE));
  for (const { id, colours, grass, colour, outline } of CONFIG.MAP_LAYERS) allOf([...Object.keys({ ...colours, ...grass }), colour, outline].filter(Boolean), palette, `MAP_LAYERS ${id}`);
  const { COLORS: colours, MIXED, SCENERY, CROWNS, BLOSSOM, FLOWERS, BLOOM } = ATMOSPHERE.PHOTO;
  full(SCENERY, Object.keys(CONFIG.BIOMES), 'surroundings.js SCENERY');
  for (const [name, table] of Object.entries({ NATURE: ATMOSPHERE.NATURE, CROWNS, BLOSSOM, FLOWERS, BLOOM, ...MIXED, ...colours })) expect(table.any || SEASONS.every((s) => table[s]), `atmosphere: ${name} has nothing for some season`);

  // What you look for and what you find your way by differ from the ground in how light they are, in every season and light. A street may also do so by its casing.
  const LEAST = { day: { hidden: 2.8, path: 1.15, roadMinor: 1.3, roadMajor: 1.3 }, night: { hidden: 1.9, path: 1.8, roadMinor: 1.8, roadMajor: 1.8 } };
  for (const season of SEASONS)
    for (const daylight of DAYLIGHTS)
      for (const [ground, weather] of [[null, null], [null, 'rain'], ['frost', null], ['snow', 'snow']]) {
        const seen = paletteFor({ season, daylight, ground, weather }, ATMOSPHERE);
        for (const [what, least] of Object.entries(LEAST[daylight] || LEAST.day))
          for (const on of ['urban', 'land', 'park', 'meadow']) {
            const is = Math.max(...[what, what.startsWith('road') && 'roadCasing'].filter(Boolean).map((colour) => contrast(seen[colour], seen[on])));
            expect(is >= least, `atmosphere: ${what} on ${on} is hard to see (${is.toFixed(2)}, it takes ${least}): ${[season, daylight, ground, weather].filter(Boolean).join(', ')}`);
          }
      }
}

/** Every table that goes by rarity, biome, group… has something for each of them. */
function tables() {
  const { SPAWNS, SNAP, SHYNESS, CLEAR, MOVEMENT, ROLLS, RARITY } = CONFIG;
  const byRarity = { 'SPAWNS.RARITY_WEIGHT': SPAWNS.RARITY_WEIGHT, 'SPAWNS.XP': SPAWNS.XP, 'SNAP.CHANCE.START': SNAP.CHANCE.START, 'SNAP.POLLEN': SNAP.POLLEN, 'SNAP.RING.BEAT_S': SNAP.RING.BEAT_S, 'SNAP.RING.WINDOW': SNAP.RING.WINDOW, 'CLEAR.RARITY_BOOST': CLEAR.RARITY_BOOST, 'BUDDY.M_PER_HEART': MOVEMENT.BUDDY.M_PER_HEART, 'CARE.NEED_M': MOVEMENT.CARE.NEED_M, 'CARE.RELEASE_XP': MOVEMENT.CARE.RELEASE_XP, 'CARE.RELEASE_POLLEN': MOVEMENT.CARE.RELEASE_POLLEN, 'ROLLS.WEIGHT': ROLLS.WEIGHT, 'ROLLS.FINISH_OF': ROLLS.FINISH_OF };
  for (const [name, table] of Object.entries(byRarity)) full(table, Object.keys(RARITY), name);
  full(SPAWNS.DENSITY, Object.keys(CONFIG.BIOMES), 'SPAWNS.DENSITY');
  full(SHYNESS.ODDS, Object.keys(CONFIG.BIOMES), 'SHYNESS.ODDS');
  for (const five of [...Object.values(SHYNESS.ODDS), SHYNESS.FROM_LEVEL, SHYNESS.PAY, WORDS.photo.shy]) expect(five.length === 5, 'SHYNESS: five steps from bold to very shy, also in WORDS.photo.shy');
  full(WORDS.photo.smells, Object.keys(CONFIG.BIOMES), 'WORDS.photo.smells');
  full(SNAP.CHANCE.DARK, DAYLIGHTS, 'SNAP.CHANCE.DARK');
  full(MOVEMENT.BAND_CREDIT, ['walk', 'run', 'bike', 'vehicle'], 'MOVEMENT.BAND_CREDIT');
  full(DAY, Object.keys(CONFIG.BIOMES), 'film.js DAY');
  for (const colours of [...Object.values(DAY), ...Object.values(DARK)]) full(colours, Object.keys(DARKER), 'film.js: the colours of a backdrop');
  allOf(Object.keys(POSES), ['standing', ...Object.keys(CREATURES)], 'film.js: a pose');
  full(TEXTURE_OF, Object.keys(CONFIG.GROUPS), 'film.js TEXTURE_OF');
  full(SNAP.EXPOSURE.EV, DAYLIGHTS, 'SNAP.EXPOSURE.EV');
  allOf(Object.keys(SNAP.EXPOSURE.LESS_IN), Object.keys(LABELS.WEATHER_ICON), 'SNAP.EXPOSURE.LESS_IN');
  for (const { film } of Object.values(CONFIG.ITEMS).filter((i) => i.film)) expect([film.iso, film.sure, film.dark, film.pay].every(Number.isFinite), 'a film without its speed');
}

/** Everything has its crayon, every word can be read on it, the app can make every piece, and index.html starts with its letters and colour. */
function style() {
  const { kind, biome, role, season, daylight, weather } = HUE_OF;
  const all = { kind: [kind, CONFIG.POI_KINDS], biome: [biome, CONFIG.BIOMES], role: [role, ROLES], weather: [weather, LABELS.WEATHER_ICON] };
  for (const [name, [hues, things]] of Object.entries(all)) full(hues, Object.keys(things), `theme.js HUE_OF.${name}`), allOf(Object.keys(hues), Object.keys(things), `theme.js HUE_OF.${name}`);
  full(season, SEASONS, 'theme.js HUE_OF.season');
  full(daylight, DAYLIGHTS, 'theme.js HUE_OF.daylight');
  const used = [...Object.values(HUE_OF).flatMap((hues) => (typeof hues === 'string' ? hues : Object.values(hues))), ...WORDS.intro.steps.map((s) => s.hue), ...Object.values(CONFIG.SNAP.TIERS).map((t) => t.hue), ...CONFIG.SNAP.CHANCE.HUES.map(([, hue]) => hue)];
  allOf(used.filter(Boolean), Object.keys(CRAYONS), 'theme.js');

  const { ink, paper, quiet, faint, go, help } = COLORS;
  const { POI_NEAR, POI_NEAR_EMISSIVE } = CONFIG.COLORS;
  expect([POI_NEAR, PAINT.gold.color].every((c) => c === go) && POI_NEAR_EMISSIVE === PAINT.gold.glow, `theme.js: what you can do now is ${go} everywhere, also in config/map.js and models.js`);
  const words = [...['TEXT', 'TITLE', 'QUIET'].map((name) => [`the ${name} on the back of a frame`, INKS[name], INKS.PAPER]), ['faint on ink', faint, ink], ['ink on go', ink, go], ['help on paper', help, paper], ['quiet on paper', quiet, paper]];
  for (const [name, { bright, deep, tint, wash, on }] of Object.entries(CRAYONS)) words.push([`the words on ${name}`, on, bright], [`ink on the tint of ${name}`, ink, tint], [`deep ${name} on paper`, deep, paper], [`quiet on a page of ${name}`, quiet, wash]);
  for (const [what, a, b] of words) expect(contrast(a, b) >= 4.5, `theme.js: you can't read ${what} (${contrast(a, b).toFixed(1)}, it takes 4.5)`);

  wrong.push(...piecesUss(read('css/pieces.css')).wrong.map((w) => `css/pieces.css: ${w}`));
  const start = read('index.html');
  for (const [url] of fontFiles()) expect(!url.includes('-latin-ext-') === start.includes(`href="${url}"`), `index.html: it should start with the letters of theme.js: ${url}`);
  for (const file of ['index.html', 'manifest.webmanifest']) expect(read(file).includes(`"${CRAYONS[HUE_OF.game].bright}"`), `${file}: it starts in the colour of the first screen, ${CRAYONS[HUE_OF.game].bright}`);
}

species();
regions();
types();
threats();
pairs();
models();
places();
words();
search();
looks();
tables();
style();

/** What the rules make of the data. They have no fallbacks, so they only get data that's complete. */
const made = () => ({
  golden: Object.fromEntries(Object.entries(runGolden()).map(([name, result]) => [name, `${printed(result)}\n`])),
  content: contentPage(),
  theme: themeCss(),
});
print(JSON.stringify({ build: BUILD.number, wrong, ...(!wrong.length && made()) }));

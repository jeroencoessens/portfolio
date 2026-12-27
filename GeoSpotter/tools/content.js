// docs/CONTENT.md, written from the game's own data. tools/check.py says when that page is out of date; with --save it writes it again.

import { CONFIG } from '../js/config.js';
import { CATALOG, CATALOG_VERSION } from '../js/data/wildlife/catalog.js';
import { CREATURES } from '../js/data/models/models.js';
import { BONDS, PAIRS } from '../js/data/wildlife/pairs.js';
import { SPECIES_INFO } from '../js/data/wildlife/species-info.js';
import { APPROACHES, ROLES } from '../js/data/wildlife/types.js';
import { REGIONS } from '../js/data/world/regions.js';
import { homeHere, isFrom, livesHere, regionsAt } from '../js/core/world/regions.js';
import { DAYLIGHTS } from '../js/core/world/world.js';
import { poolOf } from '../js/core/film/rolls.js';
import { allLooks, lookOdds } from '../js/core/wildlife/skins.js';

const { BIOMES, CORNER, GROUPS, ITEMS, MOVEMENT, POI_KINDS, RARITY, ROLLS, SCENES, SIZES, SKINS, SNAP } = CONFIG;

const table = (heads, rows) => [`| ${heads.join(' | ')} |`, `|${heads.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const count = (test) => CATALOG.filter(test).length;
/** The parts of the world: regions without an outline of their own (core/world/regions.js draws their borders). */
export const REALMS = Object.keys(REGIONS).filter((id) => !REGIONS[id].shapes && id !== '*');
const EUROPE = regionsAt(...REGIONS.europe.at, REGIONS);
const name = (id) => CATALOG.find((e) => e.id === id).name;
const range = ([from, to]) => (from === to ? from : `${from}–${to}`);
const ONE = { meal: 'meal', roll: 'lost roll' };
const items = (drops = {}) =>
  Object.entries(drops)
    .map(([id, n]) => [id, Array.isArray(n) ? range(n) : n])
    .map(([id, n]) => `${n} ${(n === 1 && ONE[id]) || ITEMS[id].label.toLowerCase()}`)
    .join(', ') || '–';
const byRarity = (numbers, unit = '') => Object.values(numbers).map((n) => `${n}${unit}`).join(' / ');
/** How many species of each group there are, by how rare they are. */
function groups() {
  const rows = Object.entries(GROUPS).map(([id, group]) => [group.label, ...Object.keys(RARITY).map((r) => count((e) => e.group === id && e.rarity === +r) || '–'), count((e) => e.group === id)]);
  return table(['Group', ...Object.values(RARITY), 'In all'], rows);
}

function types() {
  const roles = Object.entries(ROLES).map(([id, r]) => [r.label, count((e) => e.role === id), r.does, r.helps.map((h) => ROLES[h].label.toLowerCase()).join(', ') || '–']);
  const approaches = Object.entries(APPROACHES).map(([id, a]) => [a.label, count((e) => e.approach === id), a.mode, a.tip, a.why]);
  return `${table(['Role', 'Species', 'What it does', 'It helps'], roles)}\n\n${table(['Approach', 'Species', 'On the camera', 'Before the shot', 'With the photo'], approaches)}`;
}

/** How many species there are to meet in every region on the map: a small number is a gap in the content. */
function gaps() {
  const wild = CATALOG.filter((e) => !GROUPS[e.group].farmed);
  const row = ([id, { name: region, ring, at }]) => {
    const here = regionsAt(...at, REGIONS);
    const homes = wild.map((e) => [e, homeHere(e, here)]).filter(([, home]) => home);
    const resident = homes.filter(([, { how }]) => how !== 'visits');
    const ids = new Set(homes.map(([e]) => e.id));
    const out = (season, time) => resident.filter(([e, home]) => home.seasons.includes(season) && e.time.includes(time)).length;
    return [region, ring, homes.filter(([, home]) => home.region === id).length, resident.length, resident.filter(([e]) => !GROUPS[e.group].still).length, homes.length - resident.length, out('summer', 'day'), out('winter', 'day'), out('winter', 'night'), PAIRS.filter(({ a, b }) => ids.has(a) && ids.has(b)).length];
  };
  const drawn = Object.entries(REGIONS).filter(([, r]) => r.shapes && r.ring < 3);
  return table(['Region', 'Ring', 'Of its own', 'To meet there', 'Of those, animals', 'Rare visitors', 'Summer, day', 'Winter, day', 'Winter, night', 'Pairs'], drawn.map(row));
}

/** By what the two are to each other. */
function pairs() {
  const names = ({ a, b }) => `${name(a)} & ${name(b)}`;
  return table(['What it is', 'Pairs', 'Which'], Object.entries(BONDS).map(([id, bond]) => {
    const own = PAIRS.filter((p) => p.bond === id);
    return [`${bond.name}: ${bond.text}`, own.length, own.map((p) => `${p.title} (${names(p)})`).join(' · ')];
  }));
}

function places() {
  const waits = (k) => {
    if (!k.rescue) return '–';
    if (k === POI_KINDS.farm) return 'an animal of that kind of farm (below)';
    const some = [...(k.animals || []).map(name), ...(k.wildlife ? [`wild: ${k.wildlife.art.map((a) => `\`${a}\``).join(' ')}`] : [])];
    return `${k.rescue === 'sanctuary' ? 'one a day: ' : ''}${some.join(', ') || 'any animal of the region that can be cared for'}`;
  };
  const row = ([id, k]) => [`${k.label} (\`${id}\`)`, k.stop ? 'Visit' : k.action, k.xp, items(k.drops) + (k.daily ? `, once a day ${items(k.daily)}` : ''), `${k.reachM || CONFIG.PROXIMITY.RADIUS_M} m`, waits(k)];
  const heads = ['Place', 'What you do', 'XP', 'You get', 'Reach', 'Who waits there'];
  const kinds = Object.entries(POI_KINDS);
  const part = (test) => table(heads, kinds.filter(([, k]) => test(k)).map(row));
  const scenes = Object.entries(SCENES.KINDS).map(([land, some]) => [land, Object.keys(SCENES.LAND).filter((b) => SCENES.LAND[b] === land).map((b) => BIOMES[b].label.toLowerCase()).join(', '), Object.entries(some).map(([k, w]) => `${POI_KINDS[k].label} ×${w}`).join(', ')]);
  return `**Stops:** visit one, then it rests for ${CONFIG.GAME.VISIT_COOLDOWN_MS / 60000} minutes.

${part((k) => k.stop)}

**Real places that harm animals:** once each.

${part((k) => !k.stop && !k.symbolic)}

**Symbolic scenes:** one in every block of ${SCENES.CELL_M} m, a new one every ${SCENES.SLOT_MIN / 60} hours. They stand for places like that everywhere, never for anything at that spot.

${part((k) => k.symbolic)}

${table(['Land', 'Biomes', 'Which scenes, by weight'], scenes)}

**Factory farms:** ${Object.values(CONFIG.FARMS.TYPES).map((t) => `${t.name} (${t.animals.map(name).join(', ')})`).join(' · ')}.`;
}

function rewards() {
  const B = MOVEMENT.BUDDY;
  const C = MOVEMENT.CARE;
  const perk = (p) => p.label.replace('{gift}', `${B.GIFT_EVERY_M / 1000} km`).replace('{sense}', `${B.SENSE_RADIUS_M} m`);
  return table(
    ['What', 'How', 'What you get'],
    [
      ['Level up', '100 · L · (L − 1) XP', Object.entries(CONFIG.LEVEL_GIFTS).map(([every, gift]) => `${every > 1 ? `every ${every} levels ` : ''}${items(gift)}`).join('; ')],
      ['Clearing an area', `photograph everything within ${CONFIG.CLEAR.RADIUS_M} m of a nature stop you visited`, `${CONFIG.CLEAR.XP} XP, ${items(CONFIG.CLEAR.DROPS)}; ${range(CONFIG.CLEAR.ROAMERS)} animals come out for ${CONFIG.CLEAR.ROAM_MIN} minutes`],
      ['A wild corner', `${CORNER.POLLEN} pollen, at the flower on the map`, `${CORNER.FLOWERS} flowers open around you; for ${CONFIG.CLEAR.ROAM_MIN} minutes ${CORNER.GUESTS.ROAMERS[0]} animals come to them, one every ${CORNER.GUESTS.EVERY_MIN} minutes. First who you look out for: ${byRarity(CORNER.CHANCE)} by rarity, as much again after each time it didn’t come`],
      ['Signposts', `every km, ${MOVEMENT.MARKERS_PER_DAY} a day at most, in turns`, MOVEMENT.MARKER_DROPS.map(items).join(' → ')],
      ...MOVEMENT.WEEKLY_KM.map((km) => [`Weekly goal ${km} km`, 'from Monday to Sunday', items(MOVEMENT.WEEKLY_REWARDS[km])]),
      ['Distance badges', 'in your whole life', MOVEMENT.BADGES_KM.map((km) => `${km} km`).join(', ')],
      ['Biome badges', `${MOVEMENT.BIOME_BADGE_KM} km in one biome`, Object.values(BIOMES).map((b) => b.label).join(', ')],
      ['Buddy: a heart', `every ${byRarity(B.M_PER_HEART)} m by rarity, twice as fast in its favourite biome`, B.PERKS.map((p, i) => `${B.LEVELS[i]} hearts: ${perk(p)}`).join(' · ')],
      ['Buddy: a gift', `every ${B.GIFT_EVERY_M / 1000} km`, items(B.GIFT_DROPS)],
      ['Care', `${C.PLACES} animals at a time; they recover in ${byRarity(C.NEED_M)} m by rarity`, `${byRarity(C.RELEASE_XP)} XP and ${byRarity(C.RELEASE_POLLEN)} pollen by rarity`],
      ['Care: a meal', 'for one of them', `${C.MEAL_M} m less to go`],
    ]
  );
}

function rolls() {
  const row = (p) => [p.name, poolOf(p, CATALOG, GROUPS, REGIONS).length, poolOf(p, CATALOG, GROUPS, REGIONS).filter((e) => !livesHere(e, EUROPE)).length, name(p.cover)];
  return `${table(['Where it was lost', 'Species on them', 'Of those, not in Europe', 'On the pouch'], ROLLS.PLACES.map(row))}

${table(['Finish', 'For', 'What it is'], ROLLS.FINISHES.map((f, i) => [f.name, RARITY[Object.keys(ROLLS.FINISH_OF).find((r) => ROLLS.FINISH_OF[r] === i)]?.toLowerCase() ?? 'every shiny', f.about]))}

One better for 1 in ${1 / ROLLS.STEP_UP} frames, and for good for a species you once took a Perfect shot of. ${ROLLS.FRAMES} frames on a roll, 1 in ${Math.round(1 / ROLLS.SHINY_CHANCE)} a shiny. You find them: they can't be bought.`;
}

function shapes() {
  return Object.keys(CREATURES).map((art) => `\`${art}\` ${count((e) => e.art === art)}`).join(' · ');
}

export function contentPage() {
  const info = Object.values(SPECIES_INFO);
  const wild = count((e) => !GROUPS[e.group].farmed);
  const looks = allLooks(SKINS);
  const kinds = Object.values(POI_KINDS);
  const everywhere = (list, of) => list.map((x) => `${of(x)} ${x}`).join(', ');
  return `# GeoSpotter: everything that's in it

**Don't edit this page:** \`python3 GeoSpotter/tools/check.py --save\` writes it from the game's own data (\`js/config/\`, \`js/data/\`), which both the
web and the app use. Every species with its picture and everything it tells: \`tools/species.html\` (open it from a local server or the website), or its
entry in \`js/data/wildlife/species/\`. What the game *does* with it all is in [FEATURES.md](FEATURES.md); what to add first is in [PROJECT.md](PROJECT.md).

## In numbers

- **${CATALOG.length} species** (catalogue version ${CATALOG_VERSION}): ${wild} wild ones and ${CATALOG.length - wild} farm animals, in ${Object.keys(CREATURES).length} shapes. ${count((e) => e.coat)} have a coat of their own colours.
- **${wild * looks.length} photos to take:** every wild species in ${looks.length} looks (${looks.join(', ')}).
- **By rarity:** ${Object.keys(RARITY).map((r) => `${count((e) => e.rarity === +r)} ${RARITY[r].toLowerCase()}`).join(', ')}.
- **By part of the world:** ${REALMS.map((r) => `${REGIONS[r].name} ${count((e) => isFrom(e, r, REGIONS))}`).join(' · ')}. ${count((e) => e.lives.includes('*'))} of them live everywhere.
- **By biome:** ${everywhere(Object.keys(BIOMES), (b) => count((e) => e.biomes.includes(b)))}. **By time:** ${everywhere(DAYLIGHTS, (t) => count((e) => e.time.includes(t)))}. **More of them in** rain ${count((e) => e.weather?.includes('rain'))}, sun ${count((e) => e.weather?.includes('clear'))}, snow ${count((e) => e.weather?.includes('snow'))}.
- **What the pages tell:** two or three facts, the size, the family and how to find it for all ${info.length}; what it eats for ${info.filter((i) => i.food).length}, how long it lives for ${info.filter((i) => i.life).length}, how it's doing for ${info.filter((i) => i.status).length}, its weight for ${info.filter((i) => i.weight).length}.
- **${kinds.length} kinds of places:** ${kinds.filter((k) => k.stop).length} stops, ${kinds.filter((k) => !k.stop && !k.symbolic).length} real places that harm animals, ${kinds.filter((k) => k.symbolic).length} symbolic scenes. **${Object.keys(ITEMS).length} items.**

## Species by group

${groups()}

## What lives where

How many species you can meet at a place in each region (the one the map of regions starts from, \`at\` in \`js/data/world/regions.js\`), and where species are
missing. *Of its own*: they count for this region there, not for the country, the continent or the world around it.

${gaps()}

## Types

${types()}

## Pairs

${pairs()}

A pair pays ${byRarity(CONFIG.PAIRS.XP)} XP (by the rarest of the two) and ${items(CONFIG.PAIRS.GIFT)}, once.

## Looks, sizes and shots

- **Looks:** ${SKINS.LIST.map((s) => `${s.label} (1 in ${lookOdds(s.id, SKINS)})`).join(', ')}, and a shiny only you can see (1 in ${lookOdds('shiny', SKINS)}).
- **Sizes:** ${SIZES.CLASSES.map((c) => c.label).join(', ')}, seeded per encounter, between the smallest and the largest a grown one gets.
- **Shots:** ${Object.values(SNAP.TIERS).map((t) => `${t.label} (${t.xp} XP)`).join(', ')}. **Bonuses:** ${Object.values(SNAP.BONUSES).map((b) => `${b.label} (${b.xp} XP)`).join(', ')}.
- **A photo pays** ${byRarity(CONFIG.SPAWNS.XP)} XP by rarity, ${CONFIG.SPAWNS.FIRST_XP} × that for a new species, and ${byRarity(SNAP.POLLEN)} pollen, more for a better shot and ${SNAP.PLANT.POLLEN} × that for a plant.

## Places

${places()}

## Items

${table(
  ['Item', 'At the start', 'At most', 'From level', 'In the shop', 'One that doesn’t fit', 'What for', 'Where from'],
  Object.values(ITEMS).map((i) => [i.label, i.start, i.max, i.minLevel || 1, i.price ? `${i.price.count} for ${i.price.pollen} pollen` : '–', i.spare ? `${i.spare} pollen` : '–', i.about, i.from])
)}

## Rewards for walking and caring

${rewards()}

## Lost rolls of film

${rolls()}

## Shapes, and how many species wear each

One shape per kind of animal, drawn by both apps from \`js/data/models/models.js\` (\`tools/models.html\` shows them). The app has models of its own for some
species (its ASSETS.md).

${shapes()}
`;
}

// What lives around you: groups of life, how often a species comes up, its looks and sizes, and what brings animals out.

// Groups of life: their name and icon in the collection, one word for things you haven't identified yet
// ("Unknown bird", "a mushroom?"), and what each can do. One table: every rule that asks "is it an
// animal?" reads it (core/wildlife/groups.js).
//   still   – plants, trees, fungi: studied in the calm photo mode, they stay where they are
//   roams   – comes out to roam around a cleared area
//   nestles – doesn't walk, but can turn up in a wild corner
//   patient – can be rescued and cared for
//   buddy   – can walk with you (a farm animal can what its wild kin can: a hen yes, a carp no)
//   farmed  – lives on farms: you only meet one by rescuing it, and once it has recovered it moves to a
//             sanctuary (a hen or a pig can't be released into the wild)
//   food    – what the food in data/wildlife/species-info.js is for one that doesn't eat
export const GROUPS = {
  bird: { label: 'Birds', noun: 'bird', icon: 'art:songbird', roams: true, patient: true, buddy: true },
  mammal: { label: 'Mammals', noun: 'mammal', icon: 'ui:paw-print', roams: true, patient: true, buddy: true },
  insect: { label: 'Insects', noun: 'insect', icon: 'art:butterfly', roams: true, buddy: true },
  spider: { label: 'Spiders', noun: 'spider', icon: 'art:spider', roams: true, buddy: true },
  mollusc: { label: 'Snails & shells', noun: 'snail', icon: 'art:snail', nestles: true, buddy: true },
  amphibian: { label: 'Amphibians', noun: 'amphibian', icon: 'art:frog', roams: true, patient: true, buddy: true },
  reptile: { label: 'Reptiles', noun: 'reptile', icon: 'art:reptile', roams: true, patient: true, buddy: true },
  fish: { label: 'Fish', noun: 'fish', icon: 'art:fish' },
  shore: { label: 'Crabs & starfish', noun: 'animal', icon: 'art:crab', buddy: true },
  farm: { label: 'Farm animals', noun: 'farm animal', icon: 'art:pig', patient: true, farmed: true },
  plant: { label: 'Plants', noun: 'plant', icon: 'art:flower', still: true, nestles: true, food: 'Feeds' },
  tree: { label: 'Trees', noun: 'tree', icon: 'art:tree', still: true, food: 'Feeds' },
  fungus: { label: 'Fungi', noun: 'mushroom', icon: 'art:mushroom', still: true, nestles: true, food: 'Grows on' },
};

export const RARITY = { 1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Very rare' };
export const QUIRKS = { EVERY_S: 9, LASTS_S: 1.6 }; // on the map each animal you recognise does its own thing now and then (data/models/quirks.js)
export const RARE_FROM = 3; // from here on finding one is something: gold, a light on the map, a word as you meet it

// Seeded spawns (core/wildlife/spawns.js): the same for every player, no server.
export const SPAWNS = {
  // Change the seed and the whole world reshuffles (a "season reset"). Keep it stable otherwise.
  WORLD_SEED: 'geospotter-world-1',
  CELL_M: 35, // one possible spawn point per ~35 × 35 m cell
  RADIUS_M: 2000, // generate spawns this far around the player
  CHUNK_CELLS: 8, // the apps make them in blocks of 8 × 8 cells (280 m), a few at a time (core/wildlife/spawns.js chunkSpawns)
  SLOT_MIN: 30, // each spawn point re-rolls what's there every 30 minutes (staggered per point); unphotographed ones are replaced
  ACTIVE_CHANCE: 0.85, // share of spawn points occupied in a given slot
  // Chance a cell's point spawns wildlife, per biome under it (points inside buildings never do).
  // Nature is busiest (parks ~250 per km²); towns have enough that a walk always meets something
  // (~80 per km² in central London, where many points fall on buildings; it was ~4 before build 12).
  DENSITY: { forest: 0.45, wetland: 0.5, water: 0.5, meadow: 0.4, park: 0.38, beach: 0.32, mountain: 0.3, farmland: 0.18, urban: 0.16 },
  // Nothing stands in water: a point on land with water this close is a bank, where this share is water life.
  BANK: { PROBE_M: 30, SHARE: 0.65 },
  // Around every stop (nature places, drinking water, vegan places) points are busier:
  // ~6–8 animals and plants within 70 m of each stop at any time, so going there pays off.
  NEAR_STOP: { RADIUS_M: 70, DENSITY: 0.75 },
  WEATHER_BONUS_DENSITY: 0.1, // extra spawns of rain/snow species while it rains/snows
  // How often a species comes up: by how rare it is, times how close to home it is (its ring, data/world/regions.js). A player in Lapland
  // meets Lapland's own most of the time, then the Nordic countries', less often Europe's, and rarely what lives in half the world.
  RARITY_WEIGHT: { 1: 60, 2: 30, 3: 14, 4: 6 },
  RING_WEIGHT: { 1: 8, 2: 5, 3: 1, 4: 0.3 },
  // Now and then (1 in 100) it's one that doesn't live here at all, if any could turn up: on its way south, or blown off course.
  VISITOR_CHANCE: 0.01,
  // Plants, trees and fungi stand there day and night, all year; most animals don't. So plants get this share of what comes up, by
  // weighing LEAST to MOST times as much: without it a winter's night was four fifths trees.
  STILL: { SHARE: 0.4, LEAST: 0.3, MOST: 2 },
  // Weight of "nothing here" in every pick, so rarity stays rare where few species fit.
  EMPTY_WEIGHT: 200,
  POINTS: { 1: 10, 2: 20, 3: 40, 4: 80 }, // XP per observation; a new species doubles it
  SCALE: 2.1, // size of the wildlife models relative to WORLD_SCALE (they are exaggerated, like the places)
  // Observing needs walking pace in GPS mode: faster than this (bike, car, train) and
  // the animals "hide". From the Walk to Build brief (~12 km/h).
  MAX_OBSERVE_SPEED_MPS: 3.4,
};

// Collectible looks (core/wildlife/skins.js; owner, Dec 2026): every species (plants, trees and fungi too)
// comes in five colour skins. The skin is seeded per encounter (hash of the world seed and the
// instance id, salt 7), so everyone sees the same skin at the same spot; pick by `weight`.
// Its look: the species tint blended toward `color` by `mix` (per RGB channel, rounded half up).
// A shiny is a local roll per player (a random device seed, salt 8) at SHINY_CHANCE; its look is
// the complement of the species tint (255 − each channel) and replaces the skin's look. So every
// species has six looks to collect. They pay no extra XP. The Unity port uses these exact values.
export const SKINS = {
  LIST: [
    { id: 'classic', label: 'Classic', weight: 50, color: null, mix: 0 },
    { id: 'golden', label: 'Golden', weight: 20, color: '#e8b03a', mix: 0.5 },
    { id: 'dusky', label: 'Dusky', weight: 20, color: '#2e3347', mix: 0.4 },
    { id: 'ember', label: 'Ember', weight: 5, color: '#d9442b', mix: 0.55 },
    { id: 'frost', label: 'Frost', weight: 5, color: '#d6eef8', mix: 0.55 },
  ],
  SHINY_CHANCE: 1 / 256,
};

// How shy one is, 1 (bold) to 5 (very shy): core/wildlife/shyness.js. What it's called: WORDS.photo.shy.
const TOWN = [46, 30, 14, 7, 3]; // used to people
const EDGE = [28, 30, 22, 13, 7];
const WILD = [14, 24, 28, 21, 13];
export const SHYNESS = {
  ODDS: { urban: TOWN, park: TOWN, farmland: EDGE, beach: EDGE, water: EDGE, meadow: WILD, wetland: WILD, forest: WILD, mountain: WILD }, // how many of a hundred are that shy
  FROM_LEVEL: [1, 1, 3, 5, 7], // your own level from which you meet each of them
  PAY: [1, 1.1, 1.25, 1.5, 1.8], // what a photo of each pays, times this
};

// How big one is (core/wildlife/size.js): every encounter has its own size and build, seeded like the skin, between
// the smallest and the largest a grown one gets (data/wildlife/species-info.js). `max` is the upper end of each class
// on a scale of 0–1; about 7 in 10 are Average, 1 in 45 is Tiny and 1 in 45 a Giant. No extra XP.
export const SIZES = {
  CLASSES: [
    { id: 'tiny', label: 'Tiny', max: 0.17 },
    { id: 'small', label: 'Small', max: 0.32 },
    { id: 'average', label: 'Average', max: 0.68 },
    { id: 'large', label: 'Large', max: 0.83 },
    { id: 'giant', label: 'Giant', max: 1 },
  ],
  BUILD_SHARE: 0.25, // how much a slim or sturdy build moves the weight; the size does the rest
};

// Clearing an area: visit a nature stop and observe every wild spawn within CLEAR_RADIUS_M
// of it (while the stop still shows as visited). Then animals roam around it for a while.
export const CLEAR = {
  RADIUS_M: 50, // ~4 spawns since stops draw a crowd (build 12; was 80 m with sparser spawns)
  ROAM_MIN: 30,
  ROAMERS: [3, 5], // how many…
  EVERY_MIN: 0, // …so long after one another…
  FAR_M: 60, // …walking in from this far
  ROAM_RADIUS_M: [18, 45],
  XP: 100,
  DROPS: { film: [3, 5], film800: [1, 2], film3200: [0, 1], meal: [1, 2], pollen: [150, 250] },
  DOTS: 9, // shows at most so many of an area: the stop itself and what lives around it
  // Roamers are animals (not plants); rarer ones are this much more likely than in normal spawns.
  RARITY_BOOST: { 1: 1, 2: 2, 3: 3, 4: 3 },
  LIKED_BY: {}, // role (data/wildlife/types.js) → how much more often it comes
  AGAIN: 0.4, // …and a species that's there already
};

// A wild corner: what pollen is for. You let it grow where you stand (the flower on the map), one at a time (core/wildlife/corner.js).
export const CORNER = {
  POLLEN: 1000, // about 8 photos
  FLOWERS: 46, // how many open…
  RADIUS_M: [5, 36], // …this far around where you stood…
  SCALE: 0.72, // …this much smaller than one you can photograph
  NEAR_M: 45, // ground this close by counts too: the water, the edge of a wood
  // One you look out for, that lives on this ground and is about now: how likely it comes, by rarity. Each corner where it didn't adds as much again.
  CHANCE: { 1: 1, 2: 0.8, 3: 0.5, 4: 0.2 },
  // Who comes, as at a cleared area (CLEAR), but one after another. Their photos pay no pollen: it would pay for the next corner.
  GUESTS: { ROAMERS: [8, 8], EVERY_MIN: 3, ROAM_RADIUS_M: [10, 34], LIKED_BY: { pollinator: 6, nibbler: 2 } },
};

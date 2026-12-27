// What lives around you: groups of life, how often a species comes up, its looks and sizes, and what brings animals out.

// Groups of life, and what each can do (core/wildlife/groups.js). noun: for one you don't know yet ("Unknown bird").
//   still    stays where it is: photographed in the calm mode (SNAP.PLANT)
//   roams    walks in at a cleared area
//   nestles  doesn't walk, but can turn up in a wild corner
//   patient  can be rescued and cared for
//   buddy    can walk with you (a farm animal can what its wild kin can: a hen yes, a carp no)
//   farmed   you only meet one by rescuing it, and it goes to a sanctuary, not into the wild
//   food     what the word "Eats" is for one that doesn't eat (data/wildlife/species-info.js)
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
export const QUIRKS = { EVERY_S: 9, LASTS_S: 1.6 }; // on the map each animal you recognise does its own thing (data/models/quirks.js)
export const RARE_FROM = 3; // from this rarity on it's a find: gold, a light on the map, a word as you meet it

// Wildlife on the map (core/wildlife/spawns.js): seeded, the same for every player.
export const SPAWNS = {
  WORLD_SEED: 'geospotter-world-1', // another one reshuffles the whole world
  CELL_M: 35, // one possible spawn point per ~35 × 35 m cell
  RADIUS_M: 2000, // generate spawns this far around the player
  CHUNK_CELLS: 8, // they're made in blocks of 8 × 8 cells (280 m), a few at a time (chunkSpawns)
  SLOT_MIN: 30, // each spawn point has something else every 30 minutes (staggered per point)
  TRIES: 4, // spots in its cell it can be at, up to 4: the first on open ground. So a street full of houses isn't empty
  ACTIVE_CHANCE: 0.85, // share of spawn points occupied in a given slot
  // Chance that a cell's point has something, by the biome under it. About 250 per km² in parks, 80 in central London, where many points fall on buildings.
  DENSITY: { forest: 0.45, wetland: 0.5, water: 0.5, meadow: 0.4, park: 0.38, beach: 0.32, mountain: 0.3, farmland: 0.18, urban: 0.16 },
  // Nothing stands in water: a point on land with water this close is a bank, where this share is water life.
  BANK: { PROBE_M: 30, SHARE: 0.65 },
  // It's busier around every stop: 6 to 8 within 70 m at any time.
  NEAR_STOP: { RADIUS_M: 70, DENSITY: 0.75 },
  WEATHER_BONUS_DENSITY: 0.1, // more of the species that come out in this weather
  // How often a species comes up: by how rare it is, times how local it is (its ring, data/world/regions.js).
  RARITY_WEIGHT: { 1: 60, 2: 30, 3: 14, 4: 6 },
  RING_WEIGHT: { 1: 8, 2: 5, 3: 1, 4: 0.3 },
  VISITOR_CHANCE: 0.01, // how often it's one that doesn't live here: on its way south, or blown off course
  // Plants stand there day and night, all year; most animals don't. So plants are weighed, LEAST to MOST times as much, until they have this share.
  STILL: { SHARE: 0.4, LEAST: 0.3, MOST: 2 },
  EMPTY_WEIGHT: 200, // the weight of "nothing here" in every pick, or a rare one comes up all the time where few species fit
  XP: { 1: 10, 2: 20, 3: 40, 4: 80 }, // a photo pays, by rarity…
  FIRST_XP: 2, // …so many times as much for your first of a species
  SCALE: 2.1, // the size of the models, relative to WORLD_SCALE
  MAX_OBSERVE_SPEED_MPS: 3.4, // faster than this (a bike, a car) you can't take a photo
};

// The six looks of every species (core/wildlife/skins.js). Five skins: its colour mixed with `color` by `mix`, picked by `weight`, the same for everyone.
// And a shiny, which only you see: the opposite colour, instead of the skin.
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

// How shy one is, 1 (bold) to 5 (very shy): core/wildlife/shyness.js.
const TOWN = [46, 30, 14, 7, 3]; // used to people
const EDGE = [28, 30, 22, 13, 7];
const WILD = [14, 24, 28, 21, 13];
export const SHYNESS = {
  ODDS: { urban: TOWN, park: TOWN, farmland: EDGE, beach: EDGE, water: EDGE, meadow: WILD, wetland: WILD, forest: WILD, mountain: WILD }, // how many of a hundred are that shy
  FROM_LEVEL: [1, 1, 3, 5, 7], // your own level from which you meet each of them
  PAY: [1, 1.1, 1.25, 1.5, 1.8], // what a photo of each pays, times this
};

// How big one is (core/wildlife/size.js), from 0, the smallest a grown one gets, to 1, the largest. max: where each class ends. About 7 in 10 are Average,
// 1 in 45 is Tiny and 1 in 45 a Giant.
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

// Clearing an area: you visited a nature stop and photographed everything around it. Then animals come out and roam there.
export const CLEAR = {
  RADIUS_M: 50, // about 4 spawns
  ROAM_MIN: 30,
  ROAMERS: [3, 5], // how many…
  EVERY_MIN: 0, // …so long after one another…
  FAR_M: 60, // …walking in from this far
  ROAM_RADIUS_M: [18, 45],
  XP: 100,
  DROPS: { film: [3, 5], film800: [1, 2], film3200: [0, 1], pollen: [150, 250] },
  DOTS: 9, // its card shows at most so many: the stop itself and what lives around it
  RARITY_BOOST: { 1: 1, 2: 2, 3: 3, 4: 3 }, // so much more often than elsewhere, by rarity
  LIKED_BY: {}, // role (data/wildlife/types.js) → how much more often it comes
  AGAIN: 0.4, // …and a species that's there already
};

// A wild corner (core/wildlife/corner.js): you let it grow where you stand, one at a time.
export const CORNER = {
  POLLEN: 1000, // some 10 photos
  FLOWERS: 46, // how many open…
  RADIUS_M: [5, 36], // …this far around where you stood…
  SCALE: 0.72, // …this much smaller than one you can photograph
  NEAR_M: 45, // ground this close by counts too: the water, the edge of a wood
  // One you look out for, that lives on this ground and is about now: how likely it comes, by rarity. Each corner where it didn't adds as much again.
  CHANCE: { 1: 1, 2: 0.8, 3: 0.5, 4: 0.2 },
  LIKELY: 0.5, // a chance from here on is called likely
  // Who comes, as at a cleared area (CLEAR), but one after another. Their photos pay no pollen: it would pay for the next corner.
  GUESTS: { ROAMERS: [8, 8], EVERY_MIN: 3, ROAM_RADIUS_M: [10, 34], LIKED_BY: { pollinator: 6, nibbler: 2 } },
};

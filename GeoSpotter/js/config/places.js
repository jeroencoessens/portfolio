// Places: how close you have to be, every kind of place, the symbolic scenes, the farms, and where the rest is read from.

// Shapes of animals that end up in the same kind of trouble (POI_KINDS[k].wildlife.art below).
const ON_FOOT = [
  'fox', 'wolf', 'cat', 'lynx', 'leopard', 'lion', 'tiger', 'bear', 'badger', 'raccoon', 'skunk', 'hedgehog', 'armadillo', 'anteater', 'meerkat', 'rabbit', 'rodent', 'kangaroo',
  'deer', 'stag', 'moose', 'antelope', 'goat', 'llama', 'boar', 'bison', 'horse', 'zebra', 'giraffe', 'elephant', 'rhino', 'monkey', 'ape',
];
const PERCHING = ['songbird', 'cardinal', 'crow', 'swallow', 'kingfisher', 'parrot', 'cockatoo', 'toucan', 'hen', 'peafowl', 'hummingbird'];
const ON_THE_SHORE = ['waterbird', 'duck', 'heron', 'wader', 'rail', 'gull', 'penguin', 'puffin', 'cormorant', 'pelican', 'flamingo'];

/** What all symbolic scenes have in common. */
const symbolic = ({ label, icon, asset, open, done, claimed, ...who }) => ({
  label, icon, alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#d59051', asset, scale: 1.2, landmark: true, symbolic: true,
  rescue: 'liberated', ...who, act: { icon: 'ui:lock-open', open, done, claimed },
});

export const PROXIMITY = {
  RADIUS_M: 100, // what's this close is in reach…
  HYSTERESIS_M: 4, // …until it's this much further away, or it flickers at the edge
};

// The kinds of places. No businesses, buildings or monuments, except places that are fully vegan. Which features of the map they are: MAP_CLASSES
// (config/world.js).
//   alignment          'bad': animals are used here, you do its `action` once. 'good', 'neutral': with `stop` you visit it, and again after a while
//   landmark           drawn from far away (POI.LANDMARK_RADIUS_M), with a beam of light while an animal waits
//   drops, daily       what it gives: every time, and with the first of its kind each day
//   rescue             an animal waits here: 'liberated' = until you free it, 'sanctuary' = one a day
//   animals, wildlife  who that can be: farm animals by id, and wild ones of these shapes (`art`) and biomes. Neither: any that lives here
//   reachM             instead of PROXIMITY.RADIUS_M (a farm: from the public road)
//   symbolic           a seeded scene (SCENES). It always says so, and gives no stamp
//   act                what its card says before (open) and after (done), and as it happens (claimed); its icon from then on
export const POI_KINDS = {
  // --- bad for animals ---
  captivity: {
    label: 'Captivity', icon: 'ui:lock', alignment: 'bad', action: 'Liberate', xp: 50, drops: { meal: [1, 2] },
    daily: { roll: [1, 1] },
    color: '#a8442f', asset: 'cage', scale: 1.5, landmark: true,
    rescue: 'liberated',
    act: { icon: 'ui:lock-open', open: 'Animals are held here.', done: 'You opened the gate here. The animals are free (in the game).', claimed: 'The gate is open!' },
  },
  exploitation: {
    label: 'Exploitation', icon: 'ui:eye', alignment: 'bad', action: 'Bear witness', xp: 30, drops: { film: [1, 2] }, color: '#8a6b57', asset: 'barn', scale: 1,
    act: { icon: 'ui:eye', open: 'Animals suffer here. Look, and remember.', done: 'You bore witness here.', claimed: 'Seen and remembered.' },
  },
  // Real, verified sites (FARMS), without a name; who waits there follows from its type.
  farm: {
    label: 'Factory farm', icon: 'ui:farm', alignment: 'bad', action: 'Liberate', xp: 60, drops: { meal: [1, 2] }, color: '#8d3b2b', asset: 'farm', scale: 1.5, landmark: true, reachM: 250,
    rescue: 'liberated',
    act: { icon: 'ui:lock-open', open: 'Many animals are kept indoors here. Stay on the public road: you can free one from there (in the game).', done: 'You freed an animal here (in the game).', claimed: 'One of them is free!' },
  },
  // --- symbolic scenes: kinds of places, never a real business or person ---
  snare: symbolic({
    label: 'Wire snare', icon: 'ui:snare', asset: 'snare', wildlife: { art: ON_FOOT, biomes: ['forest', 'mountain', 'meadow', 'farmland'] },
    open: 'A wire loop, set to catch whoever walks through.', done: 'You opened this snare.', claimed: 'The snare is open!',
  }),
  birdtrap: symbolic({
    label: 'Bird trap', icon: 'ui:birdtrap', asset: 'birdtrap', wildlife: { art: PERCHING, biomes: ['forest', 'park', 'meadow', 'farmland', 'mountain'] },
    open: 'A trap for wild songbirds.', done: 'You opened this trap.', claimed: 'The door is open!',
  }),
  ghostnet: symbolic({
    label: 'Ghost net', icon: 'ui:net', asset: 'ghostnet', wildlife: { art: ['otter', 'beaver', 'platypus', 'seal', 'dolphin', 'fox', 'wolf', 'cat', 'tiger', 'raccoon', 'reptile', 'turtle', 'crocodile', ...ON_THE_SHORE], biomes: ['water', 'wetland', 'beach'] },
    open: 'A lost fishing net that still catches animals.', done: 'You cleared this net.', claimed: 'Cut loose!',
  }),
  shed: symbolic({
    label: 'Closed shed', icon: 'ui:farm', asset: 'shed', animals: ['broiler-chicken', 'dairy-cow', 'domestic-duck', 'domestic-turkey', 'laying-hen', 'pig'],
    open: 'A long shed without windows: nobody sees who lives inside.', done: 'You opened this shed.', claimed: 'The door is open!',
  }),
  truck: symbolic({
    label: 'Livestock truck', icon: 'ui:truck', asset: 'truck', animals: ['broiler-chicken', 'dairy-cow', 'goat', 'laying-hen', 'pig', 'sheep'],
    open: 'Animals on a long, crowded journey.', done: 'You stopped this truck.', claimed: 'The truck has stopped!',
  }),
  pettrade: symbolic({
    label: 'Pet trade', icon: 'ui:birdtrap', asset: 'pettrade', animals: ['domestic-rabbit'], wildlife: { art: ['reptile', 'turtle', 'snake', 'chameleon', 'monkey', 'sloth', ...PERCHING], biomes: ['forest', 'park', 'meadow', 'wetland'] },
    open: 'Animals sold like things, in small cages.', done: 'You opened a cage here.', claimed: 'The cage is open!',
  }),
  fastfood: symbolic({
    label: 'Fast food', icon: 'ui:burger', asset: 'fastfood', animals: ['broiler-chicken', 'dairy-cow', 'pig'],
    open: 'Fast meals come from animals with short lives.', done: 'You took one off the menu here.', claimed: 'Off the menu!',
  }),
  fishcounter: symbolic({
    label: 'Fish counter', icon: 'art:fish', asset: 'fishcounter', animals: ['farmed-carp'],
    open: 'Fish feel pain too.', done: 'You saved a fish here.', claimed: 'Back to the water!',
  }),
  fur: symbolic({
    label: 'Fur and leather', icon: 'ui:coat', asset: 'fur', animals: ['dairy-cow', 'domestic-rabbit', 'farmed-mink', 'sheep'],
    open: 'This coat was someone.', done: 'You freed an animal here.', claimed: 'Free!',
  }),
  lab: symbolic({
    label: 'Animal testing', icon: 'ui:flask', asset: 'lab', animals: ['domestic-rabbit'],
    open: 'Animals wait in cages for the next test.', done: 'You opened a cage here.', claimed: 'The cage is open!',
  }),
  // --- stops ---
  sanctuary: { label: 'Sanctuary', icon: 'ui:heart', alignment: 'good', stop: true, nature: true, xp: 40, drops: { film: [3, 5], film800: [0, 2], film3200: [0, 1], meal: [2, 3], pollen: [40, 80] }, color: '#d98088', asset: 'heart', scale: 1.4, landmark: true, rescue: 'sanctuary' }, // shelters, reserves, national parks, bird hides; rescue: one patient a day
  vegan: { label: 'Vegan', icon: 'ui:sprout', alignment: 'good', stop: true, xp: 20, drops: { meal: [2, 4], film: [1, 2] }, color: '#a3b055', asset: 'sprout', scale: 1 }, // fully vegan places only (diet:vegan=only)
  forest: { label: 'Forest', icon: 'art:conifer', alignment: 'good', stop: true, nature: true, xp: 25, drops: { film: [1, 3], film800: [0, 1], pollen: [20, 60] }, color: '#4f7d4b', asset: 'pine', scale: 1 },
  green: { label: 'Park & garden', icon: 'art:tree', alignment: 'good', stop: true, nature: true, xp: 20, drops: { film: [1, 3], film800: [0, 1], pollen: [20, 60] }, color: '#7ba656', asset: 'tree', scale: 1 }, // parks, gardens, allotments, dog parks, picnic spots
  water: { label: 'Water', icon: 'ui:waves', alignment: 'good', stop: true, nature: true, xp: 20, drops: { film: [1, 3], pollen: [20, 60] }, color: '#5a93b5', asset: 'pond', scale: 1 }, // springs, waterfalls, named ponds and lakes
  wild: { label: 'Wild place', icon: 'ui:mountain', alignment: 'good', stop: true, nature: true, xp: 30, drops: { film: [3, 5], film800: [0, 2], film3200: [0, 1], pollen: [20, 60] }, color: '#b08d57', asset: 'peak', scale: 1 }, // peaks, caves, beaches, cliffs, notable trees, viewpoints
  fountain: { label: 'Drinking water', icon: 'ui:droplets', alignment: 'neutral', stop: true, xp: 5, drops: { film: [1, 2] }, color: '#74b0b8', asset: 'fountain', scale: 0.8 },
  box: { label: 'Film box', icon: 'ui:canister', alignment: 'neutral', stop: true, xp: 10, drops: { film: [1, 3], meal: [0, 1] }, color: '#b0708c', asset: 'filmbox', scale: 0.9 }, // our own (BOXES)
};

export const GAME = {
  VISIT_COOLDOWN_MS: 10 * 60 * 1000, // until you can visit a stop again
};

// Symbolic scenes (core/places/scenes.js): seeded, so the same for everyone, and never about anything real at that spot.
export const SCENES = {
  LABEL: 'Symbolic scene',
  NOTE: 'A symbol for places like this everywhere, not for anything at this spot.',
  CELL_M: 500, // one scene per cell: about 3 within 500 m of you
  SLOT_MIN: 180, // each cell gets a new scene every 3 hours (staggered per cell)
  RADIUS_M: 2200, // out to the horizon
  TRIES: 6, // candidate spots per cell and slot: the first one on open land wins
  SHORE_PROBE_M: 60, // water this close to a spot makes it a shore
  // Biome under the spot → the kind of land → which scenes fit there, by weight. Not listed = no scene.
  LAND: { forest: 'wild', mountain: 'wild', park: 'green', meadow: 'green', farmland: 'farm', wetland: 'shore', beach: 'shore', urban: 'town' },
  KINDS: {
    wild: { snare: 3, birdtrap: 2 },
    green: { birdtrap: 3, snare: 1, truck: 1 },
    farm: { shed: 3, truck: 2, snare: 1 },
    shore: { ghostnet: 4, birdtrap: 1 },
    town: { truck: 3, fastfood: 3, pettrade: 2, fishcounter: 2, fur: 2, lab: 1 },
  },
};

// Film boxes (core/world/boxes.js): stops of our own beside paths and streets, seeded, wherever the map has no place. So nobody depends on what
// happens to be on the map near them.
export const BOXES = {
  LABEL: 'Only in this game',
  NOTE: 'Walkers leave film in these for each other.',
  NAME: 'Film box',
  CELL_M: 250, // at most one per cell
  SHARE: { urban: 1, park: 1, farmland: 0.8, meadow: 0.8, beach: 0.6, forest: 0.6, wetland: 0.6, mountain: 0.6 }, // how many of the cells with a way have one: fewer in the wild
  FREE_M: 120, // none this close to a place on the map
  // The kinds of way they stand beside (OpenMapTiles transportation classes), and how many metres from its middle. No others: no motorway, no railway.
  BESIDE_M: { path: 3, track: 4, service: 5, minor: 6, tertiary: 8, secondary: 10, primary: 11 },
};

// Factory farms (core/places/farms.js): only the verified sites of the Animal Farming Atlas, as a position and a type (tools/build_geospotter_farms.py in
// the portfolio makes the file).
export const FARMS = {
  DATA_URL: '../data/geospotter-farms/farms.json', // relative to index.html
  SAME_SITE_M: 200, // an OpenStreetMap farm shed this close to one of these farms is the same site
  TYPES: {
    e: { name: 'Egg farm', animals: ['laying-hen'] },
    c: { name: 'Chicken farm', animals: ['broiler-chicken'] },
    p: { name: 'Poultry farm', animals: ['broiler-chicken', 'domestic-duck', 'domestic-turkey', 'laying-hen'] },
    s: { name: 'Pig farm', animals: ['pig'] },
    b: { name: 'Cattle farm', animals: ['dairy-cow'] },
    u: { name: 'Livestock farm', animals: ['broiler-chicken', 'dairy-cow', 'laying-hen', 'pig'] },
  },
};

export const POI = {
  CELL_SIZE_DEG: 0.01, // places are fetched and kept by cells of a fixed grid: about 1.1 km north–south, 0.7 km east–west at 50° latitude
  LOAD_RADIUS_M: 500, // the cells within this distance are loaded (it grows with the draw radius…
  MAX_LOAD_RADIUS_M: 1000, // …up to here: for a bigger area Overpass is slow and likely to fail)
  KEEP_RADIUS_M: 2600, // places further away are forgotten
  RENDER_RADIUS_M: 2400, // places and wildlife are drawn this far (a slider in the debug panel)…
  LANDMARK_RADIUS_M: 2400, // …landmarks this far, on top of the limit below
  MAX_RENDERED: 3000, // at most so many (a slider too): places nearest first, at least half of it, then wildlife
  CACHE_TTL_MS: 7 * 24 * 3600 * 1000,
  FALLBACK_TTL_MS: 3600 * 1000, // a cell that only has Wikipedia's places is asked again after this
  MAX_CACHED_CELLS: 80, // 30 to 60 KB each in a busy city: localStorage holds about 5 MB

  // The one that answered last goes first; the next one after a 429, a 5xx, a time-out or a web page instead of data. Both are public, without a key, and
  // may be used by any project. Not overpass-api.de: its policy discourages apps that only show OpenStreetMap's data.
  OVERPASS_ENDPOINTS: [
    'https://overpass.private.coffee/api/interpreter',
    'https://maps.vk.com/osm/tools/overpass/api/interpreter',
  ],
  OVERPASS_SERVER_TIMEOUT_S: 25,
  OVERPASS_CLIENT_TIMEOUT_MS: 55000, // that, up to 15 s of waiting for a free slot, and the transfer
  OVERPASS_MAX_RESULTS: 600, // per request, at least…
  OVERPASS_MAX_RESULTS_PER_CELL: 200, // …or this much per grid cell in the request
  INTERIM_AFTER_MS: 4000, // no answer after this long: Wikipedia's places meanwhile
  RETRY_BASE_MS: 15000, // after both failed; twice as long each time…
  RETRY_MAX_MS: 5 * 60 * 1000, // …up to this

  WIKIPEDIA_LANG: 'en',
  // Wikimedia asks who's calling. A browser can't set User-Agent: this goes in the Api-User-Agent header.
  WIKIPEDIA_API_USER_AGENT: 'GeoSpotter/0.1 (browser game prototype)',
};

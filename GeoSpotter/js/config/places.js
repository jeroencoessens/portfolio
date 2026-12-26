// Places: how close you have to be, every kind of place, the symbolic scenes, the farms, and where the rest is read from.

// Shapes of animals that end up in the same kind of trouble (POI_KINDS[k].wildlife.art below).
const ON_FOOT = [
  'fox', 'wolf', 'cat', 'lynx', 'leopard', 'lion', 'tiger', 'bear', 'badger', 'raccoon', 'skunk', 'hedgehog', 'armadillo', 'anteater', 'meerkat', 'rabbit', 'rodent', 'kangaroo',
  'deer', 'stag', 'moose', 'antelope', 'goat', 'llama', 'boar', 'bison', 'horse', 'zebra', 'giraffe', 'elephant', 'rhino', 'monkey', 'ape',
];
const PERCHING = ['songbird', 'cardinal', 'crow', 'swallow', 'kingfisher', 'parrot', 'cockatoo', 'toucan', 'hen', 'peafowl', 'hummingbird'];
const ON_THE_SHORE = ['waterbird', 'duck', 'heron', 'wader', 'rail', 'gull', 'penguin', 'puffin', 'cormorant', 'pelican', 'flamingo'];

/** A symbolic scene: what they all have in common. Each only says what it is, who waits there, and what its card says. */
const symbolic = ({ label, icon, asset, open, done, claimed, ...who }) => ({
  label, icon, alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#d59051', asset, scale: 1.2, landmark: true, symbolic: true,
  rescue: 'liberated', ...who, act: { icon: 'ui:lock-open', open, done, claimed },
});

export const PROXIMITY = {
  RADIUS_M: 100, // a POI becomes "near" (in reach) when the player is within this geodesic distance (owner, Dec 2026)
  // A POI stops being "near" only beyond RADIUS_M + HYSTERESIS_M, so GPS jitter
  // around the edge doesn't make it flicker on and off.
  HYSTERESIS_M: 4,
};

// Place "kinds": real nature and animal places from OpenStreetMap, each with its own
// procedural 3D asset and colour family. Businesses, buildings and monuments are left
// out on purpose (the game is about nature). Which features of the map they are: MAP_CLASSES in config/world.js.
//   alignment 'bad'     – animals are exploited here; walk up and tap `action` for XP (once)
//   alignment 'good'    – good for animals or nature; stop: true = an explicit Visit pays XP + drops, then a cooldown
//   alignment 'neutral' – a small stop (drinking water: little XP, a film or two)
//   icon                – the icon in the in-reach pill, the place card and its stamp
//   landmark            – a big structure with a light beacon, drawn from far away (POI.LANDMARK_RADIUS_M):
//                         where animals can be rescued. Like gyms in Pokémon GO.
//   drops, daily        – what it gives: every time, and with the first of its kind each day (core/places/places.js dropsHere)
//   rescue              – where a patient comes from: 'liberated' (until you liberate it) or 'sanctuary' (one a day)
//   animals, wildlife   – who waits there: farm animals by catalogue id, and/or wild animals of these shapes (`art`)
//                         and biomes. Neither = any wild animal of the region that can be a patient (core/care/rescue.js)
//   reachM              – reach from further away than PROXIMITY.RADIUS_M (a farm: from the public road)
//   symbolic            – a seeded scene that stands for a kind of place (SCENES below), not for anything at that
//                         spot: it says so, has an orange beam and never gets a passport stamp
// Colour families: red/brown = exploitation, pink = animals, lime = vegan,
// greens = vegetation, blues = water, ochre = wild/geology.
export const POI_KINDS = {
  // --- bad for animals: an action, once ---
  // act: what the place card says about it: before (open), after (done), and the moment it happens (claimed). icon: its
  // picture from then on, an open lock.
  captivity: {
    label: 'Captivity', icon: 'ui:lock', alignment: 'bad', action: 'Liberate', xp: 50, drops: { meal: [1, 2] },
    daily: { roll: [1, 1] }, // film instead of cages: that's how you see animals from far away
    color: '#a8442f', asset: 'cage', scale: 1.5, landmark: true,
    rescue: 'liberated', // an animal waits here until you liberate it (the same one for everyone)
    act: { icon: 'ui:lock-open', open: 'Animals are held here.', done: 'You opened the gate here. The animals are free (in the game).', claimed: 'The gate is open!' },
  },
  exploitation: {
    label: 'Exploitation', icon: 'ui:eye', alignment: 'bad', action: 'Bear witness', xp: 30, drops: { film: [1, 2] }, color: '#8a6b57', asset: 'barn', scale: 1,
    act: { icon: 'ui:eye', open: 'Animals suffer here. Look, and remember.', done: 'You bore witness here.', claimed: 'Seen and remembered.' },
  },
  // Factory farms from the Animal Farming Atlas (FARMS below): real, verified sites, shown without a name. The
  // animals who wait there follow from the farm's type. You reach one from the public road: nobody has to go in.
  farm: {
    label: 'Factory farm', icon: 'ui:farm', alignment: 'bad', action: 'Liberate', xp: 60, drops: { meal: [1, 2] }, color: '#8d3b2b', asset: 'farm', scale: 1.5, landmark: true, reachM: 250,
    rescue: 'liberated',
    act: { icon: 'ui:lock-open', open: 'Many animals are kept indoors here. Stay on the public road: you can free one from there (in the game).', done: 'You freed an animal here (in the game).', claimed: 'One of them is free!' },
  },
  // --- symbolic rescue scenes (SCENES below): kinds of places, never a real business or person ---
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
  // --- stops: tap Visit for XP + items, then they cool down (Pokéstop-style) ---
  sanctuary: { label: 'Sanctuary', icon: 'ui:heart', alignment: 'good', stop: true, nature: true, xp: 40, drops: { film: [3, 5], film800: [0, 2], film3200: [0, 1], meal: [2, 3], pollen: [40, 80] }, color: '#d98088', asset: 'heart', scale: 1.4, landmark: true, rescue: 'sanctuary' }, // shelters, reserves, national parks, bird hides; rescue: one patient a day
  vegan: { label: 'Vegan', icon: 'art:sprout', alignment: 'good', stop: true, xp: 20, drops: { meal: [2, 4], film: [1, 2] }, color: '#a3b055', asset: 'sprout', scale: 1 }, // fully vegan places only (diet:vegan=only)
  forest: { label: 'Forest', icon: 'art:conifer', alignment: 'good', stop: true, nature: true, xp: 25, drops: { film: [1, 3], film800: [0, 1], pollen: [20, 60] }, color: '#4f7d4b', asset: 'pine', scale: 1 },
  green: { label: 'Park & garden', icon: 'art:tree', alignment: 'good', stop: true, nature: true, xp: 20, drops: { film: [1, 3], film800: [0, 1], pollen: [20, 60] }, color: '#7ba656', asset: 'tree', scale: 1 }, // parks, gardens, allotments, dog parks, picnic spots
  water: { label: 'Water', icon: 'ui:waves', alignment: 'good', stop: true, nature: true, xp: 20, drops: { film: [1, 3], pollen: [20, 60] }, color: '#5a93b5', asset: 'pond', scale: 1 }, // springs, waterfalls, named ponds and lakes
  wild: { label: 'Wild place', icon: 'ui:mountain', alignment: 'good', stop: true, nature: true, xp: 30, drops: { film: [3, 5], film800: [0, 2], film3200: [0, 1], pollen: [20, 60] }, color: '#b08d57', asset: 'peak', scale: 1 }, // peaks, caves, beaches, cliffs, notable trees, viewpoints
  fountain: { label: 'Drinking water', icon: 'ui:droplets', alignment: 'neutral', stop: true, xp: 5, drops: { film: [1, 2] }, color: '#74b0b8', asset: 'fountain', scale: 0.8 },
};

export const GAME = {
  // A stop can be visited again after this long. It fades from VISITED back to its own colour meanwhile.
  VISIT_COOLDOWN_MS: 10 * 60 * 1000,
};

// Symbolic rescue scenes (core/places/scenes.js; owner, Dec 2026): animals need help everywhere, but real
// captive places are rare and real businesses stay out of the game. So every ~500 m there is a seeded scene
// that fits the land (a snare in the woods, a net by the water, a shed between the fields, a truck in
// town), the same for everyone, and a new one somewhere else in the same cell every few hours.
export const SCENES = {
  LABEL: 'Symbolic scene',
  NOTE: 'A symbol for places like this everywhere, not for anything at this spot.',
  CELL_M: 500, // one scene per cell: about 3 within 500 m of you
  SLOT_MIN: 180, // each cell gets a new scene every 3 hours (staggered per cell)
  RADIUS_M: 2200, // out to the horizon
  TRIES: 6, // candidate spots per cell and slot: the first one on open land wins
  SHORE_PROBE_M: 60, // water this close to a spot makes it a shore
  // Biome under the spot → the kind of land → which scenes fit there, by weight. Not listed (water) = no scene.
  LAND: { forest: 'wild', mountain: 'wild', park: 'green', meadow: 'green', farmland: 'farm', wetland: 'shore', beach: 'shore', urban: 'town' },
  KINDS: {
    wild: { snare: 3, birdtrap: 2 },
    green: { birdtrap: 3, snare: 1, truck: 1 },
    farm: { shed: 3, truck: 2, snare: 1 },
    shore: { ghostnet: 4, birdtrap: 1 },
    town: { truck: 3, fastfood: 3, pettrade: 2, fishcounter: 2, fur: 2, lab: 1 },
  },
};

// Factory farms (core/places/farms.js): the verified sites of the Animal Farming Atlas, as positions and a type only
// (no names; built by tools/build_geospotter_farms.py in the portfolio). One animal per farm, once.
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
  // The world is split into fixed grid cells; each cell is fetched once and cached.
  CELL_SIZE_DEG: 0.01, // ≈ 1.1 km north–south, ~0.7 km east–west at 50° latitude
  LOAD_RADIUS_M: 500, // make sure all cells within this distance are loaded (grows with the draw radius, up to MAX_LOAD_RADIUS_M)
  MAX_LOAD_RADIUS_M: 1000, // bigger areas make Overpass queries slow and likely to fail
  KEEP_RADIUS_M: 2600, // drop POIs farther than this from the player (memory)
  // Defaults for the debug panel's "Objects" sliders (it remembers your changes):
  RENDER_RADIUS_M: 2400, // draw places and wildlife within this distance (the map data is loaded this far too)…
  LANDMARK_RADIUS_M: 2400, // …but landmarks (rescue places) from this far, on top of the limit below
  MAX_RENDERED: 3000, // …and at most this many: places nearest first (at least half the budget), then wildlife (RENDER has their level of detail)
  CACHE_TTL_MS: 7 * 24 * 3600 * 1000, // OSM data changes slowly
  FALLBACK_TTL_MS: 3600 * 1000, // Wikipedia-only cells are retried with Overpass after 1 h
  MAX_CACHED_CELLS: 80, // localStorage budget (≈30–60 KB per busy city cell)

  // Overpass (OpenStreetMap). The one that answered last time goes first, then the rest in order;
  // the next one is used on 429/5xx/timeout or a web page instead of data. Both are public,
  // key-less, CORS-enabled and welcome use in any project (OSM wiki "Overpass API", checked
  // Dec 2026). The main instance (overpass-api.de) is left out: its policy discourages apps that
  // only show OSM data. maps.vk.com is the former maps.mail.ru.
  OVERPASS_ENDPOINTS: [
    'https://overpass.private.coffee/api/interpreter',
    'https://maps.vk.com/osm/tools/overpass/api/interpreter',
  ],
  OVERPASS_SERVER_TIMEOUT_S: 25,
  // Server time limit + up to ~15 s waiting for a free slot on busy public servers + transfer.
  OVERPASS_CLIENT_TIMEOUT_MS: 55000,
  OVERPASS_MAX_RESULTS: 600, // per request, at least…
  OVERPASS_MAX_RESULTS_PER_CELL: 200, // …or this much per grid cell in the request
  // If Overpass hasn't answered after this long, show Wikipedia results meanwhile.
  INTERIM_AFTER_MS: 4000,
  // Back-off after Overpass fails on every endpoint (doubles each time, capped).
  RETRY_BASE_MS: 15000,
  RETRY_MAX_MS: 5 * 60 * 1000,

  WIKIPEDIA_LANG: 'en',
  // Wikimedia asks API clients to identify themselves. Browsers can't set
  // User-Agent, so this goes in the Api-User-Agent header. Adding your site URL
  // or a contact address is good etiquette.
  WIKIPEDIA_API_USER_AGENT: 'GeoSpotter/0.1 (browser game prototype)',
};

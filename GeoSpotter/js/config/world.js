// Where you are, and what it is like there: GPS and the demo walk, biomes, what the map says about a spot, the weather.

export const GEO = {
  HIGH_ACCURACY: true,
  TIMEOUT_MS: 20000, // for watchPosition
  MAXIMUM_AGE_MS: 3000,
  FIRST_FIX_GRACE_MS: 25000, // without a first fix after this long: the "can't find you" screen
  WEAK_M: 30, // a position this far off gets a warning
  MAX_ACCEPTED_ACCURACY_M: 120, // once there's a decent fix, worse ones are ignored (cell-tower jumps)
  ACCEL_NOISE_MPS2: 0.3, // how fast you can speed up or turn: lower is smoother, 0.5–1 follows sharp turns sooner (core/world/position-filter.js)
  PREDICT_MAX_S: 2, // between two fixes you walk on for at most this long
  MIN_SPEED_FOR_COURSE_MPS: 0.8, // slower than this the direction GPS gives is noise
};

// The loading card stays until everything around you stands there, within these limits.
export const LOADING = { MIN_MS: 700, MAX_MS: 7000 };

export const SIM = {
  WALK_SPEED_MPS: 1.4,
  RUN_SPEED_MPS: 6, // hold Shift
  DEFAULT_POSITION: { lat: 51.50805, lng: -0.12806 }, // Trafalgar Square, London
  // "Go to" in the debug panel.
  PRESETS: [
    { name: 'London · Regent’s Park & Zoo', lat: 51.5353, lng: -0.1534 },
    { name: 'London · Trafalgar Square', lat: 51.50805, lng: -0.12806 },
    { name: 'Paris · Eiffel Tower', lat: 48.8584, lng: 2.2945 },
    { name: 'Paris · Jardin des Plantes (ménagerie)', lat: 48.844, lng: 2.359 },
    { name: 'Amsterdam · Artis Zoo', lat: 52.3661, lng: 4.9166 },
    { name: 'Antwerp · Zoo & Centraal', lat: 51.2166, lng: 4.4247 },
    { name: 'Berlin · Tiergarten & Zoo', lat: 52.5079, lng: 13.3377 },
    { name: 'Barcelona · Ciutadella & Zoo', lat: 41.3868, lng: 2.1891 },
    { name: 'New York · Central Park Zoo', lat: 40.7678, lng: -73.9718 },
    { name: 'San Diego · Balboa Park & Zoo', lat: 32.7353, lng: -117.149 },
    { name: 'Umbria · two factory farms', lat: 43.0415, lng: 12.506 },
  ],
  // The debug panel's search. Nominatim's policy: one request a second at most, never as you type, never automatic.
  GEOCODER_URL: 'https://nominatim.openstreetmap.org/search',
};

// The kinds of land, read from the map (MAP_CLASSES). Species name them by these ids.
export const BIOMES = {
  forest: { label: 'Forest', icon: 'ui:trees' },
  park: { label: 'Park', icon: 'art:tree' },
  meadow: { label: 'Meadow', icon: 'ui:flower-2' },
  wetland: { label: 'Wetland', icon: 'ui:droplets' },
  water: { label: 'Water', icon: 'ui:waves' },
  beach: { label: 'Beach', icon: 'art:shell' },
  farmland: { label: 'Farmland', icon: 'art:grass' },
  mountain: { label: 'Mountain', icon: 'ui:mountain' },
  urban: { label: 'Town', icon: 'ui:building-2' },
};

const SHEDS = ['cowshed', 'sty'];

// What the map's own classes mean in the game: OpenStreetMap's tags, and the classes of the tiles (OpenMapTiles). The seeded world depends on them.
export const MAP_CLASSES = {
  // Which features are places: [tag, its values, the kind of place, and what else it needs to be asked for (Overpass QL)].
  // The first line that fits decides. No value is in two kinds.
  TAGS: [
    // bad for animals
    ['attraction', ['animal'], 'captivity'], // an enclosure inside a zoo
    ['tourism', ['zoo', 'aquarium'], 'captivity'],
    ['industrial', ['slaughterhouse'], 'exploitation'],
    ['amenity', ['hunting_stand'], 'exploitation'],
    ['building', SHEDS, 'exploitation'],
    ['landuse', ['aquaculture'], 'exploitation'],
    // good for animals
    ['amenity', ['animal_shelter'], 'sanctuary'],
    ['leisure', ['nature_reserve', 'bird_hide'], 'sanctuary'],
    ['boundary', ['national_park'], 'sanctuary'],
    ['diet:vegan', ['only'], 'vegan'], // fully vegan; "yes" only means there's something vegan on the menu
    // nature
    ['landuse', ['forest'], 'forest', '[name]'],
    ['natural', ['wood'], 'forest', '[name]'],
    ['leisure', ['park', 'garden'], 'green', '[name]'],
    ['leisure', ['dog_park'], 'green'],
    ['landuse', ['allotments'], 'green', '[name]'],
    ['tourism', ['picnic_site'], 'green'],
    ['natural', ['spring', 'waterfall'], 'water'],
    ['natural', ['water'], 'water', '[water~"^(pond|lake|reflecting_pool|oxbow)$"][name]'],
    ['amenity', ['fountain', 'drinking_water'], 'fountain'],
    ['natural', ['peak', 'cave_entrance', 'beach', 'cliff', 'dune', 'rock', 'stone'], 'wild', '[name]'],
    ['natural', ['tree'], 'wild', '[name]'],
    ['natural', ['tree'], 'wild', '[denotation=natural_monument]'],
    ['tourism', ['viewpoint'], 'wild'],
  ],
  SHEDS, // farm buildings: one may belong to a verified farm (core/places/places.js withoutFarmSheds)
  NAMELESS: ['exploitation'], // kinds that are called what they are, never by their own name: that's a company's
  // The `poi` layer of the map's tiles has a feature's value but not its tag. The ones that count there…
  TILE_VALUES: [
    'zoo', 'aquarium', 'slaughterhouse', 'hunting_stand', 'animal_shelter', 'nature_reserve', 'bird_hide', 'park', 'garden', 'dog_park', 'picnic_site',
    'spring', 'waterfall', 'fountain', 'drinking_water', 'viewpoint', 'peak', 'cave_entrance', 'beach',
  ],
  // …and which of those only count when they have a name, or every back garden would be a place.
  NEED_A_NAME: ['park', 'garden', 'nature_reserve', 'peak', 'beach'],
  // What an unnamed place is called, where its value alone doesn't say it well ("drinking_water" → "Drinking water" does).
  NAMES: { sty: 'Pig shed', cowshed: 'Cow shed', aquaculture: 'Fish farm', animal: 'Animal enclosure', only: 'Vegan place', wood: 'Woods', picnic_site: 'Picnic spot', cave_entrance: 'Cave' },
  // Wikipedia only gives a title: which kind of place it is about, by what its name ends with (the first that fits).
  TITLES: {
    captivity: ['zoo', 'zoological garden', 'zoological gardens', 'zoological park', 'safari park', 'aquarium', 'dolphinarium', 'menagerie'],
    sanctuary: ['national park', 'nature reserve', 'wildlife refuge', 'wildlife reserve', 'wildlife sanctuary', 'animal sanctuary', 'bird sanctuary'],
    forest: ['forest', 'wood', 'woods'],
    green: ['park', 'garden', 'gardens', 'heath', 'common', 'arboretum'],
    water: ['lake', 'pond', 'lagoon', 'waterfall', 'falls', 'spring', 'springs', 'river', 'brook'],
    wild: ['mountain', 'hill', 'hills', 'peak', 'cave', 'caves', 'beach', 'dune', 'dunes', 'cliff', 'cliffs', 'gorge', 'valley'],
  },
  // What covers the land (landcover class) → biome; grass is a park where its subclass is one of PARK_GRASS.
  COVER: { wetland: 'wetland', wood: 'forest', sand: 'beach', rock: 'mountain', ice: 'mountain', farmland: 'farmland', grass: 'meadow' },
  PARK_GRASS: ['park', 'garden', 'recreation_ground', 'village_green', 'golf_course', 'allotments', 'cemetery', 'grave_yard'],
  // What it's used for (landuse class) → biome, where nothing covers it. null: nothing lives wild there, whatever covers it. Not here:…
  USE: {
    zoo: null,
    cemetery: 'park', park: 'park', pitch: 'park', playground: 'park',
    residential: 'urban', commercial: 'urban', industrial: 'urban', retail: 'urban', railway: 'urban', garages: 'urban', military: 'urban', school: 'urban',
    university: 'urban', college: 'urban', kindergarten: 'urban', hospital: 'urban', library: 'urban', bus_station: 'urban', quarry: 'urban', stadium: 'urban',
    theme_park: 'urban', construction: 'urban',
  },
  ONLY_NAMES: ['suburb', 'quarter', 'neighbourhood'], // …these, which don't say what's there
};

// Where nothing may stand: in water, and where you can't or shouldn't go (core/world/open-land.js).
export const OPEN_LAND = {
  // Areas on the map (OpenMapTiles landuse classes; every airfield is closed too).
  CLOSED_LAND: ['military', 'prison', 'railway', 'quarry', 'landfill', 'dam', 'school', 'kindergarten', 'hospital'],
  CLOSED_WATER: ['swimming_pool'], // water that isn't nature (water classes)
  // What the map only has as a point: this many metres around it.
  CLOSED_AROUND_M: { prison: 200, police: 40, courthouse: 50, townhall: 40, government: 40, diplomatic: 30, fire_station: 30 },
  // Lines above ground: this many metres on both sides.
  CLOSED_BESIDE_M: { motorway: 20, trunk: 12, rail: 10, narrow_gauge: 10, light_rail: 10, subway: 10 }, // no trams: they run in the street
  // Kinds of places that stay where they are, whatever is around them.
  ALWAYS_OPEN: ['vegan', 'farm', 'captivity', 'sanctuary'],
  BANK_SEARCH_M: 400, // a place in water moves to the nearest bank this close (else it isn't shown)
  BANK_STEP_M: 10,
  BANK_ROOM_M: [50, 8], // land this far behind the bank too: first a wide one, then any
};

// What an area is called (core/world/areas.js): the nearest label of these kinds on the map, and the nearest city around it.
export const AREAS = {
  KINDS: ['city', 'town', 'village', 'suburb', 'quarter', 'hamlet'],
  MAX_M: 6000,
  CITY_MAX_M: 25000,
  ZOOM: 12, // the tiles its labels are read from…
  READ_M: 2000, // …as far as this around you
  CITY_ZOOM: 10,
};

// White ground follows the weather, not the calendar: snow when it snows or up to SNOW_BELOW_C, frost up to FROST_BELOW_C.
export const WORLD = {
  SNOW_BELOW_C: 0,
  FROST_BELOW_C: 5,
};

// The weather now, from Open-Meteo (https://open-meteo.com): no key, free for non-commercial use (10,000 calls a day), data CC BY 4.0. The game works without.
export const WEATHER = {
  URL: 'https://api.open-meteo.com/v1/forecast',
  CELL_DEG: 0.1, // we only send a position this coarse (about 10 km)…
  KEEP_MS: 30 * 60 * 1000, // …and keep the answer this long, so a walk costs a handful of calls at most
  OLD_MS: 90 * 60 * 1000, // without a new answer, the last one still says something for so long
  TIMEOUT_MS: 10000,
  RETRY_MS: 60 * 1000, // after a failure
};

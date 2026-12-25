// =============================================================================
// GeoSpotter configuration: every tunable lives here, grouped by feature.
// Nothing in this file is secret: the prototype uses only key-less services.
//
// Sections (in order):
//   1. Map, camera and 3D look   MAP, CAMERA, TERRAIN, RENDER, PLAYER, COLORS
//   2. Location                  GEO, SIM
//   3. Places                    PROXIMITY, POI_KINDS, MAP_CLASSES, OPEN_LAND, AREAS, SCENES, FARMS, POI, WEATHER, GAME
//   4. The living world          BIOMES, WORLD, GROUPS, RARITY, SPAWNS, SKINS, SIZES
//   5. The photo game            SNAP
//   6. Items and levels          ITEMS, LEVEL_GIFTS
//   7. Animals that come out     CLEAR (an area you finished), BLOOM (your pollen)
//   8. Movement rewards          MOVEMENT (walks, buddy, care)
//   9. Film                      FILM (the strip in the collection), ROLLS (lost rolls)
//  10. Debug                     DEBUG
// =============================================================================

// Shapes of animals that end up in the same kind of trouble (POI_KINDS[k].wildlife.art below).
const ON_FOOT = [
  'fox', 'wolf', 'cat', 'lynx', 'leopard', 'lion', 'tiger', 'bear', 'badger', 'raccoon', 'skunk', 'hedgehog', 'armadillo', 'anteater', 'meerkat', 'rabbit', 'rodent', 'kangaroo',
  'deer', 'stag', 'moose', 'antelope', 'goat', 'llama', 'boar', 'bison', 'horse', 'zebra', 'giraffe', 'elephant', 'rhino', 'monkey', 'ape',
];
const PERCHING = ['songbird', 'cardinal', 'crow', 'swallow', 'kingfisher', 'parrot', 'cockatoo', 'toucan', 'hen', 'peafowl', 'hummingbird'];
const ON_THE_SHORE = ['waterbird', 'duck', 'heron', 'wader', 'rail', 'gull', 'penguin', 'puffin', 'cormorant', 'pelican', 'flamingo'];

export const CONFIG = {
  // ---------------------------------------------------------------------------
  // Map, camera and 3D look
  // ---------------------------------------------------------------------------
  MAP: {
    // OpenFreeMap: free, no API key, no request limits (https://openfreemap.org).
    // Vector tiles use the OpenMapTiles schema; the style in render/map-style.js
    // is our own, so we can make it look like a game instead of a road map.
    TILEJSON_URL: 'https://tiles.openfreemap.org/planet',
    GLYPHS_URL: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    SHOW_STREET_NAMES: false, // Pokémon GO-like maps have no labels; flip for orientation
    // Pokémon GO-style camera: pinch/scroll moves the camera along ONE curve that couples
    // zoom and tilt. Zoomed in, the camera drops low behind you and tilts up until the
    // horizon and sky show; zoomed out it rises and tilts toward straight down. Unlike
    // Pokémon GO it keeps going to a bird's-eye view, to plan a walk.
    START_ZOOM: 17.1, // 25 % further back than the old 17.4 (log2(1.25) ≈ 0.32 zoom levels)
    MIN_ZOOM: 13.2, // bird's-eye: a few kilometres across
    MAX_ZOOM: 19.2,
    // [zoom, tilt in degrees from straight down], eased between the stops.
    // Tilt starts early (Pokémon GO is already well tilted at its farthest zoom) and reaches the
    // horizon at zoom 18; above that only the distance changes. (Dec 2026: 25 % faster than the
    // old curve, whose stops sat at 14.2 / 15.2 / 16.2 / 17.2 / 18.3 / 19.2.)
    PITCH_CURVE: [[13.2, 0], [14.0, 26], [14.8, 45], [15.6, 57], [16.4, 64], [17.3, 72], [18.0, 79]],
    // The player sits this far below the screen centre (fraction of the viewport height)
    // when the camera is tilted; it slides to the centre as the view turns top-down.
    PLAYER_SCREEN_OFFSET: 0.15,
    // Objects grow when you zoom out below this zoom, so they stay visible from the sky
    // (×2 per zoom level × this factor, capped).
    OBJECT_ZOOM_REF: 16.4,
    OBJECT_ZOOM_GROWTH: 0.75,
    OBJECT_ZOOM_MAX_SCALE: 7,
    MAX_PIXEL_RATIO: 2, // caps GPU load on high-DPI phones
  },

  CAMERA: {
    // Drag spins the world like a turntable around the player: the ground under your finger
    // follows it (Pokémon GO). Set DRAG_ROTATE_SIGN to -1 to invert.
    DRAG_ROTATE_SIGN: 1,
    DRAG_ROTATE_DEG_PER_PX: 0.3, // only used right next to the player, where angles are noisy
    // Sensitivity multipliers (also sliders in the debug panel; your choice is remembered).
    DRAG_SENSITIVITY: 1, // 1 = the world turns exactly as far as your finger travels around you
    ZOOM_SENSITIVITY: 1, // pinch / scroll / trackpad zoom speed
    SPIN_FRICTION: 4.5, // a flick keeps spinning; higher = stops sooner (per second)
    MAX_SPIN_DEG_PER_S: 300,
    KEY_ROTATE_DEG_PER_S: 90, // Q / E on desktop
    ZOOM_SHARPNESS: 10, // how fast scroll-wheel zoom eases in (per second)
    // Zooming with one finger (core/tap-zoom.js): tap, tap again within MS and APART_PX, hold, and slide down (closer) or up (further).
    // LEVEL_PX is one zoom level (MapLibre's own takes 128: here the whole way out has to fit under one thumb); a double tap that doesn't
    // slide is one STEP closer.
    TAP_ZOOM: { MS: 300, APART_PX: 40, SLIDE_PX: 4, LEVEL_PX: 96, STEP: 1 },
    // Off: the compass only turns your character, never the camera. Debug option to turn it on.
    ROTATE_WITH_HEADING: false,
    HEADING_SMOOTH_TIME_S: 0.6,
    HEADING_RESUME_MS: 4000, // after you rotate by hand, heading-follow waits this long
    // GPS display smoothing (spring time, seconds): the avatar and the locked camera follow
    // where the filter predicts you are. Standing still, GPS drift is pure noise, so the
    // spring gets softer; walking, it tightens so the avatar doesn't lag behind.
    FOLLOW_SMOOTH_TIME_S: 1.0,
    REST_SMOOTH_TIME_S: 2.5,
    // The camera orbits the player's own ground height (smoothed), not whatever terrain
    // happens to be under the screen centre, so slopes don't make the view bob.
    ELEVATION_SHARPNESS: 3,
  },

  // Gentle relief from a free elevation model (Mapterhorn: no key, no rate limit,
  // commercial use OK — https://mapterhorn.com/faq). Toggle it in the debug panel.
  TERRAIN: {
    ENABLED: true,
    DEM_TILEJSON_URL: 'https://tiles.mapterhorn.com/tilejson.json',
    // Finest elevation tiles to fetch. z12 (~12 m per pixel) is plenty for gentle relief and exists everywhere on
    // land; finer ones only in some countries (elsewhere every request is a 404). One tile covers a whole
    // neighbourhood, so the heights around you stay loaded.
    DEM_MAX_ZOOM: 12,
    EXAGGERATION: 1.3, // 1 = real heights. Keep it low: this is texture, not a mountain sim
    HILLSHADE: true, // soft shading on slopes, visible even when heights are small
    HILLSHADE_EXAGGERATION: 0.25,
  },

  RENDER: {
    // Location games exaggerate object size so things read from a tilted camera.
    // Multiplies every POI and the avatar (on top of their own `scale`).
    WORLD_SCALE: 2.4,
    // Level of detail: core/render-set.js decides, both apps draw it the same way.
    //   full  – everything in reach, roaming animals and the nearest things within FULL_M, up to FULL_MAX:
    //           the whole model with its moving parts and effects (a few draw calls each)
    //   model – everything else up to MODEL_M: the same model in one piece with fewer triangles, still
    //           moving a little (one draw call for all of a kind), so what you see is what is there
    //   low   – beyond that, out to the horizon: the same again, in as few triangles as it takes to recognise it,
    //           without its ring, shadow and gem
    FULL_M: 130,
    FULL_MAX: 32,
    FULL_HYSTERESIS_M: 15, // switch at ± this, so nothing flickers at the edge
    MODEL_M: 600,
    MODEL_HYSTERESIS_M: 25,
    MODEL_DETAIL: 0.55, // share of the full model's roundness (segments)
    LOW_DETAIL: 0.3,
    LOW_MIN_PART: 0.16, // …and parts smaller than this share of the model's height are left out
    // Far models grow with (distance / FULL_M)^MODEL_GROWTH, up to MODEL_MAX_GROWTH, so you can still
    // tell what they are.
    MODEL_GROWTH: 0.3,
    MODEL_MAX_GROWTH: 2.4,
    // Zooming out makes everything grow (MAP.OBJECT_ZOOM_…), but these only take this share of it, or they'd cover the map: animals
    // you don't recognise yet, and rescue places without a beam of their own (most enclosures of a zoo).
    QUIET_GROWTH: 0.4,
    BEAM_SPACING_M: 90, // rescue places closer together than this share one light beam
    // Further away than this an animal is only a dark shape: you find out who it is by walking there (owner, Dec 2026). The same as
    // your reach, so it shows itself at the moment you can do something. Plants, trees and fungi always show.
    KNOW_M: 100,
    // Frames per second: smooth while the view moves or something happens, calmer otherwise (battery, heat).
    MAX_FPS: 60,
    CALM_FPS: 30,
  },

  // Player avatar.
  PLAYER: {
    scale: 1.5, // relative to WORLD_SCALE; a bit larger than POIs so you never lose yourself
    bodyColor: '#ff5a5f',
  },

  COLORS: {
    POI_NEAR: '#ffcf33', // material colour of a POI while the player is in range (gold = "you can act")
    POI_NEAR_EMISSIVE: '#6b4a00', // extra glow while in range
    POI_DONE: '#b9c3c9', // ring colour once liberated
    POI_VISITED: '#b9a6ff', // a stop just after a visit (fades back to its own colour)
    HIDDEN: '#4b545c', // an animal too far away to tell what it is (RENDER.KNOW_M): a dark shape…
    HIDDEN_RING: '#838c92', // …with a grey ring, however rare it is
    PLAYER_RANGE_RING: '#ffffff', // ring on the ground showing the proximity radius
    ACCURACY_CIRCLE: '#2f7df6', // GPS accuracy disc
  },

  // ---------------------------------------------------------------------------
  // Location (GPS and demo mode)
  // ---------------------------------------------------------------------------
  GEO: {
    HIGH_ACCURACY: true,
    TIMEOUT_MS: 20000, // per-fix timeout passed to watchPosition
    MAXIMUM_AGE_MS: 3000,
    // How long to wait for the very first fix before showing the "can't find you" screen.
    FIRST_FIX_GRACE_MS: 25000,
    // Fixes worse than this are ignored once we have a decent one (cell-tower jumps).
    MAX_ACCEPTED_ACCURACY_M: 120,
    // Kalman filter (position + velocity): how hard we believe the player can speed up
    // or turn, in m/s². Lower = smoother but slower to follow a turn.
    // 0.3 measured smoothest on simulated walks; 0.5–1 follows sharp turns sooner.
    ACCEL_NOISE_MPS2: 0.3,
    // Between fixes (≈1 per second) the avatar keeps moving along the estimated velocity,
    // for at most this long, so walking looks continuous instead of stop-start.
    PREDICT_MAX_S: 2,
    // Below this speed GPS "course" is noise, so we don't rotate the avatar with it.
    MIN_SPEED_FOR_COURSE_MPS: 0.8,
  },

  // The loading card before the first look at the map: until everything around you stands there, within these limits
  // (on a slow connection you start playing and the rest fills in).
  LOADING: { MIN_MS: 700, MAX_MS: 7000 },

  SIM: {
    WALK_SPEED_MPS: 1.4,
    RUN_SPEED_MPS: 6, // hold Shift
    // Default start when there's no ?lat=&lng= in the URL and no last-known position.
    DEFAULT_POSITION: { lat: 51.50805, lng: -0.12806 }, // Trafalgar Square, London
    // "Go to" presets in the debug panel: dense areas with captivity sites and green space.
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
    // Place search in the debug panel (OSM Nominatim: no key; max 1 request/s,
    // search on submit only — never search-as-you-type).
    GEOCODER_URL: 'https://nominatim.openstreetmap.org/search',
  },

  // ---------------------------------------------------------------------------
  // Places: reach, kinds, loading, stop cooldown
  // ---------------------------------------------------------------------------
  PROXIMITY: {
    RADIUS_M: 100, // a POI becomes "near" (in reach) when the player is within this geodesic distance (owner, Dec 2026)
    // A POI stops being "near" only beyond RADIUS_M + HYSTERESIS_M, so GPS jitter
    // around the edge doesn't make it flicker on and off.
    HYSTERESIS_M: 4,
  },

  // Place "kinds": real nature and animal places from OpenStreetMap, each with its own
  // procedural 3D asset and colour family. Businesses, buildings and monuments are left
  // out on purpose (the game is about nature). Which features of the map they are: MAP_CLASSES below.
  //   alignment 'bad'     – animals are exploited here; walk up and tap `action` for XP (once)
  //   alignment 'good'    – good for animals or nature; stop: true = an explicit Visit pays XP + drops, then a cooldown
  //   alignment 'neutral' – a small stop (drinking water: little XP, a film or two)
  //   icon                – the icon in the in-reach pill, the place card and its stamp
  //   landmark            – a big structure with a light beacon, drawn from far away (POI.LANDMARK_RADIUS_M):
  //                         where animals can be rescued. Like gyms in Pokémon GO.
  //   drops, daily        – what it gives: every time, and with the first of its kind each day (core/rescue.js dropsHere)
  //   rescue              – where a patient comes from: 'liberated' (until you liberate it) or 'sanctuary' (one a day)
  //   animals, wildlife   – who waits there: farm animals by catalogue id, and/or wild animals of these shapes (`art`)
  //                         and biomes. Neither = any wild animal of the region that can be a patient (core/rescue.js)
  //   reachM              – reach from further away than PROXIMITY.RADIUS_M (a farm: from the public road)
  //   symbolic            – a seeded scene that stands for a kind of place (SCENES below), not for anything at that
  //                         spot: it says so, has an orange beam and never gets a passport stamp
  // Colour families: red/brown = exploitation, pink = animals, lime = vegan,
  // greens = vegetation, blues = water, ochre = wild/geology.
  POI_KINDS: {
    // --- bad for animals: an action, once ---
    // act: what the place card says about it: before (open), after (done), and the moment it happens (claimed). icon: its
    // picture from then on, an open lock.
    captivity: {
      label: 'Captivity', icon: 'ui:lock', alignment: 'bad', action: 'Liberate', xp: 50, drops: { meal: [1, 2] },
      daily: { roll: [1, 1] }, // film instead of cages: that's how you see animals from far away
      color: '#e0483e', asset: 'cage', scale: 1.5, landmark: true,
      rescue: 'liberated', // an animal waits here until you liberate it (the same one for everyone)
      act: { icon: 'ui:lock-open', open: 'Animals are held here.', done: 'You opened the gate here. The animals are free (in the game).', claimed: 'The gate is open!' },
    },
    exploitation: {
      label: 'Exploitation', icon: 'ui:eye', alignment: 'bad', action: 'Bear witness', xp: 30, drops: { film: [1, 2] }, color: '#8d6e63', asset: 'barn', scale: 1,
      act: { icon: 'ui:eye', open: 'Animals suffer here. Look, and remember.', done: 'You bore witness here.', claimed: 'Seen and remembered.' },
    },
    // Factory farms from the Animal Farming Atlas (FARMS below): real, verified sites, shown without a name. The
    // animals who wait there follow from the farm's type. You reach one from the public road: nobody has to go in.
    farm: {
      label: 'Factory farm', icon: 'ui:farm', alignment: 'bad', action: 'Liberate', xp: 60, drops: { meal: [1, 2] }, color: '#c93a30', asset: 'farm', scale: 1.5, landmark: true, reachM: 250,
      rescue: 'liberated',
      act: { icon: 'ui:lock-open', open: 'Many animals are kept indoors here. Stay on the public road: you can free one from there (in the game).', done: 'You freed an animal here (in the game).', claimed: 'One of them is free!' },
    },
    // --- symbolic rescue scenes (SCENES below): kinds of places, never a real business or person ---
    snare: {
      label: 'Wire snare', icon: 'ui:snare', alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#f0743a', asset: 'snare', scale: 1.2, landmark: true, symbolic: true,
      rescue: 'liberated', wildlife: { art: ON_FOOT, biomes: ['forest', 'mountain', 'meadow', 'farmland'] },
      act: { icon: 'ui:lock-open', open: 'A wire loop, set to catch whoever walks through.', done: 'You opened this snare.', claimed: 'The snare is open!' },
    },
    birdtrap: {
      label: 'Bird trap', icon: 'ui:birdtrap', alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#f0743a', asset: 'birdtrap', scale: 1.2, landmark: true, symbolic: true,
      rescue: 'liberated', wildlife: { art: PERCHING, biomes: ['forest', 'park', 'meadow', 'farmland', 'mountain'] },
      act: { icon: 'ui:lock-open', open: 'A trap for wild songbirds.', done: 'You opened this trap.', claimed: 'The door is open!' },
    },
    ghostnet: {
      label: 'Ghost net', icon: 'ui:net', alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#f0743a', asset: 'ghostnet', scale: 1.2, landmark: true, symbolic: true,
      rescue: 'liberated', wildlife: { art: ['otter', 'beaver', 'platypus', 'seal', 'dolphin', 'fox', 'wolf', 'cat', 'tiger', 'raccoon', 'reptile', 'turtle', 'crocodile', ...ON_THE_SHORE], biomes: ['water', 'wetland', 'beach'] },
      act: { icon: 'ui:lock-open', open: 'A lost fishing net that still catches animals.', done: 'You cleared this net.', claimed: 'Cut loose!' },
    },
    shed: {
      label: 'Closed shed', icon: 'ui:farm', alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#f0743a', asset: 'shed', scale: 1.2, landmark: true, symbolic: true,
      rescue: 'liberated', animals: ['broiler-chicken', 'dairy-cow', 'domestic-duck', 'domestic-turkey', 'laying-hen', 'pig'],
      act: { icon: 'ui:lock-open', open: 'A long shed without windows: nobody sees who lives inside.', done: 'You opened this shed.', claimed: 'The door is open!' },
    },
    truck: {
      label: 'Livestock truck', icon: 'ui:truck', alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#f0743a', asset: 'truck', scale: 1.2, landmark: true, symbolic: true,
      rescue: 'liberated', animals: ['broiler-chicken', 'dairy-cow', 'goat', 'laying-hen', 'pig', 'sheep'],
      act: { icon: 'ui:lock-open', open: 'Animals on a long, crowded journey.', done: 'You stopped this truck.', claimed: 'The truck has stopped!' },
    },
    pettrade: {
      label: 'Pet trade', icon: 'ui:birdtrap', alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#f0743a', asset: 'pettrade', scale: 1.2, landmark: true, symbolic: true,
      rescue: 'liberated', animals: ['domestic-rabbit'], wildlife: { art: ['reptile', 'turtle', 'snake', 'chameleon', 'monkey', 'sloth', ...PERCHING], biomes: ['forest', 'park', 'meadow', 'wetland'] },
      act: { icon: 'ui:lock-open', open: 'Animals sold like things, in small cages.', done: 'You opened a cage here.', claimed: 'The cage is open!' },
    },
    fastfood: {
      label: 'Fast food', icon: 'ui:burger', alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#f0743a', asset: 'fastfood', scale: 1.2, landmark: true, symbolic: true,
      rescue: 'liberated', animals: ['broiler-chicken', 'dairy-cow', 'pig'],
      act: { icon: 'ui:lock-open', open: 'Fast meals come from animals with short lives.', done: 'You took one off the menu here.', claimed: 'Off the menu!' },
    },
    fishcounter: {
      label: 'Fish counter', icon: 'art:fish', alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#f0743a', asset: 'fishcounter', scale: 1.2, landmark: true, symbolic: true,
      rescue: 'liberated', animals: ['farmed-carp'],
      act: { icon: 'ui:lock-open', open: 'Fish feel pain too.', done: 'You saved a fish here.', claimed: 'Back to the water!' },
    },
    fur: {
      label: 'Fur and leather', icon: 'ui:coat', alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#f0743a', asset: 'fur', scale: 1.2, landmark: true, symbolic: true,
      rescue: 'liberated', animals: ['dairy-cow', 'domestic-rabbit', 'farmed-mink', 'sheep'],
      act: { icon: 'ui:lock-open', open: 'This coat was someone.', done: 'You freed an animal here.', claimed: 'Free!' },
    },
    lab: {
      label: 'Animal testing', icon: 'ui:flask', alignment: 'bad', action: 'Rescue', xp: 30, drops: { meal: [1, 2] }, color: '#f0743a', asset: 'lab', scale: 1.2, landmark: true, symbolic: true,
      rescue: 'liberated', animals: ['domestic-rabbit'],
      act: { icon: 'ui:lock-open', open: 'Animals wait in cages for the next test.', done: 'You opened a cage here.', claimed: 'The cage is open!' },
    },
    // --- stops: tap Visit for XP + items, then they cool down (Pokéstop-style) ---
    sanctuary: { label: 'Sanctuary', icon: 'ui:heart', alignment: 'good', stop: true, nature: true, xp: 40, drops: { film: [3, 5], film800: [0, 2], film3200: [0, 1], meal: [2, 3] }, color: '#ff6f91', asset: 'heart', scale: 1.4, landmark: true, rescue: 'sanctuary' }, // shelters, reserves, national parks, bird hides; rescue: one patient a day
    vegan: { label: 'Vegan', icon: 'ui:sprout', alignment: 'good', stop: true, xp: 20, drops: { meal: [2, 4], film: [1, 2] }, color: '#8bc34a', asset: 'sprout', scale: 1 }, // fully vegan places only (diet:vegan=only)
    forest: { label: 'Forest', icon: 'art:conifer', alignment: 'good', stop: true, nature: true, xp: 25, drops: { film: [2, 4], film800: [0, 1] }, color: '#2e8b57', asset: 'pine', scale: 1 },
    green: { label: 'Park & garden', icon: 'art:tree', alignment: 'good', stop: true, nature: true, xp: 20, drops: { film: [2, 4], film800: [0, 1] }, color: '#5ccf6e', asset: 'tree', scale: 1 }, // parks, gardens, allotments, dog parks, picnic spots
    water: { label: 'Water', icon: 'ui:waves', alignment: 'good', stop: true, nature: true, xp: 20, drops: { film: [2, 4] }, color: '#2fa8ef', asset: 'pond', scale: 1 }, // springs, waterfalls, named ponds and lakes
    wild: { label: 'Wild place', icon: 'ui:mountain', alignment: 'good', stop: true, nature: true, xp: 30, drops: { film: [3, 5], film800: [0, 2], film3200: [0, 1] }, color: '#b08d57', asset: 'peak', scale: 1 }, // peaks, caves, beaches, cliffs, notable trees, viewpoints
    fountain: { label: 'Drinking water', icon: 'ui:droplets', alignment: 'neutral', stop: true, xp: 5, drops: { film: [1, 2] }, color: '#5cc8ff', asset: 'fountain', scale: 0.8 },
  },

  // What the map's own classes mean in the game (core/map-classes.js): OpenStreetMap's tags, and the classes of the
  // OpenMapTiles vector tiles. The seeded world depends on them, so both apps read them here and nowhere else.
  MAP_CLASSES: {
    // Which features are places: [tag, its values, the kind of place, and what else it needs to be asked for (Overpass QL)].
    // The first line that fits decides. No value is in two kinds. The tags about animals were checked on taginfo (Nov 2026).
    TAGS: [
      // bad for animals
      ['attraction', ['animal'], 'captivity'], // an enclosure inside a zoo
      ['tourism', ['zoo', 'aquarium'], 'captivity'],
      ['industrial', ['slaughterhouse'], 'exploitation'],
      ['amenity', ['hunting_stand'], 'exploitation'],
      ['building', ['cowshed', 'sty'], 'exploitation'],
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
    // What it's used for (landuse class) → biome, where nothing covers it. Not here: a zoo (nothing lives wild there), and…
    USE: {
      cemetery: 'park', park: 'park', pitch: 'park', playground: 'park',
      residential: 'urban', commercial: 'urban', industrial: 'urban', retail: 'urban', railway: 'urban', garages: 'urban', military: 'urban', school: 'urban',
      university: 'urban', college: 'urban', kindergarten: 'urban', hospital: 'urban', library: 'urban', bus_station: 'urban', quarry: 'urban', stadium: 'urban',
      theme_park: 'urban', construction: 'urban',
    },
    AREA_NAMES: ['suburb', 'quarter', 'neighbourhood'], // …these, which are names for an area, not what's there
  },

  // Where nothing may stand (owner, Dec 2026): not in water, and not where you can't or shouldn't go. Read from the
  // fixed z14 tiles by core/tile-biomes.js; the rules are core/open-land.js and core/spawns.js. Edit freely.
  OPEN_LAND: {
    // Areas on the map (OpenMapTiles landuse classes; every airfield is closed too).
    CLOSED_LAND: ['military', 'prison', 'railway', 'quarry', 'landfill', 'dam', 'school', 'kindergarten', 'hospital'],
    CLOSED_WATER: ['swimming_pool'], // water that isn't nature (water classes)
    // What the map only has as a point: this many metres around it.
    CLOSED_AROUND_M: { prison: 200, police: 40, courthouse: 50, townhall: 40, government: 40, diplomatic: 30, fire_station: 30 },
    // Lines above ground: this many metres on both sides.
    CLOSED_BESIDE_M: { motorway: 20, trunk: 12, rail: 10, narrow_gauge: 10, light_rail: 10, subway: 10 }, // no trams: they run in the street
    // Places that stay where they are, even next to an embassy: a shop is open to all, and you free a farm or a zoo's
    // animals from the public road (reachM).
    ALWAYS_OPEN: ['vegan', 'farm', 'captivity', 'sanctuary'],
    BANK_SEARCH_M: 400, // a place in water moves to the nearest bank this close (else it isn't shown)
    BANK_STEP_M: 10,
    BANK_ROOM_M: [50, 8], // land this far behind the bank too: first a wide one, then any
  },

  // Which neighbourhood, village or town a photo or a stamp is from (core/areas.js): the nearest label of these kinds on the
  // map, and the nearest city around it.
  AREAS: {
    KINDS: ['city', 'town', 'village', 'suburb', 'quarter', 'hamlet'],
    MAX_M: 6000,
    CITY_MAX_M: 25000,
    ZOOM: 12, // the tiles its labels are read from…
    READ_M: 2000, // …as far as this around you
    CITY_ZOOM: 10,
  },

  // Symbolic rescue scenes (core/scenes.js; owner, Dec 2026): animals need help everywhere, but real
  // captive places are rare and real businesses stay out of the game. So every ~500 m there is a seeded scene
  // that fits the land (a snare in the woods, a net by the water, a shed between the fields, a truck in
  // town), the same for everyone, and a new one somewhere else in the same cell every few hours.
  SCENES: {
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
  },

  // Factory farms (core/farms.js): the verified sites of the Animal Farming Atlas, as positions and a type only
  // (no names; built by tools/build_geospotter_farms.py in the portfolio). One animal per farm, once.
  FARMS: {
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
  },

  POI: {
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
  },

  // The weather now, from Open-Meteo (https://open-meteo.com): no key, free for non-commercial use (10,000 calls a day), data
  // CC BY 4.0. Optional: without it the season decides how the map looks, and no animals come out for the rain or the sun.
  WEATHER: {
    URL: 'https://api.open-meteo.com/v1/forecast',
    CELL_DEG: 0.1, // we only send a position this coarse (about 10 km)…
    KEEP_MS: 30 * 60 * 1000, // …and keep the answer this long, so a walk costs a handful of calls at most
    OLD_MS: 90 * 60 * 1000, // without a new answer, the last one still says something for so long
    TIMEOUT_MS: 10000,
    RETRY_MS: 60 * 1000, // after a failure
  },

  GAME: {
    // A stop can be visited again after this long. It fades from VISITED back to its own colour meanwhile.
    VISIT_COOLDOWN_MS: 10 * 60 * 1000,
  },

  // ---------------------------------------------------------------------------
  // The living world: biomes, weather look, species groups, seeded wildlife
  // ---------------------------------------------------------------------------
  // Biomes come from the map data under each point (MAP_CLASSES, core/tile-biomes.js). Ids are a
  // closed list shared with the species catalogue (js/data/catalog.js).
  BIOMES: {
    forest: { label: 'Forest', icon: 'ui:trees' },
    park: { label: 'Park', icon: 'ui:tree-deciduous' },
    meadow: { label: 'Meadow', icon: 'ui:flower-2' },
    wetland: { label: 'Wetland', icon: 'ui:droplets' },
    water: { label: 'Water', icon: 'ui:waves' },
    beach: { label: 'Beach', icon: 'ui:shell' },
    farmland: { label: 'Farmland', icon: 'ui:wheat' },
    mountain: { label: 'Mountain', icon: 'ui:mountain' },
    urban: { label: 'Town', icon: 'ui:building-2' },
  },

  // How the world looks. Snow and ice follow the real weather and temperature (Open-Meteo),
  // not the calendar: snow cover when it's snowing or at/below SNOW_BELOW_C, a frosted look
  // up to FROST_BELOW_C, and the season's normal greens above that (even in winter).
  WORLD: {
    SNOW_BELOW_C: 0,
    FROST_BELOW_C: 5,
  },

  // Groups of life: their name and icon in the collection, one word for things you haven't identified yet
  // ("Unknown bird", "a mushroom?"), and what each can do. One table: every rule that asks "is it an
  // animal?" reads it (core/groups.js).
  //   still   – plants, trees, fungi: studied in the calm photo mode, they stay where they are
  //   roams   – comes out to roam around a cleared area
  //   patient – can be rescued and cared for
  //   buddy   – can walk with you (a farm animal can what its wild kin can: a hen yes, a carp no)
  //   farmed  – lives on farms: you only meet one by rescuing it, and once it has recovered it moves to a
  //             sanctuary (a hen or a pig can't be released into the wild)
  //   food    – what the food in data/species-info.js is for one that doesn't eat
  GROUPS: {
    bird: { label: 'Birds', noun: 'bird', icon: 'art:songbird', roams: true, patient: true, buddy: true },
    mammal: { label: 'Mammals', noun: 'mammal', icon: 'ui:paw-print', roams: true, patient: true, buddy: true },
    insect: { label: 'Insects', noun: 'insect', icon: 'art:butterfly', roams: true, buddy: true },
    spider: { label: 'Spiders', noun: 'spider', icon: 'art:spider', roams: true, buddy: true },
    mollusc: { label: 'Snails & shells', noun: 'snail', icon: 'art:snail', buddy: true },
    amphibian: { label: 'Amphibians', noun: 'amphibian', icon: 'art:frog', roams: true, patient: true, buddy: true },
    reptile: { label: 'Reptiles', noun: 'reptile', icon: 'art:reptile', roams: true, patient: true, buddy: true },
    fish: { label: 'Fish', noun: 'fish', icon: 'art:fish' },
    shore: { label: 'Crabs & starfish', noun: 'animal', icon: 'art:crab', buddy: true },
    farm: { label: 'Farm animals', noun: 'farm animal', icon: 'art:pig', patient: true, farmed: true },
    plant: { label: 'Plants', noun: 'plant', icon: 'art:flower', still: true, food: 'Feeds' },
    tree: { label: 'Trees', noun: 'tree', icon: 'art:tree', still: true, food: 'Feeds' },
    fungus: { label: 'Fungi', noun: 'mushroom', icon: 'art:mushroom', still: true, food: 'Grows on' },
  },
  RARITY: { 1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Very rare' },

  // Seeded spawns (core/spawns.js): the same for every player, no server.
  SPAWNS: {
    // Change the seed and the whole world reshuffles (a "season reset"). Keep it stable otherwise.
    WORLD_SEED: 'geospotter-world-1',
    CELL_M: 35, // one possible spawn point per ~35 × 35 m cell
    RADIUS_M: 2000, // generate spawns this far around the player
    CHUNK_CELLS: 8, // the apps make them in blocks of 8 × 8 cells (280 m), a few at a time (core/spawns.js chunkSpawns)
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
    // How often a species comes up: by how rare it is, times how close to home it is (its ring, data/regions.js). A player in Lapland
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
  },

  // Collectible looks (core/skins.js; owner, Dec 2026): every species (plants, trees and fungi too)
  // comes in five colour skins. The skin is seeded per encounter (hash of the world seed and the
  // instance id, salt 7), so everyone sees the same skin at the same spot; pick by `weight`.
  // Its look: the species tint blended toward `color` by `mix` (per RGB channel, rounded half up).
  // A shiny is a local roll per player (a random device seed, salt 8) at SHINY_CHANCE; its look is
  // the complement of the species tint (255 − each channel) and replaces the skin's look. So every
  // species has six looks to collect. They pay no extra XP. The Unity port uses these exact values.
  SKINS: {
    LIST: [
      { id: 'classic', label: 'Classic', weight: 50, color: null, mix: 0 },
      { id: 'golden', label: 'Golden', weight: 20, color: '#e8b03a', mix: 0.5 },
      { id: 'dusky', label: 'Dusky', weight: 20, color: '#2e3347', mix: 0.4 },
      { id: 'ember', label: 'Ember', weight: 5, color: '#d9442b', mix: 0.55 },
      { id: 'frost', label: 'Frost', weight: 5, color: '#d6eef8', mix: 0.55 },
    ],
    SHINY_CHANCE: 1 / 256,
  },

  // How big one is (core/size.js): every encounter has its own size and build, seeded like the skin, between
  // the smallest and the largest a grown one gets (data/species-info.js). `max` is the upper end of each class
  // on a scale of 0–1; about 7 in 10 are Average, 1 in 45 is Tiny and 1 in 45 a Giant. No extra XP.
  SIZES: {
    CLASSES: [
      { id: 'tiny', label: 'Tiny', max: 0.17 },
      { id: 'small', label: 'Small', max: 0.32 },
      { id: 'average', label: 'Average', max: 0.68 },
      { id: 'large', label: 'Large', max: 0.83 },
      { id: 'giant', label: 'Giant', max: 1 },
    ],
    BUILD_SHARE: 0.25, // how much a slim or sturdy build moves the weight; the size does the rest
  },

  // ---------------------------------------------------------------------------
  // The photo game (Observe)
  // ---------------------------------------------------------------------------
  // Full screen with the real 3D animal (ui/photo/ + render/photo/; rules in
  // core/photo.js; flow in app/photo.js). Easy to start: tap anywhere when the rings meet. How
  // close they are decides the shot: the outer third of the window = Clear, middle = Sharp,
  // centre = Perfect. Depth to discover: four bonuses (below), the animal's nerves, and how each kind likes to be approached.
  // `hue`: the crayon of its word (data/theme.js); none: white.
  SNAP: {
    TIERS: {
      clear: { label: 'Clear shot', xp: 5, pollen: 1, escape: 1 },
      sharp: { label: 'Sharp shot', xp: 20, pollen: 1.3, escape: 0.6, hue: 'leaf' },
      perfect: { label: 'Perfect shot', xp: 50, pollen: 1.7, escape: 0.3, hue: 'sun' },
    },
    // Chance an animal startles as the shutter clicks (the shot is lost: "Startled!", try again),
    // before the multipliers above (shot tier × film × buddy × nervousness). It stays put
    // either way: it never runs out of frame. Plants never startle (see PLANT).
    ESCAPE_BASE: { 1: 0.12, 2: 0.2, 3: 0.3, 4: 0.4 },
    POLLEN: { 1: 25, 2: 50, 3: 100, 4: 200 }, // base pollen per photo, by rarity
    // Bonuses stack on top of the shot tier. `tip` is shown the first times (progressive hints). At ease is worth the most: a good
    // photo is one the animal didn't mind.
    BONUSES: {
      ease: { label: 'At ease', icon: 'ui:heart', xp: 30, pollen: 0.4, tip: 'Keep its heart green the whole time.' },
      moment: { label: 'Moment', icon: 'ui:sparkles', xp: 25, pollen: 0.3, tip: 'Sparkles: it strikes a pose. Snap now for a Moment.' },
      closeup: { label: 'Close-up', icon: 'ui:zoom-in', xp: 15, pollen: 0.2, tip: 'Pinch or drag up to come closer. Not every animal likes that.' },
      light: { label: 'Good light', icon: 'ui:sun', xp: 15, pollen: 0.2, tip: 'Drag sideways to walk around it, slowly, until the sun is behind you.' },
    },
    // The focus ring breathes around the animal and lingers as it passes the dashed target ring
    // (its outline), so you can see the moment coming. Rarer animals breathe faster with a tighter
    // window. Within the window: the outer third is Clear, the middle Sharp, the inner Perfect.
    RING: {
      AMPLITUDE: 0.55, // how far the ring swings in and out (× the target's size)
      DWELL: 1.5, // > 1: slows down near the target (1 = a plain sine)
      SPEED: { 1: 1.9, 2: 2.25, 3: 2.6, 4: 3 }, // radians per second (one full breath = 2π / speed)
      WINDOW: { 1: 0.16, 2: 0.13, 3: 0.1, 4: 0.08 }, // in focus while |ring − target| < this
      GRACE_S: 0.06, // a tap counts the best ring of the last 60 ms you saw (screen and finger lag)
      MISS_COOLDOWN_MS: 380, // after a blurry shot, taps wait this long (a double tap never burns two films)
    },
    MOMENT_FIRST_S: 2.5, // a "moment" (it stands tall and alert: sparkles; it doesn't turn): the first comes soon…
    MOMENT_EVERY_S: [4, 9], // …the next ones every 4–9 s…
    MOMENT_S: 1.2, // …and it lasts this long…
    MOMENT_GRACE_S: 0.12, // …plus this for a tap that comes just too late
    START_ZOOM: 0.35, // lens zoom 0 (wide) … 1 (close) when the screen opens
    CLOSEUP_ZOOM: 0.7, // from here on it's a close-up
    LIGHT_ANGLE: 60, // good light: the sun within this many degrees of straight behind you…
    LIGHT_MIN_ALT: -4, // …and at least this high (degrees; just below the horizon still lights the sky)
    SUN_ALTITUDE: { day: 40, twilight: 3, night: -20 }, // where only the time of day is known: a portrait, the debug panel (degrees)
    STARTLE_S: 1.1, // after a startle, the next shot waits this long
    // Nervousness 0…1: rises while you're close, while you walk around it fast (orbit speed: `moving`
    // 0…1) and with every blurry shot; it settles only while you're neither close nor moving. It scales
    // the startle chance from ×0.6 (calm) to ×1.5 (nervous).
    NERVOUS: {
      START: 0.15,
      CLOSE_FROM: 0.45, // zoom from which you're close…
      CLOSE_RATE: 0.16, // …and what that adds per second at full zoom
      MOVE_RATE: 0.3, // added per second at full orbit speed…
      MOVE_FULL_DEG_S: 120, // …which is this many degrees per second…
      MOVE_SMOOTH: 6, // …measured from the drag, smoothed this fast (per second)
      MISS: 0.25, // a blurry shot
      STARTLE: 0.1, // a startle
      SETTLE_RATE: 0.1, // taken off per second while you hold back
      EDGY: 0.6, // from here on the screen warns you ("!")
      METER: [0.35, 0.8], // its heart is green up to here (at ease: BONUSES.ease wants it to stay so), then yellow, then red
      NO_MOMENT: 0.75, // from here on it strikes no poses
      ESCAPE_CALM: 0.6,
      ESCAPE_NERVOUS: 1.5,
    },
    // How each species wants to be photographed (its `approach` in the catalogue; the words are in data/types.js).
    //   CLOSE, MOVE  how much more, or less, coming close and walking around it add to its nerves
    //   RING         how fast the focus ring breathes
    //   LENS_MM      the lens, from wide to close, and F its opening: the camera's part of the photo (core/exposure.js)
    APPROACH: {
      wary: { CLOSE: 1.5, MOVE: 1.3, RING: 1, LENS_MM: [300, 600], F: 5.6 },
      quick: { CLOSE: 1, MOVE: 1, RING: 1.2, LENS_MM: [200, 400], F: 4 },
      tiny: { CLOSE: 0.4, MOVE: 1, RING: 1, LENS_MM: [60, 100], F: 8 },
      night: { CLOSE: 1, MOVE: 1.5, RING: 0.9, LENS_MM: [85, 200], F: 2 },
      calm: { CLOSE: 0.7, MOVE: 0.7, RING: 1, LENS_MM: [50, 135], F: 2.8 },
      scenic: { CLOSE: 1, MOVE: 1, RING: 1, LENS_MM: [24, 50], F: 8 },
    },
    // How long the shutter is open (core/exposure.js): the light there is (in EV), minus what the weather takes away.
    EXPOSURE: {
      EV: { day: 15, twilight: 7, night: 3 },
      LESS_IN: { cloudy: 2, fog: 3, rain: 3, storm: 4, snow: 2 },
      STOPS: [8000, 4000, 2000, 1000, 500, 250, 125, 60, 30, 15, 8, 4, 2, 1], // 1/8000 s … 1 s: what a camera can be set to
    },
    // Plants, trees and fungi are studied, not stalked (owner, Dec 2026): a calm mode with focus
    // brackets that pull in and out slowly. Any tap is at least a Clear shot (no blur), nothing
    // startles, no nervousness, no moments. Timing still decides the tier, and the
    // light still counts (walk around it).
    PLANT: {
      // Which groups: GROUPS[g].still.
      FOCUS_PULL_S: 4, // one full pull in and out
      WINDOW: 0.2, // focus window (wider than for animals)
      BONUSES: ['light'],
      TIP: 'Plants hold still: tap anywhere when the brackets frame it.',
    },
  },

  // ---------------------------------------------------------------------------
  // Items and levels
  // ---------------------------------------------------------------------------
  // Everything you carry has one use, and it's used where you'd expect it (owner, build 21: "clearer and understood"):
  //   film    one per photo. The number is its speed (ISO), as on a real canister: faster film needs less light and less time, so the
  //           focus window is wider and fewer animals startle. minLevel: until then you get the film `below` it
  //   meal    food for the animals in your care (MOVEMENT.CARE.MEAL_M). Never for wild ones: nobody should feed those for a photo
  //   roll    a lost roll of film to open (ROLLS)
  //   pollen  you carry it away from every photo, as a bee does: it fills the ring around the bag, and then flowers open (BLOOM)
  ITEMS: {
    film: { label: 'Film 200', icon: 'ui:film', start: 15, max: 60, film: { iso: 200, window: 1, escape: 1 }, about: 'For daylight.' },
    film800: { label: 'Film 800', icon: 'ui:film', start: 0, max: 40, minLevel: 3, below: 'film', film: { iso: 800, window: 1.35, escape: 0.65 }, about: 'Fast: easier to get sharp.' },
    film3200: { label: 'Film 3200', icon: 'ui:film', start: 0, max: 30, minLevel: 6, below: 'film', film: { iso: 3200, window: 1.75, escape: 0.4 }, about: 'The fastest: for the rare and the dark.' },
    meal: { label: 'Meals', icon: 'ui:meal', start: 0, max: 30, about: 'For the animals in your care.' },
    roll: { label: 'Lost rolls', icon: 'ui:canister', start: 1, max: 99, about: 'Five photos from far away.' },
    pollen: { label: 'Pollen', icon: 'ui:flower-2', start: 0, max: 999999, currency: true, about: 'You carry it from photo to photo, like a bee. Enough of it, and flowers open around you.' },
  },

  // What a new level gives: the row of 1 always, the others with every level that can be divided by their number.
  // `foster` = an extra care slot.
  LEVEL_GIFTS: { 1: { film: 10, meal: 3 }, 2: { roll: 1 }, 5: { foster: 1 } },

  // ---------------------------------------------------------------------------
  // Animals that come out: a cleared area, and flowers in bloom
  // ---------------------------------------------------------------------------
  // Clearing an area: visit a nature stop and observe every wild spawn within CLEAR_RADIUS_M
  // of it (while the stop still shows as visited). Then animals roam around it for a while.
  CLEAR: {
    RADIUS_M: 50, // ~4 spawns since stops draw a crowd (build 12; was 80 m with sparser spawns)
    ROAM_MIN: 30,
    ROAMERS: [3, 5], // how many
    ROAM_RADIUS_M: [18, 45],
    XP: 100,
    DROPS: { film: [3, 5], film800: [1, 2], film3200: [0, 1], meal: [1, 2], pollen: [150, 250] },
    // Roamers are animals (not plants); rarer ones are this much more likely than in normal spawns.
    RARITY_BOOST: { 1: 1, 2: 2, 3: 3, 4: 3 },
  },

  // What pollen is for: with this much of it, flowers open around you by themselves and animals come to them, as many and as
  // long as at a cleared area (CLEAR.ROAMERS, ROAM_MIN). That's what 8 to 14 photos pay.
  BLOOM: {
    POLLEN: 500,
    FLOWERS: 46, // how many open…
    RADIUS_M: [5, 36], // …this far around where you stood…
    SCALE: 0.72, // …this much smaller than one you can photograph
    LIKED_BY: { pollinator: 6, nibbler: 2 }, // who comes to them more often than to a cleared area, by role (data/types.js)
  },

  // ---------------------------------------------------------------------------
  // Movement rewards: walks, buddy, rescue & care
  // ---------------------------------------------------------------------------
  // Movement rewards, web phase (docs/MOVEMENT-REWARDS.md). Only distance moved WITH THE GAME
  // OPEN counts (a browser can't count anything while closed). Demo-mode walking counts too, so
  // the loop can be tried at a desk; teleports and GPS jumps never do.
  MOVEMENT: {
    // Speed bands (m/s): walk ≤ 2.0, run ≤ 5.5, bike ≤ 8.3, faster = vehicle.
    BANDS: { WALK_MAX: 2.0, RUN_MAX: 5.5, BIKE_MAX: 8.3 },
    BAND_CREDIT: { walk: 1, run: 1, bike: 0.5, vehicle: 0 }, // share of the distance that counts
    STEP_M: 5, // distance is credited in steps of at least this…
    JUMP_M: 60, // …and a single step longer than this is a GPS jump or a teleport: ignored
    MIN_SPEED_MPS: 0.25, // slower than this is GPS drift while standing still
    FAST_HINT_S: 20, // moving faster than a walk this long shows the running/biking pill
    // Trail markers: a signpost pops up every km with a small reward (one after the other), max per day.
    MARKER_DROPS: [{ film: 2 }, { meal: 1 }, { film: 2 }, { meal: 1 }, { roll: 1 }],
    MARKERS_PER_DAY: 15,
    // Weekly goals (Monday 00:00 local). `foster` = an extra care slot.
    WEEKLY_KM: [5, 25, 50],
    WEEKLY_REWARDS: {
      5: { film: 10, meal: 3, roll: 1 },
      25: { film800: 8, foster: 1, roll: 1 },
      50: { film3200: 5, roll: 2 },
    },
    CALENDAR_KM: [1, 3], // a day in the calendar gets darker from here, and again from here
    LONG_WALK_KM: 5, // a day with this much gets a little badge in the calendar
    BADGES_KM: [10, 50, 100, 500, 1000], // lifetime distance badges
    BIOME_BADGE_KM: 100, // and one per biome
    BUDDY: {
      // Any animal from your collection that can walk with you (GROUPS[g].buddy: no plants, fungi or fish).
      M_PER_HEART: { 1: 1000, 2: 2000, 3: 3000, 4: 5000 }, // by rarity
      FAVOURITE_MULTIPLIER: 2, // walking in its favourite biome (its first catalogue biome)
      LEVELS: [5, 15, 40, 100], // hearts for bond levels 1–4
      // What each bond level unlocks (shown in the buddy card). {gift} and {sense} are filled in
      // from GIFT_EVERY_M and SENSE_RADIUS_M (ui/format.js perkLabel), so the text follows the numbers.
      PERKS: [
        { icon: 'ui:gift', label: 'Brings a gift every {gift}' },
        { icon: 'ui:sparkles', label: 'Senses its kind within {sense}' },
        { icon: 'ui:heart', label: 'Its kind stays calmer (startles less)' },
        { icon: 'ui:award', label: 'Best friends: photos you take together get a heart' },
      ],
      GIFT_EVERY_M: 2000,
      GIFT_DROPS: { film: [1, 3], meal: [0, 2] },
      SENSE_RADIUS_M: 160, // well past PROXIMITY.RADIUS_M: what's in reach is gold already
      ESCAPE_FACTOR: 0.8,
      SLEEPY_AFTER_S: 120, // curls up when you stand still this long
      SCALE: 0.85, // relative to a wild spawn's size
    },
    CARE: {
      // Rescued animals recover with your distance, then you release them (farm animals move to a sanctuary).
      // Where patients come from: liberating a captive place, a farm or a symbolic scene (always, once), a
      // sanctuary (one animal per sanctuary per day, on your first visit) and, now and then, a cleared area.
      CLEAR_CHANCE: 0.3,
      HOME_SLOTS: 3, // permanent care slots: this many animals recover at the same time
      NEED_M: { 1: 2000, 2: 5000, 3: 10000, 4: 10000 }, // by rarity…
      MEAL_M: 500, // …and a meal is worth this much of it
      FOSTER_USES: 3, // a foster slot is good for this many recoveries
      MAX_PATIENTS: 8, // in slots plus waiting; when it's full, a sanctuary takes the next one in…
      FULL_XP: 25, // …and you get this extra for the rescue
      RELEASE_XP: { 1: 100, 2: 250, 3: 500, 4: 500 },
      RELEASE_POLLEN: { 1: 100, 2: 200, 3: 400, 4: 600 },
    },
  },

  // ---------------------------------------------------------------------------
  // Film: the collection, and lost rolls
  // ---------------------------------------------------------------------------
  FILM: {
    LAST_PHOTOS: 36, // to look back on, on one strip: as many as fit on a roll
    LOW: 5, // from here on the sign on the map says how many you have left
  },

  // Lost rolls of film (core/rolls.js; docs/FILM-PACKS.md). Somewhere far away a photographer lost a roll of film. You find one on
  // a walk (MARKER_DROPS, WEEKLY_REWARDS), at the first captive place you free each day, or get one with every second level. Choose where it was
  // lost, and look at wildlife you may never meet at home. Never for money; they keep.
  ROLLS: {
    FRAMES: 5, // different species on each (the texts say "five" too)
    // Where it was lost: a part of the world (core/regions.js realmAt), or 'night': what only comes out after dark, anywhere. Your
    // own part of the world is left out: what lives around you, you photograph yourself. cover: the animal on the pouch;
    // biome and daylight: of the pouch, and of every frame whose animal can be met then and there.
    PLACES: [
      { id: 'indomalayan', name: 'South & Southeast Asia', cover: 'bengal-tiger', biome: 'forest', daylight: 'twilight' },
      { id: 'neotropic', name: 'Central & South America', cover: 'toco-toucan', biome: 'forest', daylight: 'day' },
      { id: 'night', name: 'After dark', cover: 'tawny-owl', biome: 'mountain', daylight: 'night' },
      { id: 'afrotropic', name: 'Sub-Saharan Africa', cover: 'african-savanna-elephant', biome: 'meadow', daylight: 'day' },
      { id: 'australasian', name: 'Australia & the Pacific', cover: 'sulphur-crested-cockatoo', biome: 'beach', daylight: 'day' },
      { id: 'nearctic', name: 'North America', cover: 'raccoon', biome: 'park', daylight: 'twilight' },
      { id: 'palearctic', name: 'Europe & North Asia', cover: 'red-fox', biome: 'forest', daylight: 'twilight' },
    ],
    WEIGHT: { 1: 60, 2: 40, 3: 25, 4: 12 }, // how often a species comes up, by rarity…
    FAR_AWAY: 4, // …and this much more often if it doesn't live in your part of the world
    SHINY_CHANCE: 1 / 40,
    STEP_UP: 0.2, // this many frames came out one finish better
    // The finish of a frame says how rare it is, and is a real way to make a photo (render/film/frame.js draws what it does).
    // Plain to rare; the last one is for shinies.
    FINISHES: [
      { name: 'Colour film', about: 'Three layers of dye on a clear strip. Light shines through, and there’s your photo.' },
      { name: 'Slide', about: 'A positive you hold up to the light: it glows. People showed them on the living-room wall.' },
      { name: 'Autochrome', about: 'Colour photos from 1907, made with potatoes: millions of grains of starch, dyed orange, green and violet.' },
      { name: 'Silver mirror', about: 'The first photos (1839) were silver mirrors. Tilt one, and the picture turns from positive to negative.' },
      { name: 'Spectrum', about: 'In 1891 light itself made the colours: no dye, only layers thinner than a soap film. A butterfly’s wing does the same.' },
    ],
    FINISH_OF: { 1: 0, 2: 1, 3: 2, 4: 3 }, // by the rarity of the species; a Perfect shot of your own is one better
  },

  // ---------------------------------------------------------------------------
  // Debug
  // ---------------------------------------------------------------------------
  DEBUG: {
    OPEN_ON_START: false, // or add ?debug=1 to the URL
  },
};

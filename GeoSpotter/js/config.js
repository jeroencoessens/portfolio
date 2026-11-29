// =============================================================================
// GeoSpotter configuration — every tunable lives here.
// Nothing in this file is secret: the prototype uses only key-less services.
// =============================================================================

export const CONFIG = {
  // ---------------------------------------------------------------------------
  // Proximity mechanic
  // ---------------------------------------------------------------------------
  PROXIMITY: {
    RADIUS_M: 30, // a POI becomes "near" when the player is within this geodesic distance
    // A POI stops being "near" only beyond RADIUS_M + HYSTERESIS_M, so GPS jitter
    // around the edge doesn't make it flicker on and off.
    HYSTERESIS_M: 4,
  },

  COLORS: {
    POI_NEAR: '#ffcf33', // material colour of a POI while the player is in range (gold = "you can act")
    POI_NEAR_EMISSIVE: '#6b4a00', // extra glow while in range
    POI_DONE: '#b9c3c9', // ring colour once visited / liberated
    PLAYER_RANGE_RING: '#ffffff', // ring on the ground showing the proximity radius
    ACCURACY_CIRCLE: '#2f7df6', // GPS accuracy disc
  },

  // POI "kinds": each one gets its own procedural 3D asset and base colour.
  //   alignment 'bad'     – animals are exploited here; walk up and tap `action` for points (once)
  //   alignment 'good'    – good for animals; just walking into range earns points (cooldown)
  //   alignment 'neutral' – ordinary landmarks; they still light up, but give no points
  // To use your own model, set `model` to a .glb path relative to index.html,
  // e.g. model: 'assets/models/tree.glb'. See assets/models/README.md.
  // Which OSM tags map to which kind: classifyOsm() in js/services/poi-sources.js.
  POI_KINDS: {
    // --- bad for animals ---
    captivity: { label: 'Captivity', alignment: 'bad', action: 'Liberate', points: 50, color: '#e0483e', asset: 'cage', model: null, scale: 1 },
    exploitation: { label: 'Exploitation', alignment: 'bad', action: 'Bear witness', points: 30, color: '#8d6e63', asset: 'barn', model: null, scale: 1 },
    // --- good for animals ---
    sanctuary: { label: 'Sanctuary', alignment: 'good', points: 40, color: '#ff6f91', asset: 'heart', model: null, scale: 1 },
    nature: { label: 'Nature', alignment: 'good', points: 15, color: '#3fbf5f', asset: 'tree', model: null, scale: 1 },
    vegan: { label: 'Vegan food', alignment: 'good', points: 20, color: '#8bc34a', asset: 'sprout', model: null, scale: 1 },
    // --- neutral ---
    monument: { label: 'Monument', alignment: 'neutral', color: '#f2c14e', asset: 'obelisk', model: null, scale: 1 },
    art: { label: 'Art', alignment: 'neutral', color: '#9b6bff', asset: 'crystal', model: null, scale: 1 },
    water: { label: 'Water', alignment: 'neutral', color: '#2fb6ff', asset: 'fountain', model: null, scale: 1 },
    culture: { label: 'Culture', alignment: 'neutral', color: '#ff8a3d', asset: 'tower', model: null, scale: 1 },
    square: { label: 'Square', alignment: 'neutral', color: '#7a8cff', asset: 'beacon', model: null, scale: 1 }, // squares & pedestrian plazas
    wiki: { label: 'Landmark', alignment: 'neutral', color: '#24c6b5', asset: 'beacon', model: null, scale: 1 },
    place: { label: 'Place', alignment: 'neutral', color: '#9aa5ad', asset: 'beacon', model: null, scale: 0.7 }, // dense test mode
  },

  GAME: {
    // A 'good' place pays out again after this long (like a Pokéstop cooling down).
    VISIT_COOLDOWN_MS: 30 * 60 * 1000,
  },

  RENDER: {
    // Location games exaggerate object size so things read from a tilted camera.
    // Multiplies every POI and the avatar (on top of their own `scale`).
    WORLD_SCALE: 2.4,
  },

  // Player avatar. Set `model` to a .glb to replace the procedural one.
  PLAYER: {
    model: null,
    scale: 1.5, // relative to WORLD_SCALE; a bit larger than POIs so you never lose yourself
    bodyColor: '#ff5a5f',
    accentColor: '#ffffff',
  },

  // ---------------------------------------------------------------------------
  // Map & camera
  // ---------------------------------------------------------------------------
  MAP: {
    // OpenFreeMap: free, no API key, no request limits (https://openfreemap.org).
    // Vector tiles use the OpenMapTiles schema; the style in render/map-style.js
    // is our own, so we can make it look like a game instead of a road map.
    TILEJSON_URL: 'https://tiles.openfreemap.org/planet',
    GLYPHS_URL: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    SHOW_STREET_NAMES: false, // Pokémon GO-like maps have no labels; flip for orientation
    START_ZOOM: 17.6,
    MIN_ZOOM: 15.5,
    MAX_ZOOM: 19.5,
    PITCH: 62, // camera tilt in degrees
    MIN_PITCH: 40,
    MAX_PITCH: 78, // tilt up far enough to see the horizon and sky
    // Push the player toward the bottom of the screen so you see more ahead,
    // as a fraction of the viewport height.
    PLAYER_SCREEN_OFFSET: 0.18,
    MAX_PIXEL_RATIO: 2, // caps GPU load on high-DPI phones
  },

  // Gentle relief from a free elevation model (Mapterhorn: no key, no rate limit,
  // commercial use OK — https://mapterhorn.com/faq). Toggle it in the debug panel.
  TERRAIN: {
    ENABLED: true,
    DEM_TILEJSON_URL: 'https://tiles.mapterhorn.com/tilejson.json',
    // Finest elevation tiles to fetch. Gentle relief doesn't need more than z14 (~5 m);
    // Mapterhorn has z16 in most places. Higher = sharper slopes, more downloads.
    DEM_MAX_ZOOM: 14,
    EXAGGERATION: 1.3, // 1 = real heights. Keep it low: this is texture, not a mountain sim
    HILLSHADE: true, // soft shading on slopes, visible even when heights are small
    HILLSHADE_EXAGGERATION: 0.25,
  },

  CAMERA: {
    // With GPS, the avatar (and the camera locked to it) follows where the filter predicts
    // you are now on a critically damped spring. Seconds: higher = smoother but laggier.
    // Tested on simulated 1 Hz GPS noise: 1.0 cut on-screen jerk ~15× vs the old glide.
    FOLLOW_SMOOTH_TIME_S: 1.0,
    // The camera orbits the player's own ground height (smoothed), not whatever terrain
    // happens to be under the screen centre, so slopes don't make the view bob.
    ELEVATION_SHARPNESS: 3,
    ROTATE_WITH_HEADING: false, // true = map turns with your compass heading
    DRAG_ROTATE_DEG_PER_PX: 0.3, // one-finger / mouse horizontal drag rotates the camera (negative = inverted)
    DRAG_PITCH_DEG_PER_PX: 0.15, // vertical drag tilts it
  },

  // ---------------------------------------------------------------------------
  // Location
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
    ],
    // Place search in the debug panel (OSM Nominatim: no key; max 1 request/s,
    // search on submit only — never search-as-you-type).
    GEOCODER_URL: 'https://nominatim.openstreetmap.org/search',
  },

  // ---------------------------------------------------------------------------
  // Points of interest
  // ---------------------------------------------------------------------------
  POI: {
    // The world is split into fixed grid cells; each cell is fetched once and cached.
    CELL_SIZE_DEG: 0.01, // ≈ 1.1 km north–south, ~0.7 km east–west at 50° latitude
    LOAD_RADIUS_M: 500, // make sure all cells within this distance are loaded (grows with the draw radius, up to MAX_LOAD_RADIUS_M)
    MAX_LOAD_RADIUS_M: 1000, // bigger areas make Overpass queries slow and likely to fail
    KEEP_RADIUS_M: 2000, // drop POIs farther than this from the player (memory)
    // Defaults for the debug panel's "Objects" sliders (it remembers your changes):
    RENDER_RADIUS_M: 400, // only draw POIs within this distance…
    MAX_RENDERED: 80, // …and at most this many, nearest first (each costs ~5 draw calls)
    CACHE_TTL_MS: 7 * 24 * 3600 * 1000, // OSM data changes slowly
    FALLBACK_TTL_MS: 3600 * 1000, // Wikipedia-only cells are retried with Overpass after 1 h
    MAX_CACHED_CELLS: 80, // localStorage budget (≈30–60 KB per busy city cell)

    // Overpass (OpenStreetMap). Tried in order; the next one is used on 429/5xx/timeout.
    // All public, key-less and CORS-enabled; see the OSM wiki "Overpass API" page.
    OVERPASS_ENDPOINTS: [
      'https://overpass-api.de/api/interpreter',
      'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
      'https://overpass.private.coffee/api/interpreter',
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

  // ---------------------------------------------------------------------------
  // Debug
  // ---------------------------------------------------------------------------
  DEBUG: {
    OPEN_ON_START: false, // or add ?debug=1 to the URL
  },
};

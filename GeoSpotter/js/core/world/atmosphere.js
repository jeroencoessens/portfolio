// How the world looks now, in colours and numbers: the map, the light on it and on a photo, and the surroundings of a photo.
// ctx: the world now (world.js contextAt). The tables are in data/world/atmosphere.js.

import { hex, hexOf, inLight, mix, mixHex, vivid } from '../base/colour.js';

const isWet = (weather) => weather === 'rain' || weather === 'storm';

/** The season as you see it: green all year in the tropics; in the subtropics no leaf turns or falls. */
const seasonSeen = ({ season = 'summer', zone }) => (zone === 'tropical' ? 'lush' : zone === 'subtropical' && ['autumn', 'winter'].includes(season) ? 'summer' : season);

/** Looks something up: the first of these circumstances that a table has, or its `any`. */
function circumstances(ctx) {
  const { weather, ground } = ctx;
  const now = [ground === 'snow' && 'snow', isWet(weather) && 'wet', ground === 'frost' && 'frost', seasonSeen(ctx)];
  return (table) => table[now.find((k) => k in table) ?? 'any'];
}

const pick = (table, key) => table[key] ?? table.any;

/** The colours of the map, '#rrggbb' by name, with the sky, horizon and fog; and where it fades (fogFrom, horizonFrom: 0…1; hazeFrom, hazeTo: metres). */
export function paletteFor(ctx, { NATURE, MAP, MAP_IN, WET, LIT_BY, LAMPS, SKY, WEATHER_SKY, WEATHER_SKY_DARKER, FOG_FROM, HORIZON_FROM, HAZE }) {
  const { daylight = 'day', weather } = ctx;
  const now = circumstances(ctx);
  const colours = { ...MAP, ...now(NATURE), ...now({ any: {}, ...MAP_IN }) };
  if (isWet(weather)) for (const k of WET.OF_MAP) colours[k] = mixHex(colours[k], WET.INK, WET.MAP);
  for (const k of Object.keys(colours)) colours[k] = hexOf(inLight(hex(colours[k]), hex(LIT_BY[daylight])));
  Object.assign(colours, now(LAMPS[daylight]));
  const own = WEATHER_SKY[weather];
  for (const [k, dark] of Object.entries(SKY[daylight])) colours[k] = own ? mixHex(own[k], dark, WEATHER_SKY_DARKER[daylight]) : dark;
  return { ...colours, fogFrom: pick(FOG_FROM, weather), horizonFrom: pick(HORIZON_FROM, weather), hazeFrom: pick(HAZE.FROM, weather), hazeTo: pick(HAZE.TO, weather) };
}

/** The light on the map's models. grassColor: what comes back from below. */
export function mapLight({ daylight = 'day', weather, ground }, { LIGHT: L }) {
  const { SKY, SUN, COLOR } = L.BY[daylight];
  const dim = pick(L.DIM, weather);
  return {
    sun: SUN * dim,
    sunColor: ground === 'snow' && daylight === 'day' ? L.SNOW_COLOR : COLOR,
    sky: SKY * (L.SKY_KEEPS + (1 - L.SKY_KEEPS) * dim),
    skyColor: L.SKY_COLOR,
    grassColor: L.GRASS_COLOR,
  };
}

/**
 * The same for a photo, with the height the sun shines from (degrees; never too low).
 * @param {{sun:{altitude:number}, sunUp:boolean, daylight?:string, weather?:string|null}} now  sunUp: false = moonlight
 */
export function photoLight({ sun, sunUp, daylight, weather }, { PHOTO: { LIGHT: L, SUN } }) {
  const night = daylight === 'night';
  const { SUN: strong, SKY } = sunUp ? L.UP : L.DOWN;
  return {
    sun: strong * pick(SUN, weather),
    sunColor: !sunUp ? L.MOON_COLOR : sun.altitude < L.LOW ? L.LOW_COLOR : L.SUN_COLOR,
    sky: SKY,
    skyColor: night ? L.NIGHT_SKY_COLOR : L.SKY_COLOR,
    grassColor: night ? L.NIGHT_GRASS_COLOR : L.GRASS_COLOR,
    altitude: Math.max(L.LEAST, sun.altitude),
  };
}

/**
 * What's in the sky of a photo: the clouds, whether there are stars, and what shines: where it is (degrees), its disc and its glow.
 * horizon: that colour of the backdrop (backdropFor)
 */
export function skyOf({ sun, sunUp, daylight, weather }, horizon, { PHOTO: P }) {
  const night = daylight === 'night';
  const covered = P.COVERED.includes(weather);
  const shines = night ? (covered ? 'none' : 'moon') : covered || weather === 'cloudy' ? 'veiled' : sun.altitude < P.LIGHT.LOW ? 'low' : 'sun';
  const { DISC, GLOW, SIZE, FAR, MOST } = P.SHINES[shines];
  return {
    stars: night && !covered,
    clouds: night ? 0 : pick(P.CLOUDS, weather),
    cloudColor: mixHex(pick(P.CLOUD_COLOR, weather), horizon, P.CLOUD_HAZE),
    azimuth: night ? sun.azimuth + 180 : sun.azimuth,
    altitude: night ? P.MOON_UP : Math.max(P.SUN_LEAST, sun.altitude),
    disc: DISC,
    size: night || sunUp ? SIZE : 0, // under the horizon only its glow is left
    glow: GLOW ?? mixHex(horizon, '#ffffff', 0.5),
    far: FAR,
    most: MOST,
  };
}

/** The surroundings of a photo. Its colours are [r, g, b], 0…1, but sky and horizon are '#rrggbb'. */
export function backdropFor(biome, ctx, data) {
  const { WET, LIT_BY, PHOTO: P } = data;
  const { zone, daylight = 'day', weather, ground } = ctx;
  const now = circumstances(ctx);
  const season = seasonSeen(ctx);
  const snowy = ground === 'snow';
  const map = paletteFor(ctx, data);

  const c = {};
  const named = (colour) => (colour[0] === '#' ? hex(colour) : c[colour]);
  const mixed = ({ FROM, TO, FAR }) => mix(named(FROM), named(TO), FAR);
  for (const [name, table] of Object.entries(P.COLORS)) c[name] = hex(now(table));
  for (const [name, { TO, FAR, IN_SNOW }] of Object.entries(P.GRASS_OF[biome] || {})) c[name] = mix(c[name], named(TO), snowy ? IN_SNOW : FAR);
  c.water = vivid(hex(paletteFor({ ...ctx, daylight: 'day' }, data).water), P.WATER_RICHER); // it gets the light of now with the rest
  for (const [name, table] of Object.entries(P.MIXED)) c[name] = mixed(now(table));
  c.hillNear = mixed(pick(P.HILL_NEAR, biome));
  if (isWet(weather)) {
    const ink = hex(WET.INK);
    for (const name of ['grassLight', 'grassDark', 'grassDry']) c[name] = mix(c[name], ink, WET.GRASS);
    c.soil = mix(c.soil, ink, WET.SOIL);
  }

  const lists = { crowns: now(P.CROWNS), blossom: now(P.BLOSSOM), flowers: now(P.FLOWERS), mushrooms: P.MUSHROOMS, buildings: P.BUILDINGS };
  for (const [name, colours] of Object.entries(lists)) lists[name] = colours.map(hex);
  if (ground === 'frost') lists.crowns = lists.crowns.map((crown) => mix(crown, hex(P.FROSTED_CROWNS.TO), P.FROSTED_CROWNS.FAR));

  const seen = (colour) => inLight(colour, hex(LIT_BY[daylight]));
  for (const name of Object.keys(c)) c[name] = seen(c[name]);
  for (const name of Object.keys(lists)) lists[name] = lists[name].map((colour) => (name === 'flowers' ? mix(colour, seen(colour), P.FLOWERS_IN_THE_DARK) : seen(colour)));

  const dry = daylight === 'day' && P.DEEPER_SKY[weather || 'clear'];
  return {
    ...c,
    ...lists,
    biome, season, snowy,
    night: daylight === 'night',
    raining: isWet(weather),
    snowing: weather === 'snow',
    storm: weather === 'storm',
    bareTrees: snowy || season === 'winter',
    snowCaps: snowy || (zone !== 'tropical' && (biome === 'mountain' || ground === 'frost')),
    palms: pick(P.PALMS, zone),
    pines: pick(P.PINES, zone),
    waterKind: P.WATER_OF[biome] || null,
    flowerDensity: Math.min(1, now(P.BLOOM) * pick(P.BLOOM_OF, biome)),
    sky: dry ? mixHex(map.sky, dry.TO, dry.FAR) : map.sky,
    horizon: map.horizon,
    skyFromDeg: P.SKY_FROM_DEG[dry ? 'dry' : daylight],
    horizonM: pick(P.HORIZON_M, weather) * (biome === 'mountain' && weather !== 'fog' ? P.MOUNTAIN_AIR : 1),
  };
}

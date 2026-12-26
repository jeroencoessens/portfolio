// How the world looks right now, worked out from data/world/atmosphere.js (the last argument of every rule): the colours of the
// map, the light on it and on a photo, and the surroundings of a photo. Only colours and numbers: render/ draws them.
// What they ask about the world is what core/world/world.js contextAt says: {season, zone, daylight, weather, ground}.

import { hex, mix, mixHex, vivid } from '../base/colour.js';

const isWet = (weather) => weather === 'rain' || weather === 'storm';

/** The season as you see it: the tropics are green all year, and in the subtropics no leaf turns or falls. */
const seasonSeen = ({ season = 'summer', zone }) => (zone === 'tropical' ? 'lush' : zone === 'subtropical' && ['autumn', 'winter'].includes(season) ? 'summer' : season);

/** How to look things up (data/world/atmosphere.js): the first of these circumstances that a table has, or its `any`. */
function circumstances(ctx) {
  const { weather, ground } = ctx;
  const now = [ground === 'snow' && 'snow', isWet(weather) && 'wet', ground === 'frost' && 'frost', seasonSeen(ctx)];
  return (table) => table[now.find((k) => k in table) ?? 'any'];
}

const pick = (table, key) => table[key] ?? table.any;

/**
 * The colours of the map: '#rrggbb' per name (land, forest, water, roadMajor… and sky, horizon, fog), and fogFrom and
 * horizonFrom: where the map fades away.
 */
export function paletteFor(ctx, { NATURE, MAP, MAP_IN, WET, DARK, SKY, WEATHER_SKY, WEATHER_SKY_DARKER, FOG_FROM, HORIZON_FROM }) {
  const { daylight = 'day', weather } = ctx;
  const now = circumstances(ctx);
  const colours = { ...MAP, ...now(NATURE), ...now({ any: {}, ...MAP_IN }) };
  if (isWet(weather)) for (const k of WET.OF_MAP) colours[k] = mixHex(colours[k], WET.INK, WET.MAP);
  for (const k of Object.keys(colours)) colours[k] = mixHex(colours[k], DARK.INK, DARK.BY[daylight]);
  const own = WEATHER_SKY[weather];
  for (const [k, dark] of Object.entries(SKY[daylight])) colours[k] = own ? mixHex(own[k], dark, WEATHER_SKY_DARKER[daylight]) : dark;
  return { ...colours, fogFrom: pick(FOG_FROM, weather), horizonFrom: pick(HORIZON_FROM, weather) };
}

/** The light on the map's models: how strong the sun and the sky are, and their colours (grass: what comes back from below). */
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
 * The light of a photo, the same way, with the height the sun shines from and how long the photo is exposed.
 * @param {{sun:{altitude:number}, sunUp:boolean, daylight?:string, weather?:string|null}} now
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
    exposure: sunUp ? 1 : L.EXPOSURE_AT_NIGHT,
  };
}

/**
 * The surroundings of a photo: every colour (as [r, g, b], 0…1) and choice, for a biome and the world now.
 * @param {string} biome
 */
export function backdropFor(biome, ctx, data) {
  const { WET, DARK, PHOTO: P } = data;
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
  c.bush = mixed(now(P.BUSH));
  c.hillNear = mixed(P.HILL_NEAR[biome] || P.HILL_NEAR.any);
  c.hillFar = mixed(P.HILL_FAR);
  c.water = vivid(hex(map.water), P.WATER_RICHER);
  c.waterDeep = mixed({ FROM: 'water', ...now(P.WATER_DEEP) });
  if (isWet(weather)) {
    const ink = hex(WET.INK);
    for (const name of ['grassLight', 'grassDark', 'grassDry']) c[name] = mix(c[name], ink, WET.GRASS);
    c.soil = mix(c.soil, ink, WET.SOIL);
  }

  const lists = { crowns: now(P.CROWNS), blossom: now(P.BLOSSOM), flowers: now(P.FLOWERS), buildings: P.BUILDINGS };
  for (const [name, colours] of Object.entries(lists)) lists[name] = colours.map(hex);
  if (ground === 'frost') lists.crowns = lists.crowns.map((crown) => mix(crown, hex(P.FROSTED_CROWNS.TO), P.FROSTED_CROWNS.FAR));

  const dark = DARK.BY[daylight];
  const ink = hex(DARK.INK);
  for (const name of Object.keys(c)) c[name] = mix(c[name], ink, dark);
  for (const name of Object.keys(lists)) lists[name] = lists[name].map((colour) => mix(colour, ink, name === 'flowers' ? dark * P.FLOWERS_IN_THE_DARK : dark));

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
    snowCaps: snowy || (zone !== 'tropical' && (biome === 'mountain' || ground === 'frost')), // the weather's snow, not the calendar's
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

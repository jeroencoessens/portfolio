// How the photo scene is painted for one encounter: every colour and choice, from the biome and the world now
// (season, climate, weather, snow, daylight). The Unity app's PhotoBackdropStyle.

import { DARKNESS, hex, mix, mixHex, NIGHT_INK, vivid, WET_INK } from '../colour.js';

const GRASS = {
  spring: ['#93dc5c', '#5cb846', '#b9d870'],
  summer: ['#86d150', '#4a9e38', '#b8cc5c'],
  autumn: ['#b4c45a', '#8a9a3e', '#d1b45e'],
  winter: ['#9db57c', '#6e8c58', '#b6b585'],
  frost: ['#d3e6da', '#a3c4b4', '#e2ebe3'],
  snow: ['#f7fbfe', '#dde8f1', '#eef4f8'],
  lush: ['#72d85a', '#2fa34a', '#a9d85c'],
};
const CROWNS = {
  spring: ['#7fd055', '#98dc62', '#6cc04c', '#a9e070'],
  summer: ['#4f9e3c', '#5cb046', '#3f8a35', '#6abb4e'],
  autumn: ['#e8892c', '#d4502a', '#efb53a', '#b9652a', '#9aa040', '#e06a2e'],
  winter: ['#6f8a52', '#5f7a48'],
  lush: ['#2fa04a', '#3fb85a', '#1f8a45', '#4cc860'],
};
const FLOWERS = {
  spring: ['#ffffff', '#ffe14d', '#f7a8c8', '#b48cff', '#ffd1e6'],
  summer: ['#ff5a5a', '#ffd23f', '#ffffff', '#b48cff', '#ff9a3c', '#ff7eb6'],
  autumn: ['#e8b23a', '#b48cff', '#ffffff'],
  winter: ['#ffffff'],
  lush: ['#ff4f7b', '#ffd23f', '#ff8a2a', '#ffffff', '#c86bff'],
};
const BUILDINGS = ['#f1e4cf', '#e8d3c0', '#d9e2e8', '#f3d9b8', '#cfd8cd', '#e9c9b6'];
const BIOME_BLOOM = { meadow: 1.4, park: 1.1, farmland: 0.7, forest: 0.45, wetland: 0.6, mountain: 0.8, urban: 0.7, beach: 0.3 };
const HORIZON_M = { fog: 95, storm: 300, rain: 380, snow: 360, cloudy: 700 };
const SUN_STRENGTH = { fog: 0.7, storm: 0.55, rain: 0.65, snow: 0.75, cloudy: 0.8 };

/**
 * The backdrop's look from the biome and the world now.
 * @param {{biome?:string, season?:string, zone?:string, daylight?:string, night?:boolean, weather?:string,
 *          snowy?:boolean, frosty?:boolean, sky:string, horizon:string, water?:string}} env
 */
export function backdropStyle(env) {
  const season = env.season || 'summer';
  const tropical = env.zone === 'tropical';
  const snowy = !!env.snowy;
  const frosty = !snowy && !!env.frosty;
  const weather = env.weather || 'clear';
  const daylight = env.daylight || (env.night ? 'night' : 'day');
  const wet = weather === 'rain' || weather === 'storm';
  const biome = env.biome || 'park';
  const s = { biome, season, snowy, frosty, tropical, weather, wet, night: daylight === 'night' };
  const key = tropical ? 'lush' : snowy ? 'snow' : frosty ? 'frost' : season;

  const [gl, gd, gdry] = (GRASS[key] || GRASS.summer).map(hex);
  let light = gl;
  let dark = gd;
  switch (biome) {
    case 'forest':
      light = mix(light, dark, 0.3);
      dark = mix(dark, hex('#2f6a2e'), 0.25);
      break;
    case 'meadow':
      light = mix(light, hex('#c8d85a'), snowy ? 0 : 0.18);
      break;
    case 'wetland':
      light = mix(light, hex('#5fb59a'), snowy ? 0 : 0.25);
      dark = mix(dark, hex('#3c7d6a'), snowy ? 0 : 0.3);
      break;
    case 'mountain':
      light = mix(light, hex('#a7aa92'), snowy ? 0.1 : 0.35);
      dark = mix(dark, hex('#77806a'), snowy ? 0.1 : 0.35);
      break;
    case 'urban':
      light = mix(light, hex('#8fbf73'), snowy ? 0 : 0.2);
      break;
  }
  Object.assign(s, {
    grassLight: light,
    grassDark: dark,
    grassDry: gdry,
    soil: hex(snowy ? '#e6edf2' : wet ? '#7a6448' : '#a58a5e'),
    litter: hex(snowy ? '#edf2f6' : season === 'autumn' ? '#c9762f' : '#8c7048'),
    sand: hex(snowy ? '#eef1f2' : '#f2dfa4'),
    sandDark: hex(snowy ? '#dfe6ea' : wet ? '#c9ad78' : '#dcc283'),
    paving: hex(snowy ? '#e4ebf1' : '#cfcabe'),
    gravel: hex(snowy ? '#e8eef2' : wet ? '#c9b88e' : '#e6d6aa'),
    crop: hex(snowy ? '#f1f5f8' : tropical ? '#86d257' : { spring: '#9ad85a', summer: '#e8c65a', autumn: '#cfa24e' }[season] || '#a88e68'),
    cropDark: hex(snowy ? '#dfe8ee' : season === 'summer' ? '#c9a443' : '#8c6e4a'),
  });
  // Water: the map's (it freezes pale with snow).
  s.water = vivid(hex(env.water || '#3fb6ec'), 1.1);
  s.waterDeep = mix(s.water, hex(snowy ? '#9fc9de' : '#1c6fae'), snowy ? 0.3 : 0.45);
  s.foam = hex(snowy ? '#f4f9fc' : '#f2fbff');

  // Trees and plants.
  s.bareTrees = !tropical && (season === 'winter' || snowy);
  s.crowns = (CROWNS[tropical ? 'lush' : season] || CROWNS.summer).map(hex);
  if (frosty) s.crowns = s.crowns.map((c) => mix(c, hex('#dfeee8'), 0.4));
  s.blossom = season === 'spring' && !tropical && !snowy ? ['#f9c4d8', '#ffffff', '#f4a6c4'].map(hex) : null;
  s.conifer = hex(snowy ? '#e2ebf1' : frosty ? '#5f8d76' : season === 'winter' ? '#2c5f42' : '#2f7046');
  s.trunk = hex(snowy ? '#6b5644' : '#7a5a3c');
  s.bush = snowy ? hex('#e9f0f5') : mix(dark, hex('#2f6b3a'), 0.35);
  s.reed = hex(snowy ? '#d9d2b8' : season === 'autumn' || season === 'winter' ? '#c9b46a' : '#8fbf5a');
  s.reedHead = hex('#7a4f2e');
  s.rock = hex(snowy ? '#d8dee3' : '#a9a497');
  s.lilyPad = hex(snowy ? '#e3ecf2' : '#4fa64a');
  s.hay = hex('#e2c069');
  s.fence = hex('#8a6a48');
  s.flowers = snowy ? [] : (FLOWERS[tropical ? 'lush' : season] || FLOWERS.summer).map(hex);
  const bloom = snowy ? 0 : tropical ? 0.8 : { spring: 0.85, summer: 0.75, autumn: 0.25 }[season] ?? 0.05;
  s.flowerDensity = Math.min(1, bloom * (BIOME_BLOOM[biome] ?? 0.6));
  s.buildings = BUILDINGS.map(hex);
  s.roof = hex(snowy ? '#f3f7fa' : '#b8705a');

  // The far landscape: hills in the biome's greens (or rock), hazy toward the horizon.
  s.hillNear = biome === 'mountain' ? mix(dark, hex('#7d8a78'), 0.4) : biome === 'beach' ? mix(light, hex('#c9c27a'), 0.3) : biome === 'farmland' ? mix(light, s.crop, 0.35) : mix(dark, light, 0.35);
  s.hillFar = mix(dark, hex('#5f86a8'), 0.45);
  s.mountainRock = hex('#8f96a3');
  s.mountainSnow = hex('#f6f9fc');
  s.snowCaps = biome === 'mountain' || snowy || season === 'winter';
  s.waterKind = { water: 'lake', beach: 'sea', wetland: 'pond' }[biome] || null;

  // Wet ground reads a little darker (the map does the same), then night and twilight pull
  // everything toward the map's night ink.
  if (wet) {
    const ink = hex(WET_INK);
    for (const k of ['grassLight', 'grassDark', 'grassDry']) s[k] = mix(s[k], ink, 0.12);
    s.soil = mix(s.soil, ink, 0.1);
  }
  const night = DARKNESS[daylight];
  if (night > 0) {
    const ink = hex(NIGHT_INK);
    const D = (c) => mix(c, ink, night);
    for (const k of ['grassLight', 'grassDark', 'grassDry', 'soil', 'litter', 'sand', 'sandDark', 'paving', 'gravel', 'crop', 'cropDark', 'water', 'waterDeep', 'foam', 'conifer', 'trunk', 'bush', 'reed', 'reedHead', 'rock', 'lilyPad', 'hay', 'fence', 'roof', 'hillNear', 'hillFar', 'mountainRock', 'mountainSnow'])
      s[k] = D(s[k]);
    s.crowns = s.crowns.map(D);
    if (s.blossom) s.blossom = s.blossom.map(D);
    s.flowers = s.flowers.map((c) => mix(c, ink, night * 0.8));
    s.buildings = s.buildings.map(D);
  }

  // The sky: the map's, a little deeper at the zenith on a clear day (the catching-screen blue).
  s.sky = env.sky;
  s.horizon = env.horizon;
  if (daylight === 'day' && weather === 'clear') s.sky = mixHex(env.sky, '#2f95ee', 0.5);
  else if (daylight === 'day' && weather === 'cloudy') s.sky = mixHex(env.sky, '#6fa6d6', 0.35);
  s.skyFromDeg = daylight === 'day' ? (weather === 'clear' || weather === 'cloudy' ? 15 : 20) : daylight === 'twilight' ? 21 : 24;
  s.horizonRgb = hex(s.horizon);
  s.raining = wet;
  s.snowing = weather === 'snow';
  s.storm = weather === 'storm';
  s.horizonM = (HORIZON_M[weather] ?? 820) * (biome === 'mountain' && weather !== 'fog' ? 1.25 : 1); // clear mountain air
  s.sunStrength = SUN_STRENGTH[weather] ?? 1;
  return s;
}

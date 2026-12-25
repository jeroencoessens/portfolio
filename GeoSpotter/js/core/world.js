// Real-world context for a place and moment: season, climate zone, biogeographic realm,
// daylight. Pure functions (no DOM, map or network): the same inputs give the same
// answer on every device, which the seeded spawns rely on. Port 1:1 to Unity/Godot.
//
// Deliberately coarse and easy to refine later:
//   • seasons are meteorological (whole months), flipped for the southern hemisphere
//   • climate zone comes from latitude, with an alpine override from elevation
//   • realms use a handful of straight borders; swap in real polygons when it matters

/** The closed list (catalogue entries use exactly these values). */
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

const RAD = Math.PI / 180;

/** Meteorological season at a latitude: Mar–May spring, Jun–Aug summer… (north); flipped in the south. */
export function seasonAt(date, lat) {
  let m = date.getUTCMonth(); // 0 = Jan
  if (lat < 0) m = (m + 6) % 12;
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

/**
 * Climate zone from latitude, with an alpine override from (real, un-exaggerated) elevation.
 * @returns {'tropical'|'subtropical'|'temperate'|'boreal'|'polar'|'alpine'}
 */
export function climateZone(lat, elevationM = 0) {
  const a = Math.abs(lat);
  if (elevationM > (a < 30 ? 3500 : 2000)) return 'alpine';
  if (a < 23.44) return 'tropical';
  if (a < 35) return 'subtropical';
  if (a < 55) return 'temperate';
  if (a < 66.56) return 'boreal';
  return 'polar';
}

/**
 * Biogeographic realm (Wallace's regions), as a handful of straight borders: good enough to know which wildlife a city
 * has. Decides which species in the catalogue can live here.
 */
export function realmAt(lat, lng) {
  // Greenland is North American, also where it reaches east of Iceland; Iceland is European.
  if (lat > 59 && lng > -75 && lng < (lat > 67.5 ? -10 : -25)) return 'nearctic';
  // The Aleutian Islands reach further west than Alaska does; north of them Siberia reaches further east than 180°.
  if (lat > 50 && lng < -169) return lat < 64 ? 'nearctic' : 'palearctic';
  // The Pacific islands, Australia and New Guinea: everything east of Wallace's line (Bali | Lombok, Borneo | Sulawesi).
  const wallace = lat > 0 ? 119.5 : lat > -7 ? 118 : lat > -11 ? 115.75 : 110;
  if ((lat < 30 && lng < -125) || (lat < 4.5 && lng >= wallace) || (lat < 22 && lng >= 130)) return 'australasian';
  // The Americas. The south begins in Mexico, but the Caribbean belongs to it as far north as Cuba and the Bahamas.
  if (lng < (lat > 30 ? -35 : -30)) return lat < (lng > -79.7 ? 27.5 : lng > -85 ? 24 : 22) ? 'neotropic' : 'nearctic';
  // Africa south of the Sahara, southern Arabia and the islands around them
  if (lat < 18 && lng < 66) return 'afrotropic';
  // South and Southeast Asia, as far north as the Himalaya (which slants) and the Yangtze
  const mountains = lng < 70 ? 28.5 : lng < 88 ? 33 - (lng - 72) * 0.31 : lng < 97 ? 28.3 : 30;
  if (lng >= 66 && lng < 150 && lat < mountains) return 'indomalayan';
  return 'palearctic';
}

/**
 * Sun position (low-precision, ±1°): altitude above the horizon and azimuth clockwise from
 * north (90 = east), in degrees. The photo game lights the animal from this direction.
 */
export function sunPositionDeg(date, lat, lng) {
  const d = date.getTime() / 86400000 - 10957.5; // days since J2000.0
  const g = RAD * (357.529 + 0.98560028 * d); // mean anomaly
  const q = 280.459 + 0.98564736 * d; // mean longitude
  const L = RAD * (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)); // ecliptic longitude
  const e = RAD * (23.439 - 0.00000036 * d); // obliquity
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmstHours = (((18.697374558 + 24.06570982441908 * d) % 24) + 24) % 24;
  const ha = RAD * (gmstHours * 15 + lng) - ra; // hour angle
  const phi = lat * RAD;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.cos(dec) * Math.sin(ha), Math.sin(dec) * Math.cos(phi) - Math.cos(dec) * Math.cos(ha) * Math.sin(phi));
  return { altitude: alt / RAD, azimuth: ((az / RAD) % 360 + 360) % 360 };
}

/** 'day' above 4°, 'twilight' (dawn/dusk, golden hour) down to −8°, otherwise 'night'. */
export function daylightAt(date, lat, lng) {
  const alt = sunPositionDeg(date, lat, lng).altitude;
  if (alt > 4) return 'day';
  if (alt > -8) return 'twilight';
  return 'night';
}

/**
 * Everything the spawn rules and the map palette need about here-and-now.
 * `overrides` (debug panel) can force season / daylight / weather for testing; rules = CONFIG.WORLD.
 */
export function contextAt({ lat, lng, date = new Date(), elevationM = 0, weather = null, overrides = {} }, rules) {
  const ctx = {
    season: overrides.season || seasonAt(date, lat),
    daylight: overrides.daylight || daylightAt(date, lat, lng),
    zone: climateZone(lat, elevationM),
    realm: realmAt(lat, lng),
    weather: overrides.weather || weather?.condition || null, // 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm'
    tempC: overrides.tempC ?? weather?.tempC ?? null,
    hemisphere: lat < 0 ? 'south' : 'north',
  };
  ctx.ground = groundCover(ctx, rules);
  return ctx;
}

/**
 * What's special for wildlife here and now, in one sentence: the weather when it matters, else the time of day, else the season.
 * @param {{season:string, daylight:string, weather:string|null}} ctx
 * @param {{SEASON_NOTE:object, DAYLIGHT_NOTE:object, WEATHER_NOTE:object}} notes  data/world-labels.js
 */
export function noteFor({ season, daylight, weather }, { SEASON_NOTE, DAYLIGHT_NOTE, WEATHER_NOTE }) {
  const basking = weather !== 'clear' || daylight === 'day'; // a clear sky warms nobody at night
  return (basking && WEATHER_NOTE[weather]) || DAYLIGHT_NOTE[daylight] || SEASON_NOTE[season];
}

/** The weather in a word, from the code weather services answer with (WMO 4677): 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm'. */
export function weatherOf(code) {
  if (code === 0 || code === 1) return 'clear';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  return code >= 95 ? 'storm' : 'cloudy';
}

/**
 * Snow and frost follow the real weather, not the calendar: snowing, or at/below SNOW_BELOW_C →
 * 'snow'; at/below FROST_BELOW_C → 'frost'; otherwise null (the season's greens). Never in the tropics.
 * @param {{zone:string, weather:string|null, tempC:number|null}} ctx
 * @param {{SNOW_BELOW_C:number, FROST_BELOW_C:number}} rules  CONFIG.WORLD
 */
export function groundCover({ zone, weather, tempC }, rules) {
  if (zone === 'tropical') return null;
  const known = tempC !== null;
  if (weather === 'snow' || (known && tempC <= rules.SNOW_BELOW_C)) return 'snow';
  return known && tempC <= rules.FROST_BELOW_C ? 'frost' : null;
}

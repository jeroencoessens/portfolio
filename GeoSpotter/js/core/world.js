// Real-world context for a place and moment: season, climate zone, biogeographic realm,
// daylight. Pure functions (no DOM, map or network): the same inputs give the same
// answer on every device, which the seeded spawns rely on. Port 1:1 to Unity/Godot.
//
// Deliberately coarse and easy to refine later:
//   • seasons are meteorological (whole months), flipped for the southern hemisphere
//   • climate zone comes from latitude, with an alpine override from elevation
//   • realms use a handful of boxes; swap in real polygons when it matters

// The closed lists (catalogue entries use exactly these values).
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const DAYLIGHT = ['day', 'twilight', 'night'];
export const REALMS = ['palearctic', 'nearctic', 'neotropic', 'afrotropic', 'indomalayan', 'australasian'];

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
 * Biogeographic realm (Wallace's regions, simplified to boxes). Decides which species
 * in the catalogue can live here.
 */
export function realmAt(lat, lng) {
  // Greenland belongs to the Nearctic even east of 30°W.
  if (lat > 59 && lng > -75 && lng < -10) return 'nearctic';
  // The Americas
  if (lng <= -30 && lng >= -170) return lat >= 22 ? 'nearctic' : 'neotropic';
  // Australia, New Guinea, New Zealand and the Pacific (east of the Wallace line)
  if ((lat < 0 && lng >= 119) || (lat < -11 && lng >= 110) || lng < -170 || (lng > 160 && lat < 0)) return 'australasian';
  // Sub-Saharan Africa and southern Arabia
  if (lat < 18 && lng >= -20 && lng < 60) return 'afrotropic';
  // South and Southeast Asia, south of the Himalaya / Yangtze
  if (lng >= 66 && lng < 150 && lat > -11 && lat < (lng > 97 ? 30 : 28)) return 'indomalayan';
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

/** Sun altitude above the horizon in degrees (low-precision solar position, ±1°). */
export const sunAltitudeDeg = (date, lat, lng) => sunPositionDeg(date, lat, lng).altitude;

/** 'day' above 4°, 'twilight' (dawn/dusk, golden hour) down to −8°, otherwise 'night'. */
export function daylightAt(date, lat, lng) {
  const alt = sunAltitudeDeg(date, lat, lng);
  if (alt > 4) return 'day';
  if (alt > -8) return 'twilight';
  return 'night';
}

/**
 * Everything the spawn rules and the map palette need about here-and-now.
 * `overrides` (debug panel) can force season / daylight / weather for testing.
 */
export function contextAt({ lat, lng, date = new Date(), elevationM = 0, weather = null, overrides = {}, cover = {} }) {
  const ctx = {
    season: overrides.season || seasonAt(date, lat),
    daylight: overrides.daylight || daylightAt(date, lat, lng),
    zone: climateZone(lat, elevationM),
    realm: realmAt(lat, lng),
    weather: overrides.weather || weather?.condition || null, // 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm'
    tempC: overrides.tempC ?? weather?.tempC ?? null,
    hemisphere: lat < 0 ? 'south' : 'north',
  };
  ctx.ground = groundCover(ctx, cover);
  return ctx;
}

/**
 * Snow and frost follow the real weather, not the calendar: snowing, or at/below snowBelowC →
 * 'snow'; at/below frostBelowC → 'frost'; otherwise null (the season's greens). Never in the tropics.
 * @param {{zone:string, weather:string|null, tempC:number|null}} ctx
 * @param {{snowBelowC?:number, frostBelowC?:number}} cover  CONFIG.WORLD thresholds
 */
export function groundCover({ zone, weather, tempC }, { snowBelowC = 0, frostBelowC = 5 } = {}) {
  if (zone === 'tropical') return null;
  const known = tempC !== null && tempC !== undefined;
  if (weather === 'snow' || (known && tempC <= snowBelowC)) return 'snow';
  if (known && tempC <= frostBelowC) return 'frost';
  return null;
}

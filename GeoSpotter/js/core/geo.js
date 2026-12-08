// Pure geodesy helpers. No DOM, no rendering — safe to port to any engine.

export const EARTH_RADIUS_M = 6371008.8; // mean Earth radius (IUGG)

const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

/**
 * Great-circle distance in metres between two lat/lng points (haversine formula).
 * Accurate to ~0.3% (sphere vs. ellipsoid), which is far below GPS error.
 */
export function haversineM(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Initial bearing from point 1 to point 2, degrees clockwise from north (0–360). */
export function bearingDeg(lat1, lng1, lat2, lng2) {
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lng2 - lng1);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Point reached by moving `distanceM` metres from a start point along `bearing` degrees. */
export function destinationPoint(lat, lng, bearing, distanceM) {
  const δ = distanceM / EARTH_RADIUS_M;
  const θ = toRad(bearing);
  const φ1 = toRad(lat);
  const λ1 = toRad(lng);
  const φ2 = Math.asin(Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ));
  const λ2 =
    λ1 + Math.atan2(Math.sin(θ) * Math.sin(δ) * Math.cos(φ1), Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2));
  return { lat: toDeg(φ2), lng: ((toDeg(λ2) + 540) % 360) - 180 };
}

/** Metres per degree of latitude / longitude at a given latitude (small-distance approximation). */
export function metersPerDegree(lat) {
  const mPerDegLat = (Math.PI / 180) * EARTH_RADIUS_M;
  return { lat: mPerDegLat, lng: mPerDegLat * Math.cos(toRad(lat)) };
}

/** Bounding box {south, west, north, east} of a circle (good enough away from the poles). */
export function bboxAround(lat, lng, radiusM) {
  const m = metersPerDegree(lat);
  const dLat = radiusM / m.lat;
  const dLng = radiusM / Math.max(m.lng, 1e-6);
  return { south: lat - dLat, west: lng - dLng, north: lat + dLat, east: lng + dLng };
}

/** Normalise an angle to [0, 360). */
export const wrap360 = (deg) => ((deg % 360) + 360) % 360;

/** Wrap an angle in radians to (−π, π]. */
export const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Smallest signed difference b - a in degrees, in (-180, 180]. */
export function angleDelta(a, b) {
  let d = wrap360(b) - wrap360(a);
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/** Frame-rate independent exponential smoothing factor (0..1) for a given sharpness (1/s). */
export const smoothingFactor = (sharpness, dtSeconds) => 1 - Math.exp(-sharpness * dtSeconds);

/**
 * Critically damped spring toward a moving target (the same maths as Unity's
 * Mathf.SmoothDamp, Game Programming Gems 4 §1.10). Unlike exponential smoothing,
 * velocity stays continuous when the target jumps, so a GPS correction turns
 * into a gentle curve instead of a dash.
 * @returns {[number, number]} [new value, new velocity]
 */
export function smoothDamp(current, target, velocity, smoothTimeS, dtSeconds) {
  const omega = 2 / Math.max(1e-4, smoothTimeS);
  const x = omega * dtSeconds;
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = current - target;
  const temp = (velocity + omega * change) * dtSeconds;
  return [target + (change + temp) * decay, (velocity - omega * temp) * decay];
}

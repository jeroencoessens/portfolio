// Distances, directions and angles on Earth, and smoothing.

const EARTH_RADIUS_M = 6371008.8; // the mean one (IUGG)

const toRad = (deg) => (deg * Math.PI) / 180;
const toDeg = (rad) => (rad * 180) / Math.PI;

/** Metres between two points, over a sphere. */
export function haversineM(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** From point 1 to point 2, in degrees clockwise from north: [0, 360). */
export function bearingDeg(lat1, lng1, lat2, lng2) {
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lng2 - lng1);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** The point so many metres from this one, in a direction in degrees clockwise from north. */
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

/** Metres in a degree of latitude and of longitude at this latitude. For small distances. */
export function metersPerDegree(lat) {
  const mPerDegLat = (Math.PI / 180) * EARTH_RADIUS_M;
  return { lat: mPerDegLat, lng: mPerDegLat * Math.cos(toRad(lat)) };
}

/** The box round a circle. Not near the poles. */
export function bboxAround(lat, lng, radiusM) {
  const m = metersPerDegree(lat);
  const dLat = radiusM / m.lat;
  const dLng = radiusM / Math.max(m.lng, 1e-6);
  return { south: lat - dLat, west: lng - dLng, north: lat + dLat, east: lng + dLng };
}

/** Degrees, to [0, 360). */
export const wrap360 = (deg) => ((deg % 360) + 360) % 360;

/** Radians, to −π…π. */
export const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** From a to b the short way, in degrees: (−180, 180]. */
export function angleDelta(a, b) {
  let d = wrap360(b) - wrap360(a);
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/** The share of the way to go this frame: the same speed at any frame rate. sharpness: per second. */
export const smoothingFactor = (sharpness, dtSeconds) => 1 - Math.exp(-sharpness * dtSeconds);

/**
 * A spring towards a target that moves: when the target jumps, the speed doesn't. The sums of Unity's Mathf.SmoothDamp, without its limits on speed
 * and overshooting.
 * @returns {[number, number]} value, velocity
 */
export function smoothDamp(current, target, velocity, smoothTimeS, dtSeconds) {
  const omega = 2 / Math.max(1e-4, smoothTimeS);
  const x = omega * dtSeconds;
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = current - target;
  const temp = (velocity + omega * change) * dtSeconds;
  return [target + (change + temp) * decay, (velocity - omega * temp) * decay];
}

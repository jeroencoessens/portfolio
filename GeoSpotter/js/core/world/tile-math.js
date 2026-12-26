// The map's tiles (Web Mercator): which one a point is in, and where in it. Pure; port 1:1.

const M_PER_DEGREE = 111320;
const EQUATOR_M = 40075016.68557849;

/** Fractional tile coordinates of a point at zoom z. */
export function tileXY(lat, lng, z) {
  const n = 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n };
}

/** A point inside tile (z, x, y) at pixel (px, py) of `extent` → {lat, lng}. */
export function tilePixelToLatLng(z, x, y, px, py, extent) {
  const n = 2 ** z;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + py / extent)) / n))) * 180) / Math.PI;
  return { lat, lng: ((x + px / extent) / n) * 360 - 180 };
}

/** How many of a tile's pixels a metre is, in its middle. */
export const pixelsPerMetre = (z, x, y, extent) => (extent * 2 ** z) / (EQUATOR_M * Math.cos((tilePixelToLatLng(z, x, y, 0, extent / 2, extent).lat * Math.PI) / 180));

/** How far a tile is from a point, in tiles (0: the point is in it). from: the point's tileXY. */
export const tilesAway = (from, x, y) => Math.hypot(from.x - Math.min(x + 1, Math.max(x, from.x)), from.y - Math.min(y + 1, Math.max(y, from.y)));

/** A distance at this latitude, in tiles. */
export const inTiles = (metres, lat, z) => tileXY(lat, 0, z).y - tileXY(lat + metres / M_PER_DEGREE, 0, z).y;

/** The tiles that touch a circle, the nearest first: [{x, y}]. */
export function tilesWithin(lat, lng, radiusM, z) {
  const dLat = radiusM / M_PER_DEGREE;
  const dLng = dLat / Math.max(0.05, Math.cos((lat * Math.PI) / 180));
  const [northWest, southEast, from] = [tileXY(lat + dLat, lng - dLng, z), tileXY(lat - dLat, lng + dLng, z), tileXY(lat, lng, z)];
  const tiles = [];
  for (let y = Math.floor(northWest.y); y <= Math.floor(southEast.y); y++) for (let x = Math.floor(northWest.x); x <= Math.floor(southEast.x); x++) tiles.push({ x, y, d: tilesAway(from, x, y) });
  return tiles
    .filter((t) => t.d <= from.y - northWest.y) // not the corners outside the circle
    .sort((a, b) => a.d - b.d)
    .map(({ x, y }) => ({ x, y }));
}

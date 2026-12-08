// The OpenFreeMap vector tiles, fetched and decoded outside the map: biomes (biome-map.js) and
// area names for stamps (area-names.js) read them at a FIXED zoom, so every player gets the same
// answer (the rendered map depends on the view). The URLs are the ones MapLibre loads, so tiles
// usually come from the browser cache.

import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';

const templates = new Map(); // TileJSON URL → Promise<tile URL template>

/** Fractional tile coordinates of a point at zoom z. */
export function tileXY(lat, lng, z) {
  const n = 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n };
}

/** A point inside tile (z, x, y) at pixel (px, py) of `extent` → {lat, lng}. */
export function tilePixelToLatLng(z, x, y, px, py, extent) {
  const n = 2 ** z;
  const fx = (x + px / extent) / n;
  const fy = (y + py / extent) / n;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * fy))) * 180) / Math.PI;
  return { lat, lng: fx * 360 - 180 };
}

const TIMEOUT_MS = 8000; // a stalled phone connection must not hold up a claim or a photo
const timeout = () => (AbortSignal.timeout ? { signal: AbortSignal.timeout(TIMEOUT_MS) } : {});

/** Fetch and decode one tile. Throws on network or HTTP errors, and after TIMEOUT_MS. */
export async function fetchTile(tileJsonUrl, z, x, y) {
  if (!templates.has(tileJsonUrl)) {
    const p = fetch(tileJsonUrl, timeout())
      .then((r) => r.json())
      .then((tj) => tj.tiles[0]);
    p.catch(() => templates.delete(tileJsonUrl)); // try again next time
    templates.set(tileJsonUrl, p);
  }
  const url = (await templates.get(tileJsonUrl)).replace('{z}', z).replace('{x}', x).replace('{y}', y);
  const res = await fetch(url, timeout());
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return new VectorTile(new Pbf(await res.arrayBuffer()));
}

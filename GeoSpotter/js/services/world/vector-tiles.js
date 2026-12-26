// The OpenFreeMap vector tiles, fetched and decoded outside the map: biomes (biome-map.js) and
// area names for stamps (area-names.js) read them at a FIXED zoom, so every player gets the same
// answer (the rendered map depends on the view). The URLs are the ones MapLibre loads, so tiles
// usually come from the browser cache.

import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { fetchOk } from '../base/http.js';

const templates = new Map(); // TileJSON URL → Promise<tile URL template>

const TIMEOUT_MS = 8000; // a stalled phone connection must not hold up a claim or a photo
const get = (url) => fetchOk(url, { timeoutMs: TIMEOUT_MS });

/** Fetch and decode one tile. Throws on network or HTTP errors, and after TIMEOUT_MS. */
export async function fetchTile(tileJsonUrl, z, x, y) {
  if (!templates.has(tileJsonUrl)) {
    const p = get(tileJsonUrl)
      .then((r) => r.json())
      .then((tj) => tj.tiles[0]);
    p.catch(() => templates.delete(tileJsonUrl)); // try again next time
    templates.set(tileJsonUrl, p);
  }
  const url = (await templates.get(tileJsonUrl)).replace('{z}', z).replace('{x}', x).replace('{y}', y);
  return new VectorTile(new Pbf(await (await get(url)).arrayBuffer()));
}

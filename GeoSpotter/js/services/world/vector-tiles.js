// The map's vector tiles, fetched and decoded outside the map, at a zoom of our choice: what MapLibre has depends on the view.
// It loads the same addresses, so they mostly come from the browser's cache.

import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { fetchOk } from '../base/http.js';

const templates = new Map(); // TileJSON URL → Promise<tile URL template>

const TIMEOUT_MS = 8000; // a stalled one keeps the next ones waiting
const get = (url) => fetchOk(url, { timeoutMs: TIMEOUT_MS });

/** Throws on network and HTTP errors, and after TIMEOUT_MS. */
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

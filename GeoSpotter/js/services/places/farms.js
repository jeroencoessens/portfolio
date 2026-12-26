// Factory farms: every verified site of the Animal Farming Atlas in one packed file (about 100 KB on the wire),
// made by tools/build_geospotter_farms.py. It's loaded once; core/places/farms.js reads the area around the player.

import { farmsAround } from '../../core/places/farms.js';
import { fetchOk } from '../base/http.js';

const TIMEOUT_MS = 20000;
const RETRY_MS = 60000;

export class FarmSource {
  /** @param {{url:string}} o  CONFIG.FARMS.DATA_URL */
  constructor({ url }) {
    this.url = url;
    this.cells = null; // null until it's loaded
    this.count = 0;
    this.askedAt = -Infinity;
  }

  /** The farms within `radiusM`, or null while the file isn't here yet (this asks for it, again a minute after a failure). */
  around(lat, lng, radiusM) {
    if (this.cells) return farmsAround(this.cells, lat, lng, radiusM);
    if (performance.now() - this.askedAt > RETRY_MS) this.#load();
    return null;
  }

  async #load() {
    this.askedAt = performance.now();
    try {
      const { cells, count } = await (await fetchOk(this.url, { timeoutMs: TIMEOUT_MS })).json();
      Object.assign(this, { cells, count });
    } catch (err) {
      console.warn('[farms]', err.message);
    }
  }
}

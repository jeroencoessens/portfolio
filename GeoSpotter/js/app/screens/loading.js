// The loading card before the first look at the map.

import { CONFIG } from '../../config.js';
import { hurry } from '../../services/base/pace.js';
import { screens, spawnService } from '../app.js';

const HURRY_MS = 12; // of each frame: nobody sees the map yet, so the world is made faster
let ready = null;

/** Shows it, once, until everything around you stands there, within CONFIG.LOADING. The frame loop has to run meanwhile: it makes the world. */
export function worldReady() {
  ready ??= new Promise((done) => {
    const { MIN_MS, MAX_MS } = CONFIG.LOADING;
    const since = performance.now();
    hurry(HURRY_MS);
    const look = () => {
      const ms = performance.now() - since;
      const { loaded } = spawnService.biomes;
      screens.showLoading(Math.max(loaded, ms / MAX_MS));
      if (ms < MIN_MS || (ms < MAX_MS && (loaded < 1 || !spawnService.settled))) return setTimeout(look, 100);
      console.info(`[start] the world was ready after ${(ms / 1000).toFixed(1)} s (${Math.round(loaded * 100)} % of the map data)`);
      hurry();
      done();
    };
    look();
  });
  return ready.then(() => screens.hideScreens());
}

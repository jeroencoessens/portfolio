// The loading card before the first look at the map.

import { CONFIG } from '../../config.js';
import { hurry } from '../../services/base/pace.js';
import { screens, spawnService } from '../app.js';

const HURRY_MS = 12; // of a frame: behind the loading card the world is made faster
let ready = null; // the first look at the map

/**
 * The loading card, once: until the map data around you is in and everything stands where it belongs (the frame loop
 * already runs behind it), then all screens go. CONFIG.LOADING limits how long.
 */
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

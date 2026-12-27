// The rescue places that don't come from OpenStreetMap: factory farms and symbolic scenes, as places for the map.

import { CONFIG } from '../../config.js';
import { haversineM } from '../../core/base/geo.js';
import { FarmSource } from '../../services/places/farms.js';
import { sources, spawnService } from '../app.js';

const FARMS_EVERY_M = 200; // they're looked up again after this far
export const farms = new FarmSource({ url: CONFIG.FARMS.DATA_URL });
let farmsAt = null; // {lat, lng}: where they were looked up last

/** The farms around this position. True when they're new: not at the first call, the list has to load. */
export function updateFarms(lat, lng) {
  if (farmsAt && haversineM(lat, lng, farmsAt.lat, farmsAt.lng) < FARMS_EVERY_M) return false;
  const found = farms.around(lat, lng, CONFIG.POI.KEEP_RADIUS_M);
  if (!found) return false;
  farmsAt = { lat, lng };
  sources.farms = found.map(({ id, lat: y, lng: x, type }) => ({ id, lat: y, lng: x, kind: 'farm', name: CONFIG.FARMS.TYPES[type].name, source: 'atlas', farm: type }));
  return true;
}

/** The scenes around this position now. True when they're others than before. */
export function updateScenes(lat, lng, now = Date.now()) {
  const scenes = spawnService.scenesAround(lat, lng, now);
  if (scenes.length === sources.scenes.length && scenes.every(({ id }, i) => id === sources.scenes[i].id)) return false;
  sources.scenes = scenes.map(({ id, kind, lat: y, lng: x, expiresAt }) => ({ id, lat: y, lng: x, kind, name: CONFIG.POI_KINDS[kind].label, source: 'scene', expiresAt }));
  return true;
}

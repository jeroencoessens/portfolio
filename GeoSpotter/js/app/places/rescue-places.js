// Rescue places beyond the zoos and sanctuaries of OpenStreetMap: real factory farms (services/places/farms.js) and
// symbolic scenes (core/places/scenes.js: seeded spots that stand for a kind of place, never for what's at that spot).
// This makes places out of them for app/places/places.js; what happens there is app/places/stops.js and app/care/care.js.

import { CONFIG } from '../../config.js';
import { haversineM } from '../../core/base/geo.js';
import { FarmSource } from '../../services/places/farms.js';
import { sources, spawnService } from '../app.js';

const FARMS_EVERY_M = 200; // the farms around you are looked up again after this far
export const farms = new FarmSource({ url: CONFIG.FARMS.DATA_URL });
let farmsAt = null; // where they were last looked up

/** Bring sources.farms up to date for this position. True when they changed (the list itself arrives a little later than the first look). */
export function updateFarms(lat, lng) {
  if (farmsAt && haversineM(lat, lng, farmsAt.lat, farmsAt.lng) < FARMS_EVERY_M) return false;
  const found = farms.around(lat, lng, CONFIG.POI.KEEP_RADIUS_M);
  if (!found) return false;
  farmsAt = { lat, lng };
  sources.farms = found.map(({ id, lat: y, lng: x, type }) => ({ id, lat: y, lng: x, kind: 'farm', name: CONFIG.FARMS.TYPES[type].name, source: 'atlas', farm: type }));
  return true;
}

/** Bring sources.scenes up to date: which scenes are around this position now. */
export function updateScenes(lat, lng, now = Date.now()) {
  sources.scenes = spawnService.scenesAround(lat, lng, now).map(({ id, kind, lat: y, lng: x, expiresAt }) => ({ id, lat: y, lng: x, kind, name: CONFIG.POI_KINDS[kind].label, source: 'scene', expiresAt }));
}

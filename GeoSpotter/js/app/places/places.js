// The places around you: OpenStreetMap or Wikipedia, the map's own tiles, the farms and the symbolic scenes, as one list.

import { clamp } from '../../core/base/maths.js';
import { CONFIG } from '../../config.js';
import { mergePlaces, withoutFarmSheds } from '../../core/places/places.js';
import { WORDS } from '../../data/screens/words.js';
import { game, hud, poiService, sources, spawnService } from '../app.js';
import { publish } from '../map/world-objects.js';
import { settings } from '../base/settings.js';
import { updateFarms, updateScenes } from './rescue-places.js';

/**
 * Overpass or Wikipedia, the map tiles or the farms changed: merge them again (the most trusted source first), each
 * on open land: not in water, not on closed ground (core/world/open-land.js).
 */
export function publishPlaces() {
  const places = mergePlaces(sources.primary, settings.tilePois ? sources.tiles : []);
  sources.places = spawnService.onOpenLand([...withoutFarmSheds(places, sources.farms, CONFIG.FARMS.SAME_SITE_M), ...sources.farms]);
  publish();
}

/** What changes as you walk, or with the time: other farms, and a scene that made room for the next one. */
export function placesHere(mapIsNew = false) {
  const { lat, lng } = game.player;
  updateScenes(lat, lng);
  if (updateFarms(lat, lng) || mapIsNew) publishPlaces();
  else publish();
}

/** New map data: the places it tells about. */
spawnService.on('places', () => {
  sources.tiles = spawnService.biomes.placesAround(game.player.lat, game.player.lng, CONFIG.POI.KEEP_RADIUS_M);
  placesHere(true);
});

poiService.on('pois', ({ pois }) => {
  sources.primary = pois;
  publishPlaces();
});

// Only this is worth a word. A busy server isn't: the map's own places and Wikipedia's fill in.
poiService.on('failed', () => hud.toast(WORDS.toast.noPlaces, { warn: true, ms: 8000 }));

const ENOUGH_PLACES = 12;

/** The spinner while places load, only while there's little around you: later it's topping up, nothing you need to know about. */
export const updateLoader = () => hud.setLoader(sources.places.length < ENOUGH_PLACES ? poiService.state : null);

/** Drawing further also loads further (within reason: big Overpass queries fail more). */
export const applyDrawRadius = () => poiService.setLoadRadius(clamp(settings.drawRadiusM, CONFIG.POI.LOAD_RADIUS_M, CONFIG.POI.MAX_LOAD_RADIUS_M));

// The places around you, as one list: OpenStreetMap or Wikipedia, the map's own tiles, the farms and the symbolic scenes.

import { clamp } from '../../core/base/maths.js';
import { CONFIG } from '../../config.js';
import { mergePlaces, withoutFarmSheds } from '../../core/places/places.js';
import { WORDS } from '../../data/screens/words.js';
import { game, hud, poiService, sources, spawnService } from '../app.js';
import { publish } from '../map/world-objects.js';
import { settings } from '../base/settings.js';
import { updateFarms, updateScenes } from './rescue-places.js';

/** Join the places again, the most trusted source first, each on open land. */
export function publishPlaces() {
  const places = mergePlaces(sources.primary, settings.tilePois ? sources.tiles : []);
  sources.places = spawnService.onOpenLand([...withoutFarmSheds(places, sources.farms, CONFIG.FARMS.SAME_SITE_M), ...sources.farms]);
  publish();
}

/** For every so often: the farms and the scenes are others as you walk, the scenes also with the time. mapIsNew: the tiles' places too */
export function placesHere(mapIsNew = false) {
  const { lat, lng } = game.player;
  const scenes = updateScenes(lat, lng);
  if (updateFarms(lat, lng) || mapIsNew) publishPlaces();
  else if (scenes) publish();
}

spawnService.on('places', () => {
  sources.tiles = spawnService.biomes.placesAround(game.player.lat, game.player.lng, CONFIG.POI.KEEP_RADIUS_M);
  placesHere(true);
});

poiService.on('pois', ({ pois }) => {
  sources.primary = pois;
  publishPlaces();
});

// A busy server isn't worth a word: the map's own places and Wikipedia's fill in.
poiService.on('failed', () => hud.toast(WORDS.toast.noPlaces, { warn: true, ms: 8000 }));

const ENOUGH_PLACES = 12;

/** The spinner, only while there's little around you: later it's topping up. */
export const updateLoader = () => hud.setLoader(sources.places.length < ENOUGH_PLACES ? poiService.state : null);

/** Drawing further loads further, up to a limit: big questions to Overpass fail more. */
export const applyDrawRadius = () => poiService.setLoadRadius(clamp(settings.drawRadiusM, CONFIG.POI.LOAD_RADIUS_M, CONFIG.POI.MAX_LOAD_RADIUS_M));

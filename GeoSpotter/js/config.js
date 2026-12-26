// Every number of the game you can turn, one file per part of it (config/). All of it is plain data: the Unity app gets it as one JSON
// file (its Tools/sync-web.sh). Nothing here is secret: the game only uses services without a key.

import * as collection from './config/collection.js';
import * as film from './config/film.js';
import * as map from './config/map.js';
import * as photo from './config/photo.js';
import * as places from './config/places.js';
import * as progress from './config/progress.js';
import * as walking from './config/walking.js';
import * as wildlife from './config/wildlife.js';
import * as world from './config/world.js';

export const CONFIG = { ...map, ...world, ...wildlife, ...places, ...photo, ...film, ...collection, ...walking, ...progress };

/** What kind of place something on the map is: its icon, what you do there, who waits. */
export const kindOf = (poi) => CONFIG.POI_KINDS[poi.kind] || CONFIG.POI_KINDS.green;

// Every number of the game you can turn, one file per part (config/). Plain data only: the Unity app gets it as one JSON file.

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

/** What kind of place this is: its icon, what you do there, who waits. Not for wildlife. */
export const kindOf = (place) => CONFIG.POI_KINDS[place.kind];

/** What a place that's only in the game says about itself, {LABEL, NOTE}; null for a real one. Only those give a stamp. */
export const madeUp = (place) => (kindOf(place).symbolic ? CONFIG.SCENES : place.kind === 'box' ? CONFIG.BOXES : null);

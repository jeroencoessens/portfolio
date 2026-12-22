// Second POI source: the `poi` layer inside the OpenFreeMap vector tiles that the map already downloads
// (services/biome-map.js reads them at z14). It's OpenStreetMap data too (OpenMapTiles schema: name, class,
// subclass = the original OSM value), so it costs no extra requests, has no rate limit and appears instantly.
// It has fewer details than Overpass (no diet:vegan, no farm buildings), so Overpass stays the primary source.
//
// Only nature and animal places are kept (CURATED + classifyOsm).

import { classifyOsm, placeName, pretty } from './poi-sources.js';

// OSM values we treat like the curated Overpass query (see OVERPASS_FILTERS).
const CURATED = new Set([
  // nature and animal places only (see classifyOsm)
  'zoo', 'aquarium', 'slaughterhouse', 'hunting_stand', 'animal_shelter', 'nature_reserve', 'bird_hide',
  'park', 'garden', 'dog_park', 'picnic_site', 'viewpoint', 'peak', 'spring', 'waterfall', 'fountain', 'drinking_water',
  'cave_entrance', 'beach',
]);

// Green spaces only count when they have a name (same rule as the Overpass query),
// otherwise every private back garden becomes a POI.
const NEEDS_NAME = new Set(['park', 'garden', 'nature_reserve', 'peak', 'beach']);

/**
 * The game's place kind for a feature of the tiles' `poi` layer, or null if it isn't one of ours.
 */
function tilePoiKind(props) {
  const value = props.subclass || props.class;
  if (!CURATED.has(value) || (NEEDS_NAME.has(value) && !props.name)) return null;
  // The tiles keep the OSM value but not its key, so try it under every key
  // the classifier looks at (e.g. 'zoo' → tourism=zoo, 'park' → leisure=park).
  return classifyOsm({ tourism: value, amenity: value, leisure: value, natural: value, industrial: value });
}

/** A feature of the `poi` layer as one of our places, without its id and position, or null. */
export function tilePlace(props) {
  const kind = tilePoiKind(props);
  if (!kind) return null;
  const value = props.subclass || props.class;
  return {
    name: placeName(kind, props['name:latin'] || props.name, pretty(value)),
    kind,
    source: 'tiles',
    tags: { [props.class || 'class']: value },
  };
}

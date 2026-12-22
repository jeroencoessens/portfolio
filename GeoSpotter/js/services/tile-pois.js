// Second POI source: the `poi` layer inside the OpenFreeMap vector tiles that the map
// already downloads. It's OpenStreetMap data too (OpenMapTiles schema: name, class,
// subclass = the original OSM value), so it costs no extra requests, has no rate
// limit and appears instantly. It has fewer details than Overpass (no diet:vegan,
// no farm buildings), so Overpass stays the primary source.
//
// Tiles only exist for what the camera has looked at, so POIs found here are kept
// in memory (until far away) rather than disappearing when you turn around.
//
// Only nature and animal places are kept (CURATED + classifyOsm).

import { haversineM } from '../core/geo.js';
import { osmIdOf } from '../core/places.js';
import { classifyOsm, placeName, pretty } from './poi-sources.js';

// OSM values we treat like the curated Overpass query (see OVERPASS_FILTERS).
const CURATED = new Set([
  // nature and animal places only (see classifyOsm)
  'zoo', 'aquarium', 'slaughterhouse', 'hunting_stand', 'animal_shelter', 'nature_reserve', 'bird_hide',
  'park', 'garden', 'dog_park', 'picnic_site', 'viewpoint', 'peak', 'spring', 'waterfall', 'fountain', 'drinking_water',
  'cave_entrance', 'beach', 'organic',
]);

const RESCAN_M = 100; // after walking this far, places far behind are forgotten

// Green spaces only count when they have a name (same rule as the Overpass query),
// otherwise every private back garden becomes a POI.
const NEEDS_NAME = new Set(['park', 'garden', 'nature_reserve', 'peak', 'beach']);

/**
 * The game's place kind for a feature of the tiles' `poi` layer, or null if it isn't one of ours.
 * Shared with the spawn boost near stops (services/biome-map.js reads the same layer at z14).
 */
export function tilePoiKind(props) {
  const value = props.subclass || props.class;
  if (!CURATED.has(value) || (NEEDS_NAME.has(value) && !props.name)) return null;
  // The tiles keep the OSM value but not its key, so try it under every key
  // the classifier looks at (e.g. 'zoo' → tourism=zoo, 'organic' → shop=organic).
  return classifyOsm({ tourism: value, amenity: value, leisure: value, shop: value, natural: value, industrial: value });
}

export class TilePoiSource {
  constructor(map, { sourceId = 'omt', sourceLayer = 'poi', keepRadiusM = 2000 } = {}) {
    this.map = map;
    this.sourceId = sourceId;
    this.sourceLayer = sourceLayer;
    this.keepRadiusM = keepRadiusM;
    this.enabled = true;
    /** @type {Map<string, object>} */
    this.pois = new Map();
    this.scannedAt = null; // {lat, lng} of the last scan; null = there's something new to read
    map.on('sourcedata', (e) => {
      if (e.sourceId === sourceId && e.tile) this.scannedAt = null;
    });
  }

  setOptions({ enabled = this.enabled }) {
    this.enabled = enabled;
    this.scannedAt = null;
  }

  /**
   * Read POIs from the currently loaded tiles, if a tile came in or you walked on since the last time.
   * Returns true if the set changed.
   */
  scan(lat, lng) {
    if (this.scannedAt && haversineM(lat, lng, this.scannedAt.lat, this.scannedAt.lng) < RESCAN_M) return false;
    this.scannedAt = { lat, lng };
    if (!this.enabled) {
      const had = this.pois.size > 0;
      this.pois.clear();
      return had;
    }
    if (!this.map.getSource(this.sourceId)) return false;
    const before = this.pois.size;
    let added = 0;

    for (const f of this.map.querySourceFeatures(this.sourceId, { sourceLayer: this.sourceLayer })) {
      const props = f.properties || {};
      const kind = tilePoiKind(props);
      if (!kind) continue;
      const osmId = osmIdOf(f.id);
      if (osmId && this.pois.has(osmId)) continue; // seen in another tile (reading a geometry is the slow part)
      if (f.geometry?.type !== 'Point') continue;
      const value = props.subclass || props.class;
      const [pLng, pLat] = f.geometry.coordinates;
      const id = osmId || `tile:${value}:${pLat.toFixed(5)},${pLng.toFixed(5)}`;
      if (this.pois.has(id)) continue;
      this.pois.set(id, {
        id,
        lat: pLat,
        lng: pLng,
        name: placeName(kind, props['name:latin'] || props.name, pretty(value)),
        kind,
        source: 'tiles',
        tags: { [props.class || 'class']: value },
      });
      added++;
    }

    // Forget POIs far behind us.
    let removed = 0;
    for (const [id, p] of this.pois) {
      if (haversineM(lat, lng, p.lat, p.lng) > this.keepRadiusM) {
        this.pois.delete(id);
        removed++;
      }
    }
    return added > 0 || removed > 0 || before !== this.pois.size;
  }

  get list() {
    return [...this.pois.values()];
  }
}


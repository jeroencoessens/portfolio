// Second POI source: the `poi` layer inside the OpenFreeMap vector tiles that the map
// already downloads. It's OpenStreetMap data too (OpenMapTiles schema: name, class,
// subclass = the original OSM value), so it costs no extra requests, has no rate
// limit and appears instantly. It has fewer details than Overpass (no diet:vegan,
// no farm buildings), so Overpass stays the primary source.
//
// Tiles only exist for what the camera has looked at, so POIs found here are kept
// in memory (until far away) rather than disappearing when you turn around.
//
// Only nature and animal places are kept (CURATED + classifyOsm). The old "dense" test
// mode (every shop as a place) was removed when the game turned to nature: seeded
// wildlife spawns now fill quiet areas instead.

import { haversineM } from '../core/geo.js';
import { classifyOsm, pretty } from './poi-sources.js';

// OSM values we treat like the curated Overpass query (see OVERPASS_FILTERS).
const CURATED = new Set([
  // nature and animal places only (see classifyOsm)
  'zoo', 'aquarium', 'butcher', 'slaughterhouse', 'hunting_stand', 'animal_shelter', 'nature_reserve', 'bird_hide',
  'park', 'garden', 'dog_park', 'picnic_site', 'viewpoint', 'peak', 'spring', 'waterfall', 'fountain', 'drinking_water',
  'cave_entrance', 'beach', 'organic',
]);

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
  // the classifier looks at (e.g. 'zoo' → tourism=zoo, 'butcher' → shop=butcher).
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
  }

  setOptions({ enabled = this.enabled }) {
    this.enabled = enabled;
  }

  /** Read POIs from the currently loaded tiles. Returns true if the set changed. */
  scan(lat, lng) {
    if (!this.enabled) {
      const had = this.pois.size > 0;
      this.pois.clear();
      return had;
    }
    if (!this.map.getSource(this.sourceId)) return false;
    const before = this.pois.size;
    let added = 0;

    for (const f of this.map.querySourceFeatures(this.sourceId, { sourceLayer: this.sourceLayer })) {
      if (f.geometry?.type !== 'Point') continue;
      const props = f.properties || {};
      const kind = tilePoiKind(props);
      if (!kind) continue;
      const value = props.subclass || props.class;
      const [pLng, pLat] = f.geometry.coordinates;
      // Feature ids are stable across tiles, so the same POI in two tile buffers dedupes.
      const id = f.id !== undefined ? `tile:${f.id}` : `tile:${value}:${pLat.toFixed(5)},${pLng.toFixed(5)}`;
      if (this.pois.has(id)) continue;
      this.pois.set(id, {
        id,
        lat: pLat,
        lng: pLng,
        name: props['name:latin'] || props.name || pretty(value),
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


/**
 * Merge POI lists, dropping lower-priority duplicates: same normalised name within
 * 60 m, or a POI of the same kind within 15 m, from an earlier (higher-priority) list.
 */
export function mergePois(...lists) {
  const out = [];
  const grid = new Map(); // ~110 m buckets for neighbour lookups
  const cellKey = (lat, lng) => `${Math.floor(lat * 1000)}_${Math.floor(lng * 1000)}`;
  const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9À-ɏ]+/g, '');

  for (const [li, list] of lists.entries()) {
    for (const p of list) {
      const n = norm(p.name);
      let dupe = false;
      const by = Math.floor(p.lat * 1000);
      const bx = Math.floor(p.lng * 1000);
      outer: for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          for (const q of grid.get(`${by + dy}_${bx + dx}`) || []) {
            if (q.id === p.id) { dupe = true; break outer; }
            if (q.li === li) continue; // only dedupe against higher-priority sources
            const d = haversineM(p.lat, p.lng, q.lat, q.lng);
            if ((n && n === norm(q.name) && d < 60) || (d < 15 && p.kind === q.kind)) {
              dupe = true;
              break outer;
            }
          }
        }
      }
      if (dupe) continue;
      out.push(p);
      const k = cellKey(p.lat, p.lng);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push({ id: p.id, lat: p.lat, lng: p.lng, name: p.name, kind: p.kind, li });
    }
  }
  return out;
}

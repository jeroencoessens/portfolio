// Which places exist around the player, when several sources know about them. Pure; port 1:1.
//
// One place = one id, whatever it was read from. Ids decide a lot: whether you've been there, its stamp,
// and which animal waits there (the same one for everyone, core/rescue.js).

import { haversineM } from './geo.js';

const OSM_TYPES = { 1: 'node', 2: 'way', 3: 'relation' };

/**
 * The OpenStreetMap id behind a feature of the map's own tiles, "osm:way/123", or null. Their feature ids
 * are the OSM id × 10, plus 1 for a node, 2 for a way, 3 for a relation (planetiler-openmaptiles), so a
 * place from the tiles gets the same id as the same place from Overpass.
 */
export function osmIdOf(featureId) {
  const type = OSM_TYPES[featureId % 10];
  return type && featureId > 10 ? `osm:${type}/${Math.floor(featureId / 10)}` : null;
}

/** The id of a place in the map's tiles: its OpenStreetMap id, or else its kind and where it is (about 1 m). */
export const tilePlaceId = (featureId, kind, lat, lng) => osmIdOf(featureId) || `tile:${kind}:${lat.toFixed(5)},${lng.toFixed(5)}`;

const SAME_NAME_M = 60;
const SAME_KIND_M = 15;
const plainName = (s) => (s || '').toLowerCase().replace(/[^a-z0-9À-ɏ]+/g, '');

/**
 * One list out of several, the most trusted source first. A place is left out when an id was seen
 * before, or when an earlier source has one of the same name within 60 m or of the same kind within 15 m.
 * @param {...{id:string, lat:number, lng:number, name:string, kind:string}[]} lists
 */
export function mergePlaces(...lists) {
  const out = [];
  const ids = new Set();
  const grid = new Map(); // buckets of 0.001° (about 110 m), to look up neighbours
  const bucket = (y, x) => grid.get(`${y}_${x}`) || [];
  lists.forEach((list, source) => {
    for (const p of list) {
      if (ids.has(p.id)) continue;
      const name = plainName(p.name);
      const y = Math.floor(p.lat * 1000);
      const x = Math.floor(p.lng * 1000);
      const known = [-1, 0, 1].some((dy) =>
        [-1, 0, 1].some((dx) =>
          bucket(y + dy, x + dx).some((q) => {
            if (q.source === source) return false;
            const d = haversineM(p.lat, p.lng, q.lat, q.lng);
            return (name && name === q.name && d < SAME_NAME_M) || (p.kind === q.kind && d < SAME_KIND_M);
          })
        )
      );
      if (known) continue;
      ids.add(p.id);
      out.push(p);
      const key = `${y}_${x}`;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push({ lat: p.lat, lng: p.lng, name, kind: p.kind, source });
    }
  });
  return out;
}

/** The places without the farm sheds (`shed`) that belong to one of the known farms: those are the same site (FARMS.SAME_SITE_M). */
export const withoutFarmSheds = (places, farms, sameSiteM) =>
  places.filter((p) => !p.shed || !farms.some((f) => haversineM(p.lat, p.lng, f.lat, f.lng) <= sameSiteM));

// Stamps: for every real place you claim, and for every area where you claim one or photograph something. An area's name comes from the
// map's tiles and can take seconds: the stamp is there at once, its area follows.

import { kindOf } from '../../config.js';
import { WORDS } from '../../data/screens/words.js';
import { say } from '../../ui/base/format.js';
import { areaNames, collection, game, hud, menus, passport } from '../app.js';
import { later } from '../base/one-at-a-time.js';

/** A symbolic scene is no real place: no stamp. True for a place's first one. */
export function stampPlace(poi) {
  if (kindOf(poi).symbolic) return false;
  const first = passport.stampPlace(poi);
  fileStamp(poi);
  return first;
}

async function fileStamp({ id, lat, lng }) {
  const area = await areaNames.areaAt(lat, lng);
  if (area && passport.setArea(id, area)) announceArea(area);
}

/** Those that couldn't be named then (no tiles, no network) are asked again. */
export const nameStamps = () => passport.unnamed.forEach(fileStamp);

/**
 * This species lives in this area. A first photo in a new one gives you its stamp.
 * @param {{look:string, at:number}|null} photo  the one in the collection that gets the area's name
 */
export async function documentSpecies(entry, { lat, lng }, photo) {
  const area = await areaNames.areaAt(lat, lng);
  if (!area) return; // the map doesn't know (yet): asked again when its page opens
  if (photo) collection.setArea(entry.id, photo.look, photo.at, area);
  if (passport.document(entry.id, area, photo?.at)) announceArea(area);
}

/** The areas of a species' photos that couldn't be named then. */
export function nameAreas(entry) {
  for (const [look, { photo }] of Object.entries(collection.looks(entry.id)))
    if (!photo.area && photo.lat !== undefined) documentSpecies(entry, photo, { look, at: photo.at });
}

function announceArea(area) {
  later(() => hud.toast(say(WORDS.toast.stamp, area.name), { icon: 'ui:stamp', ms: 4000 }));
}

const unstampedNearby = () =>
  game
    .nearestOf((poi) => !poi.spawn && !kindOf(poi).symbolic && !passport.hasPlace(poi.id), 6)
    .map(({ poi: { id, name, kind }, distanceM }) => ({ id, name, kind, distanceM }));

menus.on({ unstampedNearby });

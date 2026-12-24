// Stamps (the field passport): a stamp for every real place you claim, and a postmark for every
// neighbourhood, village or town where you stamp a place or photograph wildlife. The rules are
// in core/passport.js; area names come from the map tiles (services/area-names.js), which can take a
// few seconds: the stamp is there at once, its area follows.

import { areaNames, bubbles, collection, hud, menus, passport } from './app.js';
import { later } from './feedback-queue.js';
import { kindOf, nearestPlaces } from './places.js';
import { screenPointOf } from './rewards.js';
import { AREA_NAMES } from '../data/world-labels.js';

/** Stamp a place you just claimed (a symbolic scene is no real place: no stamp). True for its first stamp. */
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

/** Stamps whose area couldn't be named when you got them (no tiles, no network): asked again when you open your bag. */
export const nameStamps = () => passport.unnamed.forEach(fileStamp);

/** A new stamp flies into the bag. */
export const showStamp = (poi) => bubbles.burst(screenPointOf(poi.id), [{ icon: 'ui:stamp', color: '#c0392b', count: 1, target: 'bag' }]);

/**
 * After a photo: the area documents this species (a first photo in a new area adds its postmark).
 * @param {{look:string, at:number}|null} photo  the photo in the collection that this area belongs to
 */
export async function documentSpecies(entry, { lat, lng }, photo) {
  const area = await areaNames.areaAt(lat, lng);
  if (!area) return; // the map doesn't know (yet): asked again when its page opens
  if (photo) collection.setArea(entry.id, photo.look, photo.at, area);
  if (passport.document(entry.id, area, photo?.at)) announceArea(area);
}

/** The areas of a species' photos that couldn't be named when they were taken (no tiles, no network). */
export function nameAreas(entry) {
  for (const [look, { photo }] of Object.entries(collection.looks(entry.id)))
    if (!photo.area && photo.lat !== undefined) documentSpecies(entry, photo, { look, at: photo.at });
}

function announceArea(area) {
  later(() => hud.toast(`New ${(AREA_NAMES[area.kind] || 'area').toLowerCase()} stamp: ${area.name}`, { icon: 'ui:stamp', ms: 4000 }));
}

/** Places around you without a stamp yet (the greyed stamps in Bag → Stamps). */
const unstampedNearby = () =>
  nearestPlaces((poi) => !poi.spawn && !kindOf(poi).symbolic && !passport.hasPlace(poi.id), 8)
    .map(({ poi, distanceM }) => ({ name: poi.name, kind: poi.kind, distanceM }));

passport.on('changed', () => menus.refresh());
menus.on({ unstampedNearby });

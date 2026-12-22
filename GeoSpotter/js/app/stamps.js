// Stamps (the field passport): a stamp for every real place you claim, and a postmark for every
// neighbourhood, village or town where you stamp a place or photograph wildlife. The rules are
// in core/passport.js; area names come from the map tiles (services/area-names.js), which can take a
// few seconds: the stamp is there at once, its area follows.

import { haversineM } from '../core/geo.js';
import { areaNames, bubbles, game, hud, menus, passport } from './app.js';
import { later } from './feedback-queue.js';
import { kindOf } from './places.js';
import { screenPointOf } from './rewards.js';
import { AREA_NAMES } from '../data/world-labels.js';

/** Stamp a place you just claimed (a symbolic scene is no real place: no stamp). True for its first stamp. */
export function stampPlace(poi) {
  if (kindOf(poi).symbolic) return false;
  const { first } = passport.stampPlace({ id: poi.id, name: poi.name, kind: poi.kind });
  areaNames.areaAt(poi.lat, poi.lng).then((area) => passport.setArea(poi.id, area) && announceArea(area));
  return first;
}

/** A new stamp flies into the bag. */
export const showStamp = (poi) => bubbles.burst(screenPointOf(poi.id), [{ icon: 'ui:stamp', color: '#c0392b', count: 1, target: 'bag' }]);

/** After a photo: the area documents this species (a first photo in a new area adds its postmark). */
export function documentSpecies(entry, at) {
  areaNames.areaAt(at.lat, at.lng).then((area) => passport.document(entry.id, area).newArea && announceArea(area));
}

function announceArea(area) {
  later(() => hud.toast(`New ${(AREA_NAMES[area.kind] || 'area').toLowerCase()} stamp: ${area.name}`, { icon: 'ui:stamp', ms: 4000 }));
}

/** Places around you without a stamp yet (the greyed stamps in Bag → Stamps). */
function unstampedNearby(max = 8) {
  const p = game.player;
  if (!p.hasFix) return [];
  return [...game.pois.values()]
    .filter((poi) => !poi.spawn && !kindOf(poi).symbolic && !passport.hasPlace(poi.id))
    .map((poi) => ({ name: poi.name, kind: poi.kind, distanceM: game.distances.get(poi.id) ?? haversineM(p.lat, p.lng, poi.lat, poi.lng) }))
    .sort((a, b) => a.distanceM - b.distanceM)
    .slice(0, max);
}

passport.on('changed', () => menus.refresh());
menus.on({ unstampedNearby });

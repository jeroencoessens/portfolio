// Stamps (the field passport): a stamp for every real place you claim, and a postmark for every
// neighbourhood, village or town where you stamp a place or photograph wildlife. The rules are
// in core/passport.js; area names come from the map tiles (services/area-names.js).

import { haversineM } from '../core/geo.js';
import { areaNames, bubbles, game, hud, menus, passport } from './app.js';
import { screenPointOf } from './rewards.js';

const AREA_WORD = { city: 'city', town: 'town', village: 'village', hamlet: 'hamlet', suburb: 'neighbourhood', quarter: 'quarter' };

/** After a claim: stamp the place (a stamp flies into the bag the first time). */
export async function stampPlace(poi) {
  const area = await areaNames.areaAt(poi.lat, poi.lng);
  const { first, newArea } = passport.stampPlace({ id: poi.id, name: poi.name, kind: poi.kind }, area);
  if (first) await bubbles.burst(screenPointOf(poi.id), [{ icon: 'ui:stamp', color: '#c0392b', count: 1, target: 'bag' }]);
  if (newArea) announceArea(area);
}

/** After a photo: the area documents this species (a first photo in a new area adds its postmark). */
export async function documentSpecies(entry, at) {
  const area = await areaNames.areaAt(at.lat, at.lng);
  if (passport.document(entry.id, area).newArea) announceArea(area);
}

function announceArea(area) {
  hud.toast(`New ${AREA_WORD[area.kind] || 'area'} stamp: ${area.name}`, { icon: 'ui:stamp', ms: 4000 });
}

/** Places around you without a stamp yet (the greyed stamps in Bag → Stamps). */
function unstampedNearby(max = 8) {
  const p = game.player;
  if (!p.hasFix) return [];
  return [...game.pois.values()]
    .filter((poi) => !poi.spawn && !passport.hasPlace(poi.id))
    .map((poi) => ({ name: poi.name, kind: poi.kind, distanceM: game.distances.get(poi.id) ?? haversineM(p.lat, p.lng, poi.lat, poi.lng) }))
    .sort((a, b) => a.distanceM - b.distanceM)
    .slice(0, max);
}

passport.on('changed', () => menus.refresh());
menus.on({ unstampedNearby });

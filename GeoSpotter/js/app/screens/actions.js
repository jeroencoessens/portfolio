// The one action button, and taps on the map: photograph wildlife in reach, or quickly visit or free the place in reach; a tap on a
// place opens its card, near or far. The show of what it paid isn't part of it: you can go on at once.

import { CONFIG } from '../../config.js';
import { WORDS } from '../../data/screens/words.js';
import { away } from '../../ui/base/format.js';
import { app, flight, game, hud } from '../app.js';
import { exclusive } from '../base/one-at-a-time.js';
import { select, thingInReach } from '../map/in-reach.js';
import { mapReady } from '../map/map.js';
import { isHidden } from '../map/world-objects.js';
import { observe } from '../photo/photo.js';
import { claimQuick, openPlace } from '../places/stops.js';

/**
 * The bottom action button (or a tap on something in reach).
 * @param {string} [shown]  the id the button is about: it's redrawn a few times a second, so something else can be nearer by now
 */
export function act(shown) {
  const poi = shown ? game.pois.get(shown) : thingInReach();
  if (!poi || !game.isNear(poi.id)) return;
  return exclusive(() => (poi.spawn ? observe(poi) : claimQuick(poi)));
}

/** Tap on a place on the map (in reach or not): its card opens full screen. */
export const tapPlace = (poi) => exclusive(() => openPlace(poi));

let walking = 0;
/** Demo mode: walk there. Not at once: it may be the first of two taps, to zoom. */
function walkTo(lat, lng) {
  clearTimeout(walking);
  if (app.mode === 'sim') walking = setTimeout(() => app.sim.walkTo(lat, lng), CONFIG.CAMERA.TAP_ZOOM.MS);
}

/** Wildlife out of reach says how far it is, and demo mode walks there; as it does to empty ground. */
function onTap({ x, y, lat, lng }) {
  flight.land(); // you're on to the next thing
  const hit = app.layer.objects.pick(x, y);
  if (!hit || hit.source === 'decoy') return walkTo(lat, lng);
  if (!hit.spawn) return tapPlace(hit);
  if (game.isNear(hit.id)) {
    select(hit.id);
    return act();
  }
  const far = away(game.distances.get(hit.id));
  hud.toast(isHidden(hit) ? `${WORDS.hud.who} ${far}` : far, { icon: 'ui:footprints', ms: 1600 });
  walkTo(hit.lat, hit.lng);
}

mapReady.then(({ mapView }) => {
  mapView.on('tap', onTap);
  mapView.on('zoomtap', () => clearTimeout(walking)); // it was for the camera
});

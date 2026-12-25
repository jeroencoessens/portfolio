// The map and the 3D layer, created once at the first known position. MapLibre and three.js
// are imported lazily: if the CDN or WebGL fails, the intro and error screens still work.

import { CONFIG } from '../config.js';
import { WORDS } from '../data/words.js';
import { away } from '../ui/format.js';
import { app, flight, game, hud, screens } from './app.js';
import { applyEnvironment, paletteNow, refreshWorld, setTopColor } from './environment.js';
import { act, tapPlace } from './actions.js';
import { select } from './hud.js';
import { syncBuddy } from './buddy.js';
import { isHidden } from './places.js';
import { settings } from './saves.js';

let creating = null;

/** Create the map + 3D layer (once). Resolves false if WebGL or the libraries fail. */
export function ensureMap(lat, lng) {
  creating ??= create(lat, lng);
  return creating;
}

async function create(lat, lng) {
  let MapView;
  let ThreeLayer;
  try {
    ({ MapView } = await import('../render/map-view.js'));
    ({ ThreeLayer } = await import('../render/three-layer.js'));
  } catch (err) {
    console.error(err);
    screens.showError('webgl', `couldn't load the 3D libraries: ${err.message}`);
    return false;
  }
  let mapView;
  try {
    refreshWorld(true, { lat, lng });
    mapView = new MapView(document.getElementById('map'), CONFIG, { lat, lng }, paletteNow());
    mapView.dragRotateSign = (settings.reverseDrag ? -1 : 1) * CONFIG.CAMERA.DRAG_ROTATE_SIGN;
    mapView.dragSensitivity = settings.dragSensitivity;
    mapView.zoomSensitivity = settings.zoomSensitivity;
  } catch (err) {
    console.error(err);
    screens.showError('webgl', err.message);
    return false;
  }
  const layer = new ThreeLayer(CONFIG);
  layer.setOrigin(lat, lng);
  app.mapView = mapView;
  app.layer = layer;

  // Add the 3D layer as soon as the style is parsed (don't wait for every tile).
  mapView.map.once('style.load', () => {
    mapView.map.addLayer(layer);
    if (!settings.terrain) mapView.setTerrainEnabled(false);
    mapView.setTransitVisible(settings.transit);
    applyEnvironment();
  });
  syncBuddy();
  mapView.map.on('error', (e) => console.warn('[map]', e.error?.message || e));
  mapView.on('topcolor', ({ css }) => setTopColor(css)); // the status bar follows the map's top edge
  mapView.on('tap', onTap);
  mapView.on('zoomtap', () => clearTimeout(walking)); // it was for the camera
  return true;
}

let walking = 0;
/** Demo mode: walk there. Not at once: it may be the first of two taps, to zoom. */
function walkTo(lat, lng) {
  clearTimeout(walking);
  if (app.mode === 'sim') walking = setTimeout(() => app.sim.walkTo(lat, lng), CONFIG.CAMERA.TAP_ZOOM.MS);
}

/**
 * Tap on the map: a place opens its card (near or far); wildlife in reach opens Observe, out of
 * reach says how far it is. Empty ground: walk there in demo mode.
 */
function onTap({ x, y, lat, lng }) {
  flight.land(); // you're on to the next thing
  const hit = app.layer.objects.pick(x, y);
  if (hit && hit.source !== 'decoy') {
    if (!hit.spawn) return tapPlace(hit);
    if (game.isNear(hit.id)) {
      select(hit.id);
      act();
    } else {
      const far = away(game.distances.get(hit.id));
      hud.toast(isHidden(hit) ? `${WORDS.hud.who} ${far}` : far, { icon: 'ui:footprints', ms: 1600 });
      walkTo(hit.lat, hit.lng);
    }
    return;
  }
  walkTo(lat, lng);
}

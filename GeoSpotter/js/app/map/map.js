// The map and its 3D layer, made once at the first known position. MapLibre and three.js are imported only then: without the CDN or WebGL
// the intro and the error screens still work.

import { setMapTopColor } from '../../ui/base/status-bar.js';
import { app, screens } from '../app.js';
import { settings } from '../base/settings.js';
import { applyEnvironment, paletteNow, refreshWorld } from '../world/environment.js';

let creating = null;
let ready;
/** Resolves with {mapView, layer} once they're there. */
export const mapReady = new Promise((resolve) => (ready = resolve));

/** Make them, once. Resolves false when WebGL or the libraries fail. */
export function ensureMap(lat, lng) {
  creating ??= create(lat, lng).catch((err) => {
    console.error(err);
    screens.showError(document.createElement('canvas').getContext('webgl2') ? 'load' : 'webgl', err.message);
    return false;
  });
  return creating;
}

async function create(lat, lng) {
  const { MapView } = await import('../../render/map/map-view.js');
  const { ThreeLayer } = await import('../../render/map/three-layer.js');
  refreshWorld(true, { lat, lng });
  const mapView = new MapView(document.getElementById('map'), { lat, lng }, paletteNow());
  mapView.dragRotateSign = settings.reverseDrag ? -1 : 1;
  mapView.dragSensitivity = settings.dragSensitivity;
  mapView.zoomSensitivity = settings.zoomSensitivity;
  const layer = new ThreeLayer();
  layer.setOrigin(lat, lng);
  Object.assign(app, { mapView, layer });

  // As soon as the style is parsed: 'load' would wait for every tile.
  mapView.map.once('style.load', () => {
    mapView.map.addLayer(layer);
    if (!settings.terrain) mapView.setTerrainEnabled(false);
    mapView.setTransitVisible(settings.transit);
    applyEnvironment();
  });
  mapView.map.on('error', (e) => console.warn('[map]', e.error?.message || e));
  mapView.on('topcolor', ({ css }) => setMapTopColor(css));
  ready({ mapView, layer });
  return true;
}

// Going somewhere without walking, to test. And what the GPS said on a real walk, as a file.

import { CONFIG } from '../../config.js';
import { findPlace } from '../../services/world/geocoder.js';
import { requestCompassPermission } from '../../services/world/gps-provider.js';
import { downloadJson } from '../../ui/debug/device.js';
import { app, filter, hud, view } from '../app.js';
import { startSim } from '../world/location.js';

/** Put the player somewhere, in demo mode. */
export function goTo({ lat, lng, name }) {
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return hud.toast('Those coordinates are out of range.', { warn: true });
  hud.toast(`Moved to ${name}`);
  if (app.mode === 'sim' && app.sim) {
    app.sim.teleport(lat, lng);
    view.snap = true;
  } else {
    startSim({ lat, lng });
  }
}

/** To "lat, lng", or a place by its name. */
export async function search(q) {
  const m = q.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (m) return goTo({ lat: Number(m[1]), lng: Number(m[2]), name: `${m[1]}, ${m[2]}` });
  try {
    const place = await findPlace(CONFIG.SIM.GEOCODER_URL, q);
    if (!place) return hud.toast(`No place found for “${q}”.`, { warn: true });
    goTo(place);
  } catch (err) {
    hud.toast(`Search failed (${err.message}).`, { warn: true });
  }
}

/** Demo mode from your real position. */
export function walkFromRealPosition() {
  if (app.mode === 'gps' && filter.hasEstimate) return goTo({ lat: filter.lat, lng: filter.lng, name: 'your real position' });
  if (app.lastGps) return goTo({ ...app.lastGps, name: 'your last GPS position' });
  if (!('geolocation' in navigator) || !window.isSecureContext) return hud.toast('Location is not available here.', { warn: true });
  hud.toast('Getting your position…', { sticky: true });
  requestCompassPermission();
  navigator.geolocation.getCurrentPosition(
    (pos) => goTo({ lat: pos.coords.latitude, lng: pos.coords.longitude, name: 'your real position' }),
    (err) => hud.toast(`Couldn't get your position (${err.message}).`, { warn: true }),
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }
  );
}

/** The fixes, raw and filtered, as a file: to tune the filter with. */
export function exportGpsLog() {
  if (!app.gpsLog.length) return hud.toast('No GPS fixes recorded yet. Play in GPS mode first.');
  const data = {
    app: 'GeoSpotter',
    exportedAt: new Date().toISOString(),
    userAgent: navigator.userAgent,
    filterConfig: CONFIG.GEO,
    fixes: app.gpsLog, // lat/lng = raw from the device, fLat/fLng = after the Kalman filter
  };
  downloadJson(`geospotter-gps-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`, data);
}

// Going somewhere without walking (the debug panel, and window.geospotter): a place by its name, coordinates, or your real position
// in demo mode. And what the GPS said on a real walk, as a file.

import { CONFIG } from '../../config.js';
import { fetchOk } from '../../services/base/http.js';
import { requestCompassPermission } from '../../services/world/gps-provider.js';
import { downloadJson } from '../../ui/debug/device.js';
import { app, filter, hud, view } from '../app.js';
import { startSim } from '../world/location.js';

/** Jump the (simulated) player somewhere. Switches to demo mode if needed. */
export function goTo({ lat, lng, name }) {
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return hud.toast('Those coordinates are out of range.', { warn: true });
  // Toast first: landing next to a place can trigger a reward popup, which should win.
  hud.toast(`Moved to ${name}`);
  if (app.mode === 'sim' && app.sim) {
    app.sim.teleport(lat, lng);
    view.snap = true;
  } else {
    startSim({ lat, lng });
  }
}

/** Debug search: "lat, lng" or a place name (OpenStreetMap Nominatim, max 1 request/s). */
export async function search(q) {
  const m = q.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (m) return goTo({ lat: Number(m[1]), lng: Number(m[2]), name: `${m[1]}, ${m[2]}` });
  try {
    const url = `${CONFIG.SIM.GEOCODER_URL}?${new URLSearchParams({ q, format: 'jsonv2', limit: '1' })}`;
    const [hit] = await (await fetchOk(url, { timeoutMs: 15000, headers: { 'Accept-Language': navigator.language || 'en' } })).json();
    if (!hit) return hud.toast(`No place found for “${q}”.`, { warn: true });
    goTo({ lat: Number(hit.lat), lng: Number(hit.lon), name: hit.display_name.split(',').slice(0, 2).join(',') });
  } catch (err) {
    hud.toast(`Search failed (${err.message}).`, { warn: true });
  }
}

/** Switch to demo mode at your real position, so you can test nearby places without walking. */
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

/** Download the raw + filtered fixes as JSON (debug panel → Tools), to tune the filter offline. */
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

// The real world around the player: season, daylight, climate, region and weather
// (core/world.js + Open-Meteo), and how the map and 3D scene show it.

import { CONFIG } from '../config.js';
import { contextAt } from '../core/world.js';
import { paletteFor } from '../render/map-style.js';
import { SEASON_ICON, DAYLIGHT_ICON, WEATHER_ICON } from '../data/world-labels.js';
import { app, game, hud, weather, world } from './app.js';

/** Map palette for here and now. Snow and frost follow the weather and temperature, not the calendar. */
export const paletteNow = () => paletteFor({ ...world.ctx, snowBelowC: CONFIG.WORLD.SNOW_BELOW_C, frostBelowC: CONFIG.WORLD.FROST_BELOW_C });

/** Map palette + 3D scene (light, rain/snow, snow caps and ice) for the current context. */
export function applyEnvironment() {
  if (!world.ctx || !app.mapView) return;
  const P = paletteNow();
  app.mapView.setPalette(P);
  app.layer?.setEnvironment({ daylight: world.ctx.daylight, weather: world.ctx.weather, snowy: P.key === 'snow' });
  if (!top.map) setTopColor(P.fog); // until the first frame is sampled (sampleTopColor)
}

// --- The colour at the top of the screen (the status bar) -------------------------------------
// iOS 26+ ignores theme-color in Safari and colours its bars from the page instead: the background
// of a full-width fixed element at the top edge, else <body>'s background. Some iOS builds also
// draw an opaque status bar in the home-screen app despite black-translucent (WebKit bug 301994).
// So the page background, theme-color (older iOS, Android, desktop) and full-screen views all
// follow what is actually drawn at the top: the map's own pixels, sampled every few seconds.
const top = { map: null, view: null, applied: '', sampledAt: 0 };
const pixel = new Uint8Array(4);

function applyTopColor() {
  const c = top.view || top.map;
  if (!c || c === top.applied) return;
  top.applied = c;
  document.body.style.backgroundColor = c;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c);
}

/** The map's colour at the top edge (from sampleTopColor, or the palette before the first frame). */
export function setTopColor(css) {
  top.map = css;
  applyTopColor();
}

/** A full-screen view (photo game, place card) sets its top colour while open; null gives it back to the map. */
export function setViewTopColor(css) {
  top.view = css || null;
  applyTopColor();
}

/**
 * Read the map's pixels just under the top edge (call from the map's 'render' event, when the
 * frame is still in the drawing buffer). Three points across, averaged, at most every 2 s.
 */
export function sampleTopColor(map) {
  const now = performance.now();
  if (now - top.sampledAt < 2000) return;
  top.sampledAt = now;
  try {
    const canvas = map.getCanvas();
    const gl = canvas.getContext('webgl2');
    if (!gl || gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) !== null) return; // only the screen's own buffer
    const y = canvas.height - 1 - Math.round(6 * (window.devicePixelRatio || 1));
    let r = 0;
    let g = 0;
    let b = 0;
    for (const fx of [0.3, 0.5, 0.7]) {
      gl.readPixels(Math.round(canvas.width * fx), y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      r += pixel[0];
      g += pixel[1];
      b += pixel[2];
    }
    if (!r && !g && !b) return; // nothing drawn yet
    const hex = (v) => Math.round(v / 3).toString(16).padStart(2, '0');
    setTopColor(`#${hex(r)}${hex(g)}${hex(b)}`);
  } catch {
    /* a lost context: keep the last colour */
  }
}

/** For the copied log: what the page did about the status bar. */
export const topColorInfo = () => ({ map: top.map, view: top.view, applied: top.applied });

/** Context button: the season, with time of day (or rain/snow) as a badge. */
function refreshContextButton() {
  const c = world.ctx;
  if (!c) return;
  const wet = c.weather === 'rain' || c.weather === 'snow' || c.weather === 'storm';
  hud.setContextButton(SEASON_ICON[c.season], wet ? WEATHER_ICON[c.weather] : DAYLIGHT_ICON[c.daylight]);
}

/**
 * Recompute where/when we are (cheap; every few seconds, or now with force). Recolours the
 * map when something changed, and feeds the spawn rules.
 */
export function refreshWorld(force = false, at = game.player.hasFix ? game.player : null) {
  if (!at) return;
  const now = Date.now();
  if (!force && now - world.at < 5000) return;
  world.at = now;
  const { layer, mapView } = app;
  const elevationM = layer && mapView?.terrainEnabled ? layer.elevationAt(at.lat, at.lng) / CONFIG.TERRAIN.EXAGGERATION : 0;
  world.ctx = contextAt({ lat: at.lat, lng: at.lng, elevationM, weather: weather.current, overrides: world.overrides });
  weather.update(at.lat, at.lng).then((w) => {
    if (w && !world.overrides.weather && world.ctx && world.ctx.weather !== w.condition) refreshWorld(true);
  });
  applyEnvironment();
  refreshContextButton();
}

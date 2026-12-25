// The real world around the player: season, daylight, climate, region and weather
// (core/world.js + Open-Meteo), and how the map and 3D scene show it.

import { CONFIG } from '../config.js';
import { paletteFor } from '../core/atmosphere.js';
import { haversineM } from '../core/geo.js';
import { contextAt } from '../core/world.js';
import { ATMOSPHERE } from '../data/atmosphere.js';
import { REGIONS } from '../data/regions.js';
import { SEASON_ICON, DAYLIGHT_ICON, WEATHER_ICON } from '../data/world-labels.js';
import { paintStatusBar } from '../ui/status-bar.js';
import { app, game, hud, weather, world } from './app.js';

/** Map palette for here and now. Snow and frost follow the weather and temperature, not the calendar. */
export const paletteNow = () => paletteFor(world.ctx, ATMOSPHERE);

/** Map palette + 3D scene (light, rain/snow, snow caps and ice) for the current context. */
export function applyEnvironment() {
  if (!world.ctx || !app.mapView) return;
  const P = paletteNow();
  app.mapView.setPalette(P);
  app.layer?.setEnvironment(world.ctx);
  if (!top.map) setTopColor(P.fog); // until the first frame is sampled (sampleTopColor)
}

// --- The colour at the top of the screen (the status bar, ui/status-bar.js) ---------------------
// It follows what is drawn at the top: the map's own pixels (MapView 'topcolor', every few
// seconds), or a full-screen view's colour while one is open (the photo's sky, the place card).
const top = { map: null, view: null, applied: '' };

function applyTopColor() {
  const c = top.view || top.map;
  if (!c || c === top.applied) return;
  top.applied = c;
  paintStatusBar(c);
}

/** The map's colour at the top edge (sampled by MapView, or the palette's fog before the first frame). */
export function setTopColor(css) {
  top.map = css;
  applyTopColor();
}

/** A full-screen view (photo game, place card) sets its top colour while open; null gives it back to the map. */
export function setViewTopColor(css) {
  top.view = css || null;
  applyTopColor();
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

const EVERY_MS = 5000;
const FAR_M = 2000; // a jump of this much, and the wildlife of where you were would come in first

/**
 * Recompute where/when we are (cheap; every few seconds, at once when you're suddenly somewhere else, or now with force).
 * Recolours the map when something changed, and feeds the spawn rules.
 */
export function refreshWorld(force = false, at = game.player.hasFix ? game.player : null) {
  if (!at) return;
  const now = Date.now();
  if (!force && now - world.at < EVERY_MS && haversineM(world.from.lat, world.from.lng, at.lat, at.lng) < FAR_M) return;
  world.at = now;
  world.from = { lat: at.lat, lng: at.lng };
  const { layer, mapView } = app;
  const elevationM = layer && mapView?.terrainEnabled ? layer.elevationAt(at.lat, at.lng) / CONFIG.TERRAIN.EXAGGERATION : 0;
  world.ctx = contextAt({ lat: at.lat, lng: at.lng, elevationM, weather: weather.current, overrides: world.overrides }, CONFIG.WORLD, REGIONS);
  weather.update(at.lat, at.lng).then((w) => {
    if (w && !world.overrides.weather && world.ctx && world.ctx.weather !== w.condition) refreshWorld(true);
  });
  applyEnvironment();
  refreshContextButton();
}

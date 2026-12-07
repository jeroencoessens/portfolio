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
  // The browser bar (and Android's status bar in the home-screen app) takes the sky's colour.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', P.sky);
}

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

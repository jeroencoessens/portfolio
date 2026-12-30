// The real world around you: season, daylight, climate, region and weather, and how the map shows it.

import { CONFIG } from '../../config.js';
import { paletteFor } from '../../core/world/atmosphere.js';
import { haversineM } from '../../core/base/geo.js';
import { contextAt, signOf } from '../../core/world/world.js';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';
import { REGIONS } from '../../data/world/regions.js';
import { SEASON_ICON, DAYLIGHT_ICON, WEATHER_ICON } from '../../data/world/world-labels.js';
import { setMapTopColor, topColors } from '../../ui/base/status-bar.js';
import { app, game, hud, weather, world } from '../app.js';

export const paletteNow = () => paletteFor(world.ctx, ATMOSPHERE);

/** Show world.ctx: the map's colours, and the light, rain and snow in the 3D layer. */
export function applyEnvironment() {
  if (!world.ctx || !app.mapView) return;
  const P = paletteNow();
  app.mapView.setPalette(P);
  app.layer?.setEnvironment(world.ctx, P);
  if (!topColors().map) setMapTopColor(P.fog); // until the first frame is sampled (MapView 'topcolor')
}

const SIGNS = { season: SEASON_ICON, daylight: DAYLIGHT_ICON, weather: WEATHER_ICON };

function refreshContextButton() {
  if (!world.ctx) return;
  const [what, which] = signOf(world.ctx);
  hud.setContextButton(SIGNS[what][which], which);
}

const EVERY_MS = 5000;
const FAR_M = 2000; // a jump of this much counts at once, or the wildlife of where you were would come in first

/** Work out where and when you are, and show it: every few seconds, at once after a jump or with force. at: null = no position yet. */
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

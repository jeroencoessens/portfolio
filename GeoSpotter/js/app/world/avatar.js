// You on the map: how fast you go, and where you and the camera are drawn, smoother than the fixes come in.

import { CONFIG } from '../../config.js';
import { clamp } from '../../core/base/maths.js';
import { angleDelta, metersPerDegree, smoothDamp, smoothingFactor, wrap360 } from '../../core/base/geo.js';
import { app, filter, game, view } from '../app.js';

const STALE_MS = 10000; // a phone that lies still may not send fixes at all

/** How fast you go now (m/s): with GPS what the filter makes of it, as long as fixes come in. */
export function speedNow() {
  if (app.mode !== 'gps') return game.player.speedMps;
  return Date.now() - filter.receivedAt < STALE_MS ? filter.speedMps : 0;
}

/** Too fast to photograph anything? Never in demo mode. */
export const tooFast = () => app.mode === 'gps' && speedNow() > CONFIG.SPAWNS.MAX_OBSERVE_SPEED_MPS;

/**
 * Move what's drawn of you to where you are, and turn it. With GPS it aims at where the filter predicts you are now, and glides there on a spring.
 * @returns {number|null} the heading it turns to; null = it keeps the last one
 */
export function followAvatar(now, dt) {
  const p = game.player;
  if (view.snap || app.mode === 'sim') {
    if (view.snap) view.elevSnap = true; // the camera's height jumps too
    view.lat = p.lat;
    view.lng = p.lng;
    view.vN = 0;
    view.vE = 0;
    view.snap = false;
  } else {
    const aim = filter.predict(CONFIG.GEO.PREDICT_MAX_S) || p;
    const m = metersPerDegree(view.lat);
    // Softer while you stand still: all movement is noise then.
    const C = CONFIG.CAMERA;
    const walk = clamp((filter.speedMps - 0.3) / 0.7);
    const T = C.REST_SMOOTH_TIME_S + (C.FOLLOW_SMOOTH_TIME_S - C.REST_SMOOTH_TIME_S) * walk;
    let dN;
    let dE;
    [dN, view.vN] = smoothDamp(0, (aim.lat - view.lat) * m.lat, view.vN, T, dt);
    [dE, view.vE] = smoothDamp(0, (aim.lng - view.lng) * m.lng, view.vE, T, dt);
    view.lat += dN / m.lat;
    view.lng += dE / m.lng;
  }
  // The camera turns around this height. A big jump means that elevation data just arrived: then it jumps too, or it would sit in a hill.
  const ground = (view.groundM = app.layer.elevationAt(view.lat, view.lng));
  if (view.elevSnap || Math.abs(ground - view.elevation) > 15) view.elevation = ground;
  else view.elevation += (ground - view.elevation) * smoothingFactor(CONFIG.CAMERA.ELEVATION_SHARPNESS, dt);
  view.elevSnap = false;

  // The compass while it's fresh, else the way you go, else the last one.
  let target = null;
  if (app.mode === 'gps' && view.compassHeading !== null && now - view.compassAt < 1500) {
    target = view.compassHeading;
    view.headingSource = 'compass';
  } else if (p.headingDeg !== null && (app.mode === 'sim' ? p.speedMps > 0 : true)) {
    target = p.headingDeg;
    view.headingSource = app.mode === 'sim' ? 'movement' : 'gps course';
  }
  if (target !== null) view.heading = wrap360(view.heading + angleDelta(view.heading, target) * smoothingFactor(10, dt));
  return target;
}

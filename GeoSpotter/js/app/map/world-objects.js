// Everything on the map you can walk up to: tells the game what there is, chooses what's drawn, and keeps how each one looks current.

import { CONFIG, kindOf } from '../../config.js';
import { haversineM } from '../../core/base/geo.js';
import { FULL, recognised, renderSet } from '../../core/map/render-set.js';
import { app, collection, game, lookout, movement, progress, sources, view } from '../app.js';
import { rescueWaiting } from '../care/care.js';
import { settings } from '../base/settings.js';
import { buddySenses } from '../walking/buddy.js';

/** Is there something to do here now (a photo, a visit, a rescue)? In reach or not. */
export const actionable = (poi) => (poi.spawn ? !collection.isCollected(poi.spawn.instance) : progress.canAct(poi));

// In reach, with something to do: a stop you just visited isn't.
const readyHere = (poi) => game.isNear(poi.id) && actionable(poi);

/** Your buddy notices it, also out of reach. */
const isSensed = (poi) => !!poi.spawn && buddySenses(poi.spawn.entry, game.distances.get(poi.id)) && actionable(poi);

/** Of a species you look out for, and you haven't photographed this one. */
export const isSought = (poi) => !!poi.spawn && lookout.has(poi.spawn.entry.id) && actionable(poi);

/** Too far away to tell what animal it is: a dark shape. What you look out for you'd know anywhere. */
export const isHidden = (poi) => !!poi.spawn?.who && !view.recognised.has(poi.spawn.who) && !isSought(poi);

/** How it looks now (render/map/map-objects.js setState). */
const visualState = (poi) => ({
  near: readyHere(poi),
  spent: progress.isSpent(poi),
  visited: progress.visitedFraction(poi),
  sensed: isSensed(poi),
  sought: isSought(poi),
  led: view.led.has(poi.id),
  hidden: isHidden(poi),
  rescue: rescueWaiting(poi),
});

game.on('poi:enter', ({ poi }) => {
  if (poi.spawn) view.recognised.add(poi.spawn.who);
  app.layer?.objects.setState(poi.id, { near: actionable(poi), hidden: false });
  if (view.levels.get(poi.id) !== FULL) view.renderSetAt = null; // in reach: a full model from the next frame on
});
game.on('poi:exit', ({ poi }) => app.layer?.objects.setState(poi.id, { near: false }));

progress.on('reward', ({ poi }) => {
  if (!poi) return;
  app.layer?.objects.celebrate(poi.id);
  refreshVisualState(poi);
});
// Another buddy or a closer bond notices other animals, and one you took in doesn't wait at its place any more.
movement.on('changed', () => refreshVisualStates());

/** Tell the game what's around, after one of the `sources` changed. */
export function publish() {
  game.setPois([...sources.places, ...sources.scenes, ...sources.spawns, ...sources.roamers]);
  refreshRenderSet(true);
}

// --- what's drawn ---

/** How everything drawn looks, again: it changes with the time too (a stop you visited gets its colour back). */
export function refreshVisualStates() {
  if (!app.layer) return;
  for (const { poi } of app.layer.objects.list) refreshVisualState(poi);
}

const refreshVisualState = (poi) => app.layer?.objects.setState(poi.id, visualState(poi));

/** Choose what's drawn, in how much detail, and which animals you recognise. Every frame; without `force` only after you moved a bit. */
export function refreshRenderSet(force = false) {
  const { layer } = app;
  if (!layer || !game.player.hasFix) return;
  const p = game.player;
  if (!force && view.renderSetAt && haversineM(p.lat, p.lng, view.renderSetAt.lat, view.renderSetAt.lng) < 20) return;
  view.renderSetAt = { lat: p.lat, lng: p.lng };
  const things = new Map();
  const animals = [];
  const add = (poi, d) => {
    const sure = game.isNear(poi.id) || isSensed(poi);
    things.set(poi.id, { poi, id: poi.id, d, place: !poi.spawn, landmark: poi.spawn ? isSought(poi) : !!kindOf(poi).landmark, live: !!poi.moving || sure });
    if (poi.spawn?.who) animals.push({ id: poi.spawn.who, d, sure });
  };
  for (const poi of game.pois.values()) add(poi, game.distances.get(poi.id));
  for (const poi of sources.decoys) add(poi, haversineM(p.lat, p.lng, poi.lat, poi.lng));
  view.recognised = recognised(animals, { ...CONFIG.RENDER, KNOW_M: view.knowM }, view.recognised);
  view.levels = renderSet([...things.values()], { radiusM: settings.drawRadiusM, landmarkM: CONFIG.POI.LANDMARK_RADIUS_M, max: settings.maxDrawn }, CONFIG.RENDER, view.levels);
  layer.objects.sync([...view.levels].map(([id, level]) => ({ ...things.get(id), level })), visualState);
}

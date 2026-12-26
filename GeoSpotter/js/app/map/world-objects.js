// Everything on the map you can walk up to: places and scenes (app/places/places.js), wildlife (app/wildlife/wildlife.js) and the animals
// roaming around cleared areas (app/wildlife/clearing.js). They say what there is and `publish`; this tells the game, decides what gets
// drawn, and keeps each object's look current.

import { CONFIG, kindOf } from '../../config.js';
import { haversineM } from '../../core/base/geo.js';
import { FULL, recognised, renderSet } from '../../core/map/render-set.js';
import { app, collection, game, lookout, movement, progress, sources, view } from '../app.js';
import { rescueWaiting } from '../care/care.js';
import { settings } from '../base/settings.js';
import { buddySenses } from '../walking/buddy.js';

/** Can the player do something here right now (observe wildlife, visit, liberate…)? */
export const actionable = (poi) => (poi.spawn ? !collection.isCollected(poi.spawn.instance) : progress.canAct(poi));

// Three visual states for everything you can interact with:
//   out of reach · in reach and ready ("near": gold, pulsing, chevron + ripple) · visited/done.
// A visited stop in reach is NOT "near": it stays lavender until it's ready again.
const readyHere = (poi) => game.isNear(poi.id) && actionable(poi);

/** Your buddy notices it, also out of reach: it shimmers. */
const isSensed = (poi) => !!poi.spawn && buddySenses(poi.spawn.entry, game.distances.get(poi.id)) && actionable(poi);

/** Of a species you look out for (app/wildlife/lookout.js), and you haven't photographed this one. */
export const isSought = (poi) => !!poi.spawn && lookout.has(poi.spawn.entry.id) && actionable(poi);

/** An animal too far away to tell what it is: a dark shape (core/map/render-set.js). What you look out for you'd know anywhere. */
export const isHidden = (poi) => !!poi.spawn?.who && !view.recognised.has(poi.spawn.who) && !isSought(poi);

/**
 * How a place or animal looks right now: the three states, plus the buddy's shimmer on wildlife it senses, a pin on what you
 * look out for, and a bright beacon on landmarks where an animal waits to be rescued.
 */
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

/** You did something here, and it paid. */
progress.on('reward', ({ poi }) => {
  if (!poi) return;
  app.layer?.objects.celebrate(poi.id);
  refreshVisualState(poi);
});
/** Another buddy, or a better friend, notices other animals; an animal you took in doesn't wait at its place any more. */
movement.on('changed', () => refreshVisualStates());

/** Tell the game what's around: the places plus everything that comes and goes (scenes, wildlife, roaming animals). */
export function publish() {
  game.setPois([...sources.places, ...sources.scenes, ...sources.spawns, ...sources.roamers]);
  refreshRenderSet(true);
}

// --- what's drawn ---------------------------------------------------------------------------

/** Re-apply every drawn object's look: stops fade from "visited" back to their colour, etc. */
export function refreshVisualStates() {
  if (!app.layer) return;
  for (const { poi } of app.layer.objects.list) refreshVisualState(poi);
}

/** Re-apply one object's look. */
const refreshVisualState = (poi) => app.layer?.objects.setState(poi.id, visualState(poi));

/**
 * Choose what to draw and in how much detail (core/map/render-set.js): the nearest `maxDrawn` things within
 * `drawRadiusM` (debug panel → Objects), plus every rescue place and all you look out for within POI.LANDMARK_RADIUS_M. And which
 * animals you recognise.
 * Runs every frame, but only does something when you moved a bit or were asked to (force).
 */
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
  view.recognised = recognised(animals, CONFIG.RENDER, view.recognised);
  view.levels = renderSet([...things.values()], { radiusM: settings.drawRadiusM, landmarkM: CONFIG.POI.LANDMARK_RADIUS_M, max: settings.maxDrawn }, CONFIG.RENDER, view.levels);
  layer.objects.sync([...view.levels].map(([id, level]) => ({ ...things.get(id), level })), visualState);
}

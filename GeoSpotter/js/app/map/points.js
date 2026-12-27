// Where something on the map is on the screen (px of the window), or about the middle when it isn't drawn.

import { app } from '../app.js';

/** From a point in the map's container (ThreeLayer). */
function toViewport(p) {
  const el = app.mapView?.map.getContainer();
  if (!p || !el) return { x: innerWidth / 2, y: innerHeight * 0.55 };
  const r = el.getBoundingClientRect();
  return { x: r.left + p.x, y: r.top + p.y };
}

export const screenPointOf = (id) => toViewport(app.layer?.objects.pointOf(id));
export const buddyPoint = () => toViewport(app.layer?.companions.buddyPoint());
/** Of an object in the scene. */
export const objectPoint = (obj) => toViewport(app.layer?.screenOfObject(obj));
export const avatarPoint = () => toViewport(app.layer?.screenOfObject(app.layer.player.root, 3));
/** Of a spot on the ground. */
export const groundPoint = (lat, lng) => {
  const { x, z } = app.layer.toLocal(lat, lng);
  return toViewport(app.layer.screenOf(x, app.layer.elevationAt(lat, lng), z));
};

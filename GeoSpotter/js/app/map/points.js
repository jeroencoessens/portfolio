// Where something on the map is on the screen: what you earn there takes off from that point. The middle of the screen if it isn't drawn.

import { app } from '../app.js';

/** Map-container point (from ThreeLayer) → viewport point. */
function toViewport(p) {
  const el = app.mapView?.map.getContainer();
  if (!p || !el) return { x: innerWidth / 2, y: innerHeight * 0.55 };
  const r = el.getBoundingClientRect();
  return { x: r.left + p.x, y: r.top + p.y };
}

/** A place or an animal. */
export const screenPointOf = (id) => toViewport(app.layer?.objects.pointOf(id));
export const buddyPoint = () => toViewport(app.layer?.companions.buddyPoint());
/** Any 3D object we made: a signpost. */
export const objectPoint = (obj) => toViewport(app.layer?.screenOfObject(obj));
export const avatarPoint = () => toViewport(app.layer?.screenOfObject(app.layer.player.root, 3));
/** A spot on the ground. */
export const groundPoint = (lat, lng) => {
  const { x, z } = app.layer.toLocal(lat, lng);
  return toViewport(app.layer.screenOf(x, app.layer.elevationAt(lat, lng), z));
};

// Ground decals for the map scene: shadows, rings and discs that lie on the ground. They ignore
// depth (so they never clip into the 3D relief) and sit on DECAL_LAYER, which ThreeLayer draws in
// a first pass, so the models drawn after always cover them. Never give a decal depthTest: false
// without putting it on this layer.

import * as THREE from 'three';

export const DECAL_LAYER = 1;

/** Material settings every decal shares. */
export const DECAL = { transparent: true, depthWrite: false, depthTest: false };

/** A soft round "blob" shadow, drawn once to a canvas and shared by everything. */
const shadowTexture = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.45)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const SHADOW_MAT = new THREE.MeshBasicMaterial({ map: shadowTexture, ...DECAL });
const SHADOW_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** A blob shadow `size` metres across (before the object's own scale), on the decal layer. */
export function blobShadow(size, y = 0.05) {
  const m = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT);
  m.scale.set(size, 1, size);
  m.position.y = y;
  m.renderOrder = -3;
  m.layers.set(DECAL_LAYER);
  return m;
}

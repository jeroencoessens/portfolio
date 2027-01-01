/** Pictures of the planet from space, for the menus. */
import * as THREE from 'three';
import { apart } from '../materials.js';
import { OVER_THE_SHOULDER } from '../world/sky.js';

const FOV = THREE.MathUtils.degToRad(16);
const MORE = 0.08; // radians around what it shows

/**
 * @param {import('../scene.js').WorldView} view
 * @param {CanvasRenderingContext2D} context it fills the whole canvas, which is square
 * @param {{at:number[], angle?:number, first?:boolean}} o the direction of the middle, how much of the globe shows
 *   around it in radians, and whether to show it as it was on the first day
 */
export function photograph({ planet, renderer, scene, sky, sphere }, context, { at, angle = Math.PI / 2, first }) {
  const size = context.canvas.width;
  const middle = new THREE.Vector3(...at), away = sphere.radius / Math.sin(FOV / 2);
  const camera = new THREE.PerspectiveCamera(16, 1, away / 4, away * 2);
  camera.zoom = 1 / Math.min(1.04, Math.sin(Math.min(Math.PI / 2, angle + MORE)));
  camera.position.copy(middle).multiplyScalar(away);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  const { uOverview, uCompare, uFarmland } = planet.uniforms, { shadow } = sky.sun, { intensity } = shadow;
  const before = [uOverview, uCompare, uFarmland].map((uniform) => [uniform, uniform.value]);
  const hidden = scene.children.filter((o) => o.visible && !o.isLight && o !== planet.object && o !== sky.sun.target);
  for (const object of hidden) object.visible = false;
  [uOverview.value, uCompare.value, shadow.intensity] = [1, 0, 0];
  uFarmland.value = new THREE.Vector2(first ? 1 : -1, 0);
  planet.cull(camera);

  const target = new THREE.WebGLRenderTarget(size, size, { samples: 4 });
  const sun = OVER_THE_SHOULDER.clone().transformDirection(camera.matrixWorld);
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(target);
  apart({ night: 0, sun }, () => renderer.render(scene, camera));
  renderer.setRenderTarget(null);
  renderer.shadowMap.autoUpdate = true;
  const pixels = new Uint8Array(size * size * 4), image = context.createImageData(size, size), row = size * 4;
  renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
  target.dispose();
  for (let y = 0; y < size; y++) image.data.set(pixels.subarray(y * row, (y + 1) * row), (size - 1 - y) * row);
  context.putImageData(image, 0, 0);

  for (const object of hidden) object.visible = true;
  for (const [uniform, value] of before) uniform.value = value;
  shadow.intensity = intensity;
}

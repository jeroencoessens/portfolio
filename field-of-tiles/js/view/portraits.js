/** Pictures of animals and buildings for the menus, made from the same models as in the world. */
import * as THREE from 'three';
import { solid, instanced, uniforms, Batch } from './materials.js';
import { animalGeometry } from './animals.js';
import { MODELS } from './models.js';
import { LIGHT } from '../config/look.js';

const SIZE = 192;
const cache = new Map();
let studio;

function open() {
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setSize(SIZE, SIZE, false);
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight(LIGHT.sun, Math.PI * 0.95);
  sun.position.set(-2, 4, 3);
  scene.add(sun, new THREE.AmbientLight(LIGHT.shade, Math.PI * 0.95));
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
  return (studio = { renderer, scene, camera });
}

/**
 * @param {'animal'|'building'} kind
 * @param {string} id
 * @returns {string} a data URL, made once and then reused
 */
export function portrait(kind, id) {
  const key = `${kind}:${id}`;
  if (cache.has(key)) return cache.get(key);
  const { renderer, scene, camera } = open();
  let object;
  if (kind === 'animal') object = new THREE.Mesh(animalGeometry(id), solid);
  else {
    const batch = new Batch(MODELS[id]().build(), 1);
    batch.add({}, new THREE.Matrix4(), [99, 0.8, 1, 1]);
    object = batch.mesh;
  }
  const box = new THREE.Box3().setFromBufferAttribute(object.geometry.attributes.position);
  const centre = box.getCenter(new THREE.Vector3());
  const radius = box.getSize(new THREE.Vector3()).length() / 2;
  const angle = kind === 'animal' ? 0.95 : 0.55;
  const direction = new THREE.Vector3(Math.sin(angle), kind === 'animal' ? 0.32 : 0.75, Math.cos(angle)).normalize();
  camera.position.copy(centre).addScaledVector(direction, (radius / Math.sin(THREE.MathUtils.degToRad(12))) * 0.86);
  camera.lookAt(centre);
  const player = uniforms.player.value.clone();
  uniforms.player.value.set(1e6, 0, 0); // plants duck near the player, not here
  scene.add(object);
  renderer.render(scene, camera);
  scene.remove(object);
  uniforms.player.value.copy(player);
  const url = renderer.domElement.toDataURL('image/png');
  cache.set(key, url);
  return url;
}

/** Free the graphics memory. Pictures already made stay available. */
export function closeStudio() {
  if (!studio) return;
  studio.renderer.dispose();
  studio.renderer.forceContextLoss();
  studio = null;
  instanced.needsUpdate = true;
}

/** Pictures for the menus, made from the models of the world. */
import * as THREE from 'three';
import { NOON } from '../config/look.js';
import { animalGeometry } from './animals.js';
import { ALL, Batch, instanced, solid, uniforms } from './materials.js';
import { modelGeometry } from './models.js';
import { Person } from './people.js';
import { PlayerModel } from './player.js';
import { thing } from './things.js';
import { vehicle } from './vehicles.js';

const SIZE = 192, FOV = 24;
const box = (from, to) => new THREE.Box3(new THREE.Vector3(...from), new THREE.Vector3(...to));

/**
 * Per kind: the object, from which side you see it, how high, and how much of the picture it fills.
 * `part` limits the picture to a part of it, `clean` frees what is only made for the picture.
 */
const KINDS = {
  animal: { angle: 0.95, height: 0.32, draw: (id) => ({ object: new THREE.Mesh(animalGeometry(id), solid) }) },
  building: { angle: 0.55, height: 0.75, draw(id) {
    const batch = new Batch(modelGeometry(id), 1);
    batch.add({}, new THREE.Matrix4(), [ALL, 0.8, 1, 1]);
    return { object: batch.mesh };
  } },
  vehicle: { angle: 0.8, height: 0.42, draw(id) {
    const object = vehicle(id, new THREE.Group());
    return { object, fill: object.propeller ? 0.75 : undefined }; // most of a plane is empty air
  } },
  thing: { angle: 0.45, height: 0.42, draw: (id) => ({ object: new THREE.Mesh(thing(id), solid), fill: 1 }) },
  person: { angle: 0.38, height: 0.06, part: box([-0.56, 1.02, -0.45], [0.56, 2.42, 0.45]), draw(look) {
    const person = new Person(look);
    return { object: person.object, clean: () => person.dispose() };
  } },
  player: { angle: 0.5, height: 0.12, part: box([-0.62, 1.5, -0.5], [0.62, 2.8, 0.5]), draw(id) {
    const wolfer = new PlayerModel({ happy: id === 'happy' });
    wolfer.update(0, { speed: 0, mode: 'idle', facing: 0, walked: 0 });
    return { object: wolfer.object };
  } },
};

const cache = new Map();
const keyOf = (kind, id) => `${kind}:${kind === 'person' ? JSON.stringify(id) : id}`;
export const drawn = (kind, id) => cache.has(keyOf(kind, id));

let studio;
function openStudio() {
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setSize(SIZE, SIZE, false);
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight(NOON.sun, Math.PI * 0.95);
  sun.position.set(-2, 4, 3);
  scene.add(sun, new THREE.AmbientLight(NOON.shade, Math.PI * 0.95));
  return (studio = { renderer, scene, camera: new THREE.PerspectiveCamera(FOV, 1, 0.1, 50) });
}

/**
 * @param {keyof KINDS} kind
 * @param {string|object} id for a person: how they look, see people.js
 * @returns {string} a data URL
 */
export function portrait(kind, id) {
  const key = keyOf(kind, id);
  if (cache.has(key)) return cache.get(key);
  const { angle, height, part, draw } = KINDS[kind];
  const { object, fill = 0.86, clean } = draw(id);
  const { renderer, scene, camera } = openStudio();
  const shown = part ?? (object.geometry
    ? new THREE.Box3().setFromBufferAttribute(object.geometry.attributes.position)
    : new THREE.Box3().setFromObject(object));
  const middle = shown.getCenter(new THREE.Vector3());
  const radius = shown.getSize(new THREE.Vector3()).length() / 2;
  const direction = new THREE.Vector3(Math.sin(angle), height, Math.cos(angle)).normalize();
  const distance = (radius / Math.sin(THREE.MathUtils.degToRad(FOV / 2))) * fill;
  camera.position.copy(middle).addScaledVector(direction, distance);
  camera.lookAt(middle);
  const player = uniforms.player.value.clone(), lamps = uniforms.lamps.value;
  uniforms.player.value.set(1e6, 0, 0); // plants duck near the player, not here
  uniforms.lamps.value = 0;
  scene.add(object);
  renderer.render(scene, camera);
  scene.remove(object);
  uniforms.player.value.copy(player);
  uniforms.lamps.value = lamps;
  clean?.();
  cache.set(key, renderer.domElement.toDataURL('image/png'));
  return cache.get(key);
}

/** Free the graphics memory. Finished pictures stay. */
export function closeStudio() {
  if (!studio) return;
  studio.renderer.dispose();
  studio.renderer.forceContextLoss();
  studio = null;
  instanced.needsUpdate = true;
}

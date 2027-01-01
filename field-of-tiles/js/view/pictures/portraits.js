/** Pictures for the menus, made from the models of the world. */
import * as THREE from 'three';
import { NOON } from '../../config/look.js';
import { animalGeometry } from '../models/animals.js';
import { ALL, Batch, apart, instanced, solid } from '../materials.js';
import { modelGeometry } from '../models/models.js';
import { Person } from '../models/people.js';
import { takePhoto } from './photos.js';
import { PlayerModel } from '../world/player.js';
import { thing } from '../models/things.js';
import { vehicle } from '../models/vehicles.js';

const SIZE = 192, FOV = 24;
const NOWHERE = new THREE.Vector3(1e6, 0, 0); // plants duck near the player, not here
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
    wolfer.update(0);
    return { object: wolfer.object };
  } },
};

const cache = new Map();
const keyOf = (kind, id) => `${kind}:${typeof id === 'string' ? id : JSON.stringify(id)}`;
export const drawn = (kind, id) => cache.has(keyOf(kind, id));

let studio;
function openStudio() {
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true; // only photos have them
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const sun = new THREE.DirectionalLight(NOON.sun, Math.PI * 0.95);
  sun.position.set(-2, 4, 3);
  scene.add(sun, new THREE.AmbientLight(NOON.shade, Math.PI * 0.95));
  return (studio = { renderer, scene, camera: new THREE.PerspectiveCamera(FOV, 1, 0.1, 50) });
}

/**
 * @param {keyof KINDS|'photo'|'cover'} kind a cover only has the shape of who is on the photo
 * @param {string|object} id for a person: how they look, see people.js. For a photo or a cover, see photos.js
 * @returns {string} a data URL
 */
export function portrait(kind, id) {
  const key = keyOf(kind, id);
  if (!cache.has(key)) {
    const isPhoto = ['photo', 'cover'].includes(kind);
    cache.set(key, isPhoto ? takePhoto(openStudio().renderer, id, kind === 'cover') : take(kind, id));
  }
  return cache.get(key);
}

function take(kind, id) {
  const { angle, height, part, draw } = KINDS[kind];
  const { object, fill = 0.86, clean } = draw(id);
  const { renderer, scene, camera } = openStudio();
  const shown = part ?? new THREE.Box3().setFromObject(object);
  const middle = shown.getCenter(new THREE.Vector3());
  const radius = shown.getSize(new THREE.Vector3()).length() / 2;
  const direction = new THREE.Vector3(Math.sin(angle), height, Math.cos(angle)).normalize();
  const distance = (radius / Math.sin(THREE.MathUtils.degToRad(FOV / 2))) * fill;
  camera.position.copy(middle).addScaledVector(direction, distance);
  camera.lookAt(middle);
  scene.add(object);
  renderer.setSize(SIZE, SIZE, false);
  apart({ player: NOWHERE, lamps: 0 }, () => renderer.render(scene, camera));
  scene.remove(object);
  clean?.();
  return renderer.domElement.toDataURL('image/png');
}

/** Free the graphics memory. Finished pictures stay. */
export function closeStudio() {
  if (!studio) return;
  studio.renderer.dispose();
  studio.renderer.forceContextLoss();
  studio = null;
  instanced.needsUpdate = true;
}

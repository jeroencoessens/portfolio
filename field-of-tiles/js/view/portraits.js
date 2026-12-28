/** Pictures of animals, buildings, vehicles, people and Wolfer for the menus, made from the same models as in the world. */
import * as THREE from 'three';
import { solid, instanced, uniforms, Batch } from './materials.js';
import { animalGeometry } from './animals.js';
import { MODELS } from './models.js';
import { Person } from './people.js';
import { PlayerModel } from './player.js';
import { vehicle } from './vehicles.js';
import { LIGHT } from '../config/look.js';

const SIZE = 192;
const HEAD = new THREE.Box3(new THREE.Vector3(-0.56, 1.02, -0.45), new THREE.Vector3(0.56, 2.42, 0.45)); // of a person: head and shoulders
const FACE = new THREE.Box3(new THREE.Vector3(-0.62, 1.5, -0.5), new THREE.Vector3(0.62, 2.8, 0.5)); // of Wolfer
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

const keyOf = (kind, id) => `${kind}:${kind === 'person' ? JSON.stringify(id) : id}`;
/** Was this picture made before? */
export const drawn = (kind, id) => cache.has(keyOf(kind, id));

/**
 * @param {'animal'|'building'|'vehicle'|'person'|'player'} kind
 * @param {string|object} id for a person: how they look, see people.js
 * @returns {string} a data URL, made once and then reused
 */
export function portrait(kind, id) {
  const key = keyOf(kind, id);
  if (cache.has(key)) return cache.get(key);
  const { renderer, scene, camera } = open();
  let object, box, person;
  if (kind === 'animal') object = new THREE.Mesh(animalGeometry(id), solid);
  else if (kind === 'vehicle') object = vehicle(id, scene);
  else if (kind === 'person') {
    person = new Person(id);
    ({ object } = person);
    box = HEAD;
  } else if (kind === 'player') {
    const wolfer = new PlayerModel();
    wolfer.update(0, { speed: 0, mode: 'idle', facing: 0, walked: 0 });
    ({ object } = wolfer);
    box = FACE;
  } else {
    const batch = new Batch(MODELS[id]().build(), 1);
    batch.add({}, new THREE.Matrix4(), [99, 0.8, 1, 1]);
    object = batch.mesh;
  }
  box ??= object.geometry ? new THREE.Box3().setFromBufferAttribute(object.geometry.attributes.position) : new THREE.Box3().setFromObject(object);
  const centre = box.getCenter(new THREE.Vector3());
  const radius = box.getSize(new THREE.Vector3()).length() / 2;
  const [angle, height] = { animal: [0.95, 0.32], building: [0.55, 0.75], vehicle: [0.8, 0.42], person: [0.38, 0.06], player: [0.5, 0.12] }[kind];
  const direction = new THREE.Vector3(Math.sin(angle), height, Math.cos(angle)).normalize();
  const zoom = object.propeller ? 0.75 : 0.86; // the wings of a plane leave a lot of empty air
  camera.position.copy(centre).addScaledVector(direction, (radius / Math.sin(THREE.MathUtils.degToRad(12))) * zoom);
  camera.lookAt(centre);
  const player = uniforms.player.value.clone();
  uniforms.player.value.set(1e6, 0, 0); // plants duck near the player, not here
  scene.add(object);
  renderer.render(scene, camera);
  scene.remove(object);
  person?.dispose();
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

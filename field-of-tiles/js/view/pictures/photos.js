/** Photos of animals, taken on a small stage: land like in their region, in the light of the moment. */
import * as THREE from 'three';
import { CLIMATES, LIFE } from '../../config/look.js';
import { LANDS, MOMENTS } from '../../config/photos.js';
import { mulberry32 } from '../../sim/planet/rng.js';
import { animalShape } from '../models/animals.js';
import { lightAt } from '../daytime.js';
import { apart, solid } from '../materials.js';
import { Shape } from '../models/shapes.js';

const WIDTH = 480, HEIGHT = 600; // pixels
const WIDE = WIDTH / HEIGHT, FOV = 26;
const ASIDE = 0.75, DOWN = 0.2; // radians: how far the animal looks past you, and how far you look down at it
const ROOM = 1.3; // around the animal, 1 is none
const TILE = 2.3, ROWS = 6; // the ground: units, and tiles behind the animal and to each side
const CURVE = 34; // units. A small planet, so the horizon is close
const HAZE = 0.045; // it shows how far away something is

/**
 * By what a moment needs: the hour, where the light comes from (right, up and towards you), and how it stands in the
 * sky: across and down the picture, and its size, all from 0 to 1.
 */
const LIGHT = {
  day: { hour: 11, from: [-1.6, 3, 2.4] },
  golden: { hour: 17.9, from: [3, 1.35, 0.2], disc: [0.8, 0.3, 0.1, '#fff0c4'] },
  night: { hour: 22.5, from: [2.2, 3, -0.4], disc: [0.77, 0.17, 0.055, '#eef2ff'] },
};
const LANTERN = new THREE.Vector3(-1.1, 0.7, 2.4), LANTERN_LIGHT = 0.55; // at night you hold one

/** A tree of the savanna: flat on top. */
function acacia(s, x, z, h) {
  s.limb([x, 0, z], [x + h * 0.06, h * 0.68, z], h * 0.05, h * 0.03, '#7a5a3e', { sides: 5 });
  for (const [aside, up, r] of [[0, 0.74, 0.42], [-0.26, 0.66, 0.24], [0.32, 0.68, 0.26]]) {
    s.ball(h * r, '#8f9c45', { at: [x + h * aside, h * up, z], size: [1, 0.3, 0.9], vary: 0.13 });
  }
}
const rock = (color, flat) => (s, x, z, h) =>
  s.ball(h * 0.3, color, { at: [x, h * 0.04, z], size: [1.3, flat, 1], turn: [0, x * 5, 0], detail: 1, vary: 0.1 });
const dune = (s, x, z, h) =>
  s.ball(h, '#e2bb7c', { at: [x, -h * 0.55, z], size: [1.9, 0.9, 1], detail: 2, vary: 0.02 });
const bush = (color, size = 0.26) => (s, x, z, h) => s.bush(x, z, h * size, color);
const tuft = (color) => (s, x, z, h) => s.spikes(x, z, h * 0.3, color, 7, x * 9);
const tree = (color) => (s, x, z, h) => s.tree(x, z, h, color);
const fir = (color) => (s, x, z, h) => s.fir(x, z, h * 1.1, color);
const palm = (s, x, z, h) => s.palm(x, z, h);
function flower(s, x, z, h, n) {
  s.limb([x, 0, z], [x, h * 0.2, z], 0.012, 0.01, '#6c9a3c', { sides: 4 })
    .ball(0.055, LIFE.butterflies[n % LIFE.butterflies.length], { at: [x, h * 0.2, z], size: [1, 0.6, 1], vary: 0 });
}

/** What grows in a climate: in the distance, and right in front of you. */
const GROWS = {
  meadow: { far: [tree('#7fa045'), bush('#8fb14a'), tree('#8fae4e')], near: [tuft('#8fb848'), flower] },
  savanna: { far: [acacia, tuft('#c9ad55'), rock('#a98f68', 0.7)], near: [tuft('#cfb45a')] },
  desert: { far: [dune, palm, dune, rock('#c79c68', 0.8)], near: [rock('#cda672', 0.5), tuft('#b9a45e')] },
  taiga: { far: [fir('#4f7a45'), fir('#5d8750'), rock('#8c8f88', 0.7)], near: [tuft('#7f9f58'), flower] },
  jungle: {
    far: [palm, tree('#4f8f3a'), bush('#5d9c3c'), tree('#5f9a42')], near: [tuft('#57a03c'), bush('#4f8f3a', 0.16)],
  },
  steppe: { far: [tuft('#c4ad62'), bush('#a9a552'), rock('#b08d64', 0.8), tree('#9aa356')], near: [tuft('#cbb56b')] },
  ice: { far: [rock('#dcecf7', 1), fir('#6f8f86'), rock('#c8e0f0', 1.3)], near: [rock('#eaf4fb', 0.5)] },
};

const color = new THREE.Color();
/** Behind the animal the ground is round, like the planet. */
const drop = (x, z) => -(x * x + Math.min(0, z) ** 2) / (2 * CURVE);

/** Tiles, and what grows on them. @param {number} away units from you to the animal */
function land(climate, away, random) {
  const s = new Shape(), { far, near } = GROWS[climate], { fresh } = CLIMATES[climate];
  const last = Math.ceil(away / (TILE * 1.5)); // under your feet
  for (let row = -ROWS; row <= last; row++) {
    for (let i = -ROWS; i <= ROWS; i++) {
      const x = (i + (row % 2) / 2) * TILE * Math.sqrt(3), z = (row + 0.3) * TILE * 1.5;
      const light = 0.93 + random() * 0.1;
      s.tube(TILE * 0.985, TILE, 0.3, `#${color.set(fresh).multiplyScalar(light).getHexString()}`, {
        at: [x, drop(x, z) - 0.3, z], sides: 6, vary: 0.012,
      });
    }
  }
  /** @param {number} z units behind the animal @param {number} aside part of what you see there, to each side */
  const plant = (grow, z, aside, side, n) => {
    const from = away + z, half = from * Math.tan(THREE.MathUtils.degToRad(FOV / 2)), x = side * aside * half * WIDE;
    s.group({ at: [0, drop(x, -z), 0] }, () => grow(s, x, -z, from * (0.17 + random() * 0.1), n));
  };
  for (let i = 0; i < 9; i++) {
    plant(far[i % far.length], away * 0.35 + i * 0.75 + random(), 0.35 + random() * 0.8, i % 2 ? 1 : -1, i);
  }
  for (let i = 0; i < 6; i++) plant(near[i % near.length], random() - 0.45, 0.72 + random() * 0.4, i % 2 ? -1 : 1, i);
  return s;
}

/** Little lights in the air. */
function fireflies(s, random) {
  for (let i = 0; i < 9; i++) {
    const at = [random() * 2.6 - 1.3, 0.25 + random() * 1.3, random() * 2 - 1.4];
    s.ball(0.022, LIFE.firefly, { at, glow: LIFE.firefly });
  }
}

/** What is behind everything, painted. */
function paintSky({ horizon, top, sun }, { disc }, random) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  const w = canvas.width = WIDTH / 2, h = canvas.height = HEIGHT / 2;
  const css = (value, alpha) => `rgba(${value.toArray().map((v) => Math.round(v * 255)).join()}, ${alpha})`;
  const spot = (x, y, r, inner, outer, from = 0) => {
    const shade = c.createRadialGradient(x, y, r * from, x, y, r);
    shade.addColorStop(0, inner);
    shade.addColorStop(1, outer);
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
  };
  const air = c.createLinearGradient(0, 0, 0, h);
  air.addColorStop(0, css(top, 1));
  air.addColorStop(0.55, css(horizon, 1));
  c.fillStyle = air;
  c.fillRect(0, 0, w, h);
  if (disc) {
    const [x, y, size, white] = disc, tone = color.set(white).clone();
    spot(x * w, y * h, size * w * 6, css(sun, 0.5), css(sun, 0));
    spot(x * w, y * h, size * w * 1.08, css(tone, 1), css(tone, 0), 0.92);
  } else {
    c.fillStyle = 'rgba(255, 255, 255, .55)';
    for (let i = 0; i < 3; i++) {
      const x = random() * w, y = (0.1 + i * 0.12) * h;
      c.beginPath();
      for (const [aside, up, r] of [[0, 0, 1], [0.9, 0.012, 0.62], [-0.85, 0.014, 0.56], [0.2, -0.018, 0.6]]) {
        const at = x + aside * w * 0.12;
        c.moveTo(at, y);
        c.ellipse(at, y + up * h, r * w * 0.13, r * w * 0.045, 0, 0, 7);
      }
      c.fill();
    }
  }
  return { canvas, c, w, h };
}
function paintStars({ c, w, h }, random) {
  c.fillStyle = '#fff';
  for (let i = 0; i < 46; i++) {
    c.globalAlpha = 0.25 + random() * 0.7;
    c.fillRect(random() * w, random() * h * 0.55, 1.4, 1.4);
  }
}

/** The same number for the same words. */
const seed = (text) => [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) | 0, 7);

const shape = new THREE.MeshBasicMaterial({ color: '#1d1526' });

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {{region:string, id:string, moment:string}} o
 * @param {boolean} [secret] you only see the shape of the animal
 * @returns {string} a data URL
 */
export function takePhoto(renderer, { region, id, moment }, secret = false) {
  const random = mulberry32(seed(`${region} ${id} ${moment}`));
  const need = MOMENTS[moment].light ?? 'day', set = LIGHT[need], light = lightAt(set.hour);
  const side = moment !== 'SLEEP' && random() < 0.5 ? 1 : -1; // who sleeps lies the same way, for the letters

  const animal = animalShape(id, moment).build().rotateY(side * ASIDE);
  animal.computeBoundingBox();
  const size = animal.boundingBox.getSize(new THREE.Vector3());
  const middle = animal.boundingBox.getCenter(new THREE.Vector3());
  const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 2;
  const away = Math.max(size.y / half, size.x / (half * WIDE)) * ROOM + size.z / 2;
  const camera = new THREE.PerspectiveCamera(FOV, WIDE, 0.1, 60);
  middle.y += size.y * 0.1;
  camera.position.set(middle.x, middle.y + Math.sin(DOWN) * away, middle.z + Math.cos(DOWN) * away);
  camera.lookAt(middle);

  const ground = land(LANDS[region], away, random);
  if (need === 'night') fireflies(ground, random);
  const sky = paintSky(light, set, random);
  if (need === 'night') paintStars(sky, random);

  const scene = new THREE.Scene(), texture = scene.background = new THREE.CanvasTexture(sky.canvas);
  const sun = new THREE.DirectionalLight(light.sun, light.sunPower * Math.PI);
  sun.position.set(...set.from).multiplyScalar(4).add(middle);
  sun.target.position.copy(middle);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow, { bias: -0.002, normalBias: 0.02, radius: 4, intensity: 0.5 });
  const reach = Math.max(size.x, size.y, size.z) * 1.4 + 1;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: 40 });
  const below = light.shade.clone().multiplyScalar(0.8);
  const shade = new THREE.HemisphereLight(light.shade, below, light.shadePower * Math.PI);
  const stage = [new THREE.Mesh(animal, secret ? shape : solid), new THREE.Mesh(ground.build(), solid)];
  for (const mesh of stage) mesh.castShadow = mesh.receiveShadow = true;
  scene.add(sun, sun.target, shade, ...stage);

  renderer.setSize(WIDTH, HEIGHT, false);
  const { haze, veil } = light, player = LANTERN.clone().multiplyScalar(away / 4).add(middle);
  const lamps = need === 'night' ? light.lamps * LANTERN_LIGHT : 0;
  apart({ haze, lamps, mist: HAZE, veil, player, pools: null }, () => renderer.render(scene, camera));
  for (const mesh of stage) mesh.geometry.dispose();
  for (const one of [texture, sun]) one.dispose();
  return renderer.domElement.toDataURL('image/jpeg', 0.88);
}

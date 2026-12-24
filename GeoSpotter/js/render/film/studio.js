// The animal of a frame: the game's own 3D model, alone, lit like a portrait (a key light from the front, two rim lights in
// the colour of the backdrop's sun) on a transparent background, so the frame can put a sky behind it and grass in front.

import * as THREE from 'three';
import { creatureRecipe } from '../model-kit.js';
import { Model } from '../model.js';
import { FRAME, PITCH } from './layout.js';

const FOV = 24;
const RAD = Math.PI / 180;
const CAMERA_UP = 9; // degrees: from a little above its feet it looks proud
const MIDDLE = 57; // where its middle comes (frame units from the top)…
const WIDE = 70; // …and the most room it gets
const TALL = 60;
const WHITE = 0.18; // from this share of white on, an animal is a white one

// What sits on a stump or grows on a trunk: that runs out of the bottom of the picture, so the animal itself gets the room.
const SITS = { tall: 80, middle: 65, foot: 93 };
// How each shape is shown. What flies is seen from above, with its wings spread; t = the moment in its wing beat.
const POSES = {
  butterfly: { tilt: 52, turn: 152, t: 0.04 }, // its head up
  dragonfly: { tilt: 46, turn: 40, t: 0 },
  bee: { tilt: 20, turn: 48, t: 0.02 },
  bat: { tilt: 4, turn: 14, t: 0.02 },
  fish: { tilt: 0, turn: 74, t: 0 },
  seal: { tilt: 0, turn: 46, t: 0 },
  ladybird: { tilt: 26, turn: 40, t: 0 },
  spider: { tilt: 30, turn: 30, t: 0 },
  ant: { tilt: 14, turn: 60, t: 0 },
  glowworm: { tilt: 10, turn: 66, t: 0 },
  snail: { tilt: 0, turn: 70, t: 0 },
  shell: { tilt: 8, turn: 62, t: 0 },
  reptile: { tilt: 14, turn: 58, t: 0 },
  turtle: { tilt: 6, turn: 44, t: 0 },
  swallow: { tilt: 30, turn: 58, t: 0 },
  goat: { tilt: 0, turn: 56, t: 0 },
  heron: { tilt: 0, turn: 58, t: 0 },
  wader: { tilt: 0, turn: 56, t: 0 },
  kingfisher: { tilt: 0, turn: 52, t: 0, ...SITS },
  toucan: { tilt: 0, turn: 50, t: 0, ...SITS },
  parrot: { tilt: 0, turn: 36, t: 0, ...SITS },
  cockatoo: { tilt: 0, turn: 36, t: 0, ...SITS },
  owl: { tilt: 0, turn: 20, t: 0, ...SITS },
  raptor: { tilt: 0, turn: 30, t: 0, ...SITS },
  ivy: { tilt: 0, turn: 24, t: 0, ...SITS },
  bracket: { tilt: 0, turn: 24, t: 0, ...SITS },
};
const STANDING = { tilt: 0, turn: 32, t: 0.17 };
const FLYING = ['butterfly', 'dragonfly', 'bee', 'bat', 'swallow'];

export class Studio {
  constructor() {
    const w = FRAME.W * FRAME.PX;
    const h = FRAME.H * FRAME.PX;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setDrawingBufferSize(w, h, 1);
    this.renderer.setClearColor('#000000', 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, w / h, 0.1, 400);
    this.fill = new THREE.HemisphereLight();
    this.key = new THREE.DirectionalLight('#ffffff', 2);
    this.key.position.set(-0.7, 1.1, 1.5);
    this.rims = [[1.6, 0.8, -1.3], [-1.7, 0.5, -1.5]].map((at) => {
      const light = new THREE.DirectionalLight();
      light.position.set(...at);
      return light;
    });
    this.scene.add(this.fill, this.key, ...this.rims);
    this.table = new THREE.Scene(); // where a finished frame lies, to be photographed itself
    this.above = new THREE.OrthographicCamera(-0.5, 0.5, PITCH / 2, -PITCH / 2, -1, 1);
  }

  /** A frame of film (frame.js) as a flat picture. The canvas is drawn over by the next one. */
  still(frame) {
    this.table.add(frame.group);
    this.renderer.render(this.table, this.above);
    return this.renderer.domElement;
  }

  /**
   * @param {{entry:object, tint:string, left?:boolean, grow?:number, light:{sun:string, sky:string, ground:string, key:number}}} o
   *   left: it looks to the left; grow: bigger than fits (its ears come out of the picture)
   * @returns {{canvas:HTMLCanvasElement, foot:number, wide:number, flies:boolean, white:boolean}}  foot: how low it stands (frame
   *   units); wide: how wide it is there
   */
  picture({ entry, tint, left = false, grow = 1, light, pose = POSES[entry.art] || STANDING }) {
    const { scene, camera, renderer } = this;
    const model = new Model(creatureRecipe(entry), { tint });
    model.animate(pose.t, 0);
    model.rest();
    model.root.rotation.set(pose.tilt * RAD, Math.PI + (left ? -1 : 1) * pose.turn * RAD, 0, 'XYZ');
    scene.add(model.root);

    this.fill.color.set(light.sky);
    this.fill.groundColor.set(light.ground);
    this.#shine(light.key, light.sun);

    // Far enough to fit its room; then looked at again, because only the picture tells how big it really is.
    const box = new THREE.Box3().setFromObject(model.root);
    const at = box.getCenter(new THREE.Vector3());
    const towards = new THREE.Vector3(0, Math.sin(CAMERA_UP * RAD), Math.cos(CAMERA_UP * RAD));
    const { tall = TALL, middle = MIDDLE } = pose;
    let far = box.getSize(new THREE.Vector3()).length() * 2.2;
    let white = false;
    let seen;
    for (let i = 0; i < 3; i++) {
      camera.position.copy(at).addScaledVector(towards, far);
      camera.lookAt(at);
      renderer.render(scene, camera);
      seen = this.#seen();
      if (i === 2) break;
      if (!i && seen.white > WHITE) { // softer light, or it's one bright patch without a shape
        white = true;
        this.#shine(light.key, light.sun, 0.66);
      }
      // Slide it to the middle of its place, and closer or further.
      const unit = (2 * far * Math.tan((FOV / 2) * RAD)) / FRAME.H; // metres per frame unit, at the animal
      at.x += ((seen.x0 + seen.x1) / 2 - FRAME.W / 2) * unit;
      at.y -= ((seen.y0 + seen.y1) / 2 - middle) * unit;
      const k = Math.max((seen.x1 - seen.x0) / WIDE, (seen.y1 - seen.y0) / tall) / grow;
      at.y += (FRAME.H / 2 - middle) * unit * (1 - k); // its middle stays where it is while it grows
      far *= k;
    }
    model.dispose();
    return { canvas: renderer.domElement, foot: pose.foot ?? seen.y1, wide: seen.x1 - seen.x0, flies: FLYING.includes(entry.art), white };
  }

  /** The key light, the colour of the rim lights, and how strong it all is. */
  #shine(key, rim, strong = 1) {
    this.key.intensity = key * strong;
    this.fill.intensity = 1.5 * strong;
    for (const r of this.rims) {
      r.color.set(rim);
      r.intensity = 2.6 * strong;
    }
  }

  /** The part of the picture the animal covers, in frame units; white: how much of it is as good as white (a share). */
  #seen() {
    const w = 150;
    const h = Math.round((w * FRAME.H) / FRAME.W);
    this.small ??= Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
    this.small.clearRect(0, 0, w, h);
    this.small.drawImage(this.renderer.domElement, 0, 0, w, h);
    const { data } = this.small.getImageData(0, 0, w, h);
    const seen = { x0: w, x1: 0, y0: h, y1: 0 };
    let all = 0;
    let white = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] < 61) continue;
        all++;
        if (Math.min(data[i], data[i + 1], data[i + 2]) > 232) white++;
        seen.x0 = Math.min(seen.x0, x);
        seen.x1 = Math.max(seen.x1, x + 1);
        seen.y0 = Math.min(seen.y0, y);
        seen.y1 = Math.max(seen.y1, y + 1);
      }
    for (const k of Object.keys(seen)) seen[k] *= FRAME.W / w;
    return { ...seen, white: white / Math.max(1, all) };
  }
}

// The animal of a frame: the game's own 3D model, alone, lit like a portrait (a key light from the front, two rim lights in
// the colour of the backdrop's sun) on a transparent background, so the frame can put a sky behind it and grass in front.

import * as THREE from 'three';
import { RAD } from '../../core/base/maths.js';
import { POSES, STUDIO } from '../../data/film/film.js';
import { creatureRecipe, forget, isBuilt } from '../models/model-kit.js';
import { Model } from '../models/model.js';
import { FRAME, PITCH } from './layout.js';

const { FOV, CAMERA_UP, WIDE, KEY, FILL, RIMS } = STUDIO;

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
    this.key = new THREE.DirectionalLight('#ffffff');
    this.key.position.set(...KEY.FROM);
    this.rims = RIMS.FROM.map((at) => {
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
   * @param {{entry:object, tint:string, left:boolean, mirror:boolean, night:boolean, sun:string, ground:string}} o
   *   left: it looks to the left; mirror: it comes out of its frame; sun, ground: the colours around it
   * @returns {{canvas:HTMLCanvasElement, foot:number, wide:number, flies:boolean, white:boolean}}  foot: how low it stands (frame
   *   units); wide: how wide it is there
   */
  picture({ entry, tint, left, mirror, night, sun, ground }) {
    const { scene, camera, renderer } = this;
    if (renderer.getContext().isContextLost()) throw new Error('The browser took the graphics card back'); // it returns later; an empty frame would be kept
    const pose = POSES[entry.art] || POSES.standing;
    const recipe = creatureRecipe(entry);
    const around = isBuilt(recipe); // it's on the map as well
    const model = new Model(recipe, { tint });
    model.animate(pose.t, 0);
    model.rest();
    model.body.position.y = pose.up || 0;
    model.root.rotation.set(pose.tilt * RAD, Math.PI + (left ? -1 : 1) * pose.turn * RAD, 0, 'XYZ');
    scene.add(model.root);

    this.fill.color.set(night ? FILL.SKY_AT_NIGHT : FILL.SKY);
    this.fill.groundColor.set(ground);
    for (const r of this.rims) r.color.set(sun);
    this.#shine(night);

    // Far enough to fit its room; then looked at again, because only the picture tells how big it really is.
    const box = new THREE.Box3().setFromObject(model.root);
    const at = box.getCenter(new THREE.Vector3());
    const towards = new THREE.Vector3(0, Math.sin(CAMERA_UP * RAD), Math.cos(CAMERA_UP * RAD));
    const { tall = STUDIO.TALL, middle = STUDIO.MIDDLE } = pose;
    const grow = mirror ? STUDIO.GROW_MIRROR : STUDIO.GROW;
    let far = box.getSize(new THREE.Vector3()).length() * 2.2;
    let white = false;
    let seen;
    for (let i = 0; i < 3; i++) {
      camera.position.copy(at).addScaledVector(towards, far);
      camera.lookAt(at);
      renderer.render(scene, camera);
      seen = this.#seen();
      if (i === 2) break;
      if (!i && seen.white > STUDIO.WHITE) {
        white = true;
        this.#shine(night, STUDIO.SOFTER);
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
    if (!around) forget(recipe);
    return { canvas: renderer.domElement, foot: pose.foot ?? seen.y1, wide: seen.x1 - seen.x0, flies: !!pose.flies, white };
  }

  #shine(night, strong = 1) {
    this.key.intensity = (night ? KEY.AT_NIGHT : KEY.STRENGTH) * strong;
    this.fill.intensity = FILL.STRENGTH * strong;
    for (const r of this.rims) r.intensity = RIMS.STRENGTH * strong;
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

// Takes the picture of the animal on a frame: its 3D model in studio light, on a transparent background. It also draws the one on the stand.

import * as THREE from 'three';
import { RAD } from '../../core/base/maths.js';
import { POSES, STUDIO } from '../../data/film/film.js';
import { creatureRecipe, forget, isBuilt } from '../models/model-kit.js';
import { Model } from '../models/model.js';
import { FRAME, PITCH } from './layout.js';

const { FOV, CAMERA_UP, WIDE, KEY, FILL, RIMS, COVERED, AS_WHITE } = STUDIO;

/** still() and picture() both return its one canvas: copy it, the next picture is drawn over it. */
class Studio {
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
    this.table = new THREE.Scene(); // for still()
    this.above = new THREE.OrthographicCamera(-0.5, 0.5, PITCH / 2, -PITCH / 2, -1, 1);
  }

  /** The browser may take the graphics card back for a while: then a picture would come out empty. */
  get ready() {
    return !this.renderer.getContext().isContextLost();
  }

  /** Somebody else's animal in this light, copied to their canvas. light: see #shine */
  show(group, camera, g, light) {
    if (!this.ready) return;
    const { renderer, scene } = this;
    const { width, height } = g.canvas;
    const { domElement: all } = renderer;
    this.#shine(light);
    scene.add(group);
    renderer.setViewport(0, 0, width, height);
    renderer.render(scene, camera);
    renderer.setViewport(0, 0, all.width, all.height);
    scene.remove(group);
    g.clearRect(0, 0, width, height);
    g.drawImage(all, 0, all.height - height, width, height, 0, 0, width, height);
  }

  still(frame) {
    this.table.add(frame.group);
    this.renderer.render(this.table, this.above);
    return this.renderer.domElement;
  }

  /**
   * @param {{entry:object, tint:string, left:boolean, mirror:boolean, night:boolean, sun:string, ground:string}} o
   *   left: it looks to the left; mirror: it comes out of its window; sun, ground: the colours around it
   * @returns {{canvas:HTMLCanvasElement, foot:number, wide:number, flies:boolean, white:boolean}}
   *   foot: the y of its feet; wide: its width (frame units)
   */
  picture({ entry, tint, left, mirror, night, sun, ground }) {
    const { scene, camera, renderer } = this;
    if (!this.ready) throw new Error('The browser took the graphics card back'); // or the empty picture would be kept
    const pose = POSES[entry.art] || POSES.standing;
    const recipe = creatureRecipe(entry);
    const around = isBuilt(recipe); // something else draws it too
    const model = new Model(recipe, { tint });
    model.animate(pose.t, 0);
    model.rest();
    model.body.position.y = pose.up || 0;
    model.root.rotation.set(pose.tilt * RAD, Math.PI + (left ? -1 : 1) * pose.turn * RAD, 0, 'XYZ');
    scene.add(model.root);

    this.#shine({ night, sun, ground });

    // First from far, then closer until it fits: only the picture tells how big it really is.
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
        this.#shine({ night, sun, ground, strong: STUDIO.SOFTER });
      }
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

  /** sun, ground: the colours around it */
  #shine({ night = false, sun, ground, strong = 1 }) {
    this.key.intensity = (night ? KEY.AT_NIGHT : KEY.STRENGTH) * strong;
    this.fill.intensity = FILL.STRENGTH * strong;
    this.fill.color.set(night ? FILL.SKY_AT_NIGHT : FILL.SKY);
    this.fill.groundColor.set(ground);
    for (const r of this.rims) {
      r.intensity = RIMS.STRENGTH * strong;
      r.color.set(sun);
    }
  }

  /** The part of the picture the animal covers, in frame units; white: the share of it that's as good as white. */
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
        if (data[i + 3] < COVERED) continue;
        all++;
        if (Math.min(data[i], data[i + 1], data[i + 2]) > AS_WHITE) white++;
        seen.x0 = Math.min(seen.x0, x);
        seen.x1 = Math.max(seen.x1, x + 1);
        seen.y0 = Math.min(seen.y0, y);
        seen.y1 = Math.max(seen.y1, y + 1);
      }
    for (const k of Object.keys(seen)) seen[k] *= FRAME.W / w;
    return { ...seen, white: white / Math.max(1, all) };
  }
}

let only = null;
/** The only one: it has a WebGL context of its own. */
export const studio = () => (only ??= new Studio());

// The photo scene: the animal's own 3D model (render/models/model.js) in a small diorama of its biome, full screen, lit by
// the real sun. ui/photo/ owns the game; this only draws:
//   • an eye-level camera, like a wildlife photographer's, that orbits the animal and zooms. The distance fits the
//     animal's size, so a robin and a deer fill the frame alike
//   • the animal, which stays put: it keeps the heading it opened with and idles in place; in a "moment" it does its
//     quirk (data/models/quirks.js), and a nervous one fidgets. It never turns, wanders or runs: a startle is shown by the game
//   • its look: its coat in that skin (core/wildlife/skins.js), and twinkling stars around a shiny
//   • light from the real sun: put it behind you and the animal's face is lit ("Good light")
//   • the sky (sky.js) and everything around it (backdrop.js), with a haze toward the horizon
// It has its own WebGL renderer on its own canvas, made on first use. Every geometry, material and texture is made
// once and reused, so opening it a thousand times costs nothing extra. develop() takes one photo without showing
// anything: that's how a picture that's missing from the collection is taken again (app/collection/album.js).

import * as THREE from 'three';
import { RAD, TAU } from '../../core/base/maths.js';
import { photoLight } from '../../core/world/atmosphere.js';
import { smoothingFactor as damp, wrapPi } from '../../core/base/geo.js';
import { coatOf } from '../../core/wildlife/skins.js';
import { PEAK } from '../../data/models/quirks.js';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';
import { creatureRecipe } from '../models/model-kit.js';
import { Model } from '../models/model.js';
import { Backdrop } from './backdrop.js';
import { FAR_M } from './landscape.js';
import { seeded } from '../base/noise.js';
import { direction, PhotoSky } from './sky.js';
import { blobTexture } from './textures.js';

const FOV = 38; // vertical, degrees
const RAISED = 0.06; // the animal stands so much of the screen's height above its middle: what your hands need is below it
const TAN = Math.tan((FOV / 2) * RAD);
const REF_DIST = 12; // the backdrop's reference metres: the camera stands this far away at the opening zoom
const FOG_START = 10; // the haze starts this far (reference metres) behind the animal
const HOVER_M = 2.6; // bats and butterflies fly
const STARS = 7; // around a shiny
const PRINT_PX = 640; // the photo you take: a square…
const CROP = 0.82; // …this much of the screen's narrow side: tighter than the screen, so the animal reads bigger
const THUMB_PX = 320; // the small one for the film: cut closer around the animal…
const THUMB_ROOM = 3.1; // …this many times the radius of its focus ring wide, but…
const THUMB_MIN = 0.4; // …at least this much of the photo, or it gets blurry
const HEADROOM = 0.05; // free space above its head, as a share of the photo
const JPEG = 0.86; // its quality
// For a photo with a good circle round it the lens is wide open: so many points on it, spread as the seeds of a sunflower. A light far away becomes a disc of this radius (a share of the photo).
const OPEN = { POINTS: 32, RADIUS: 0.042 };
const LENS = Array.from({ length: OPEN.POINTS }, (_, i) => [Math.cos, Math.sin].map((of) => of(i * 2.4) * Math.sqrt(i / OPEN.POINTS) * OPEN.RADIUS));
const PHONE_SHAPE = 844 / 390; // the screen a developed photo is cut from
// When in its movement a picture is made again: its wings up (level they hardly show at eye level), its feet on the ground, or at the surface.
const STILL_S = { float: 0.17, hop: 1, jump: 2 };
const UP = new THREE.Vector3(0, 1, 0);
const tmp = new THREE.Vector3(); // no garbage per frame

/** A square with this side around the animal, inside the area. One that's too tall for it (an owl, close by) keeps its head. */
function squareIn(area, { x, y, tall }, side) {
  const top = y - tall / 2 - side * HEADROOM;
  const from = (at, start, length) => Math.min(start + length - side, Math.max(start, at));
  return { x: from(x - side / 2, area.x, area.w), y: from(Math.min(y - side / 2, top), area.y, area.h), w: side, h: side };
}

export class Viewfinder {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.autoClear = false; // two passes: the sky, then the scene over it (#render)
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#dfe6ea', 20, 80);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 400);
    this.hemi = new THREE.HemisphereLight();
    this.sun = new THREE.DirectionalLight();
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.sky = new PhotoSky();
    this.backdrop = new Backdrop(this.scene);
    this.shadow = this.#makeShadow();
    this.stars = this.#makeStars();
    this.yaw = 0;
    this.zoom = 0;
    this.look = new THREE.Vector3();
    this.dist = 6;
  }

  /** A soft shadow under the animal (the map's shadow marks need the map's two-pass render). */
  #makeShadow() {
    const material = new THREE.MeshBasicMaterial({
      map: blobTexture([[0, 'rgba(0,0,0,0.5)'], [0.5, 'rgba(0,0,0,0.28)'], [1, 'rgba(0,0,0,0)']]),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material);
    this.scene.add(shadow);
    return shadow;
  }

  /** A shiny's sparkle: a few twinkling stars. */
  #makeStars() {
    const stars = new THREE.Group();
    const geometry = new THREE.OctahedronGeometry(1, 0);
    const material = new THREE.MeshBasicMaterial({ color: '#fff3b0', fog: false });
    for (let i = 0; i < STARS; i++) stars.add(new THREE.Mesh(geometry, material));
    return stars;
  }

  /**
   * @param {{entry:object, tint?:string, shiny?:boolean, yawDeg:number, zoom:number, seed:number, sunUp:boolean, biome:string,
   *          sun:{azimuth:number, altitude:number}}} o
   *   …and the world now (core/world/world.js contextAt): season, zone, daylight, weather, ground.
   *   tint: its coat in this look; yawDeg: the compass direction you look in; sunUp: false = moonlight
   */
  open(o) {
    this.resize();
    this.#stage(o);
  }

  /** Put the animal in its surroundings and the camera in front of it, for the screen's shape now. */
  #stage(o) {
    this.clear();
    this.t = 0;
    this.yaw = o.yawDeg * RAD;
    this.zoom = o.zoom;
    this.#placeAnimal(o);
    this.dist = this.#fitDistance(o.zoom);
    this.look.set(0, this.middle, 0);

    // The backdrop is scaled so the camera's opening distance is REF_DIST. Fish and waterbirds stand in the water.
    this.scale = this.dist / REF_DIST;
    const swimmer = this.animal.motion === 'jump';
    this.style = this.backdrop.paint(o, {
      seed: o.seed,
      scale: this.scale,
      subjectRadius: this.w * 0.5,
      subjectHeight: this.h,
      clearRadius: this.#fitDistance(0) / this.scale + 3,
      aquatic: this.animal.recipe.parts.some((p) => p.m === 'water'), // it brings its own water: it floats
      swimmer,
      group: o.entry.group,
    });
    this.sky.paint(o, this.style);
    this.scene.fog.color.set(this.style.horizon);
    this.camera.near = Math.max(0.05, this.dist * 0.008);
    this.camera.far = Math.max(400, FAR_M * this.scale + this.dist * 2);
    this.camera.updateProjectionMatrix();
    this.#light(o);
  }

  #placeAnimal({ entry, tint, shiny, ground, seed, yawDeg }) {
    this.animal = new Model(creatureRecipe(entry), { tint: tint || coatOf(entry), snowy: ground === 'snow', phase: (seed % 1000) / 159 });
    const { root, body, motion } = this.animal;
    const box = new THREE.Box3().setFromObject(motion ? body : root); // the animal itself, not the water or leaves it stands on (what never moves has no body)
    const size = box.getSize(tmp);
    this.h = Math.max(0.3, box.max.y);
    this.w = Math.max(0.3, size.x, size.z);
    this.hover = motion === 'float' ? HOVER_M : 0;
    this.middle = this.hover + this.h * 0.5; // the camera looks here
    // Its heading for the whole encounter: a three-quarter view of you as you open (the same for this spawn).
    const rnd = seeded(seed + 5);
    const side = rnd() < 0.5 ? -1 : 1;
    root.rotation.y = Math.PI - yawDeg * RAD + side * (15 + 30 * rnd()) * RAD;
    this.scene.add(root);
    if (shiny) body.add(this.stars); // in its own space, so they follow a hop or a flutter
  }

  /** From the real sun, or a dim blue moonlight when it's down; softer under cloud. */
  #light(o) {
    const light = photoLight(o, ATMOSPHERE);
    this.sunAzimuth = o.sun.azimuth * RAD;
    direction(o.sun.azimuth, light.altitude, this.sun.position);
    this.sun.color.set(light.sunColor);
    this.sunlight = light.sun;
    this.hemi.intensity = light.sky;
    this.hemi.color.set(light.skyColor);
    this.hemi.groundColor.set(light.grassColor);
    this.exposure = light.exposure;
  }

  /** How far the camera stands: the animal fills 24 % (wide) to 66 % (close) of the screen's narrow side. */
  #fitDistance(zoom) {
    const fill = THREE.MathUtils.lerp(0.24, 0.66, zoom);
    return Math.max(1.2, this.h / 2 / (TAN * fill), this.w / 2 / (TAN * this.camera.aspect * fill));
  }

  /** yaw: the compass direction the camera looks in (degrees); zoom: 0 wide … 1 close. */
  setView(yawDeg, zoom) {
    this.yaw = yawDeg * RAD;
    this.zoom = zoom;
  }

  /** How many degrees there are to walk until the sun is right behind you, the shortest way round (−180…180). */
  sunBehindDeg() {
    return wrapPi(this.sunAzimuth - this.yaw - Math.PI) / RAD;
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth;
    const h = this.canvas.clientHeight || innerHeight;
    this.renderer.setDrawingBufferSize(w, h, Math.min(window.devicePixelRatio || 1, 2));
    this.camera.setViewOffset(w, h, 0, h * RAISED, w, h);
  }

  /** @param {{posing:number|null, restless:boolean}} mood  how far it is with its quirk (core/wildlife/quirks.js); it fidgets */
  update(dt, mood) {
    if (!this.animal) return;
    this.t += dt;
    this.#pose(dt, mood);
    this.#aimCamera(dt);
    this.sky.update(dt, this.camera);
    this.backdrop.weather.update(dt, this.camera);
    const { flash } = this.backdrop.weather;
    this.sky.brighten(flash);
    this.sun.intensity = this.sunlight * (1 + flash * 1.4);
    this.#render();
  }

  #pose(dt, { posing, restless }) {
    const { t, animal } = this;
    const { root, body, motion } = animal;
    animal.animate(t, dt);
    if (motion === 'jump') {
      // Fish leap now and then (lower than on the map, so the ring doesn't jump about); between leaps they stay
      // at the surface, where the photo can see them.
      if (body.visible) {
        body.position.y *= 0.4;
        body.position.z *= 0.5;
      } else {
        body.visible = true;
        body.position.set(0, 0.04 + Math.sin(t * 2.2) * 0.04, 0);
        body.rotation.z = Math.sin(t * 1.4) * 0.08;
      }
    }
    if (motion === 'float') {
      body.position.x *= 0.5; // it flutters around less than on the map, so it stays in frame
      body.position.z *= 0.5;
    }
    animal.quirk(posing);
    if (restless) body.position.x += Math.sin(t * 40) * 0.025;
    if (this.stars.parent) this.#twinkle();

    // The shadow follows it, smaller and fainter the higher it hops.
    const lift = Math.max(0, body.position.y - this.hover);
    const k = this.hover ? 0.45 : Math.max(0.35, 1 - lift / (this.h * 2 + 0.5));
    const at = tmp.set(body.position.x, 0, body.position.z).applyAxisAngle(UP, root.rotation.y);
    this.shadow.position.set(at.x, 0.01 + this.backdrop.surface, at.z);
    this.shadow.scale.set(this.w * 1.25 * k, 1, this.w * 1.25 * k);
    this.shadow.material.opacity = this.hover ? 0.35 : k;
  }

  /** A shiny's stars circle slowly around it. */
  #twinkle() {
    const { t, h } = this;
    const size = Math.max(this.w, h);
    this.stars.children.forEach((m, i) => {
      const a = t * 0.5 + (i / STARS) * TAU;
      m.position.set(Math.cos(a) * size * 0.62, h * (0.3 + 0.6 * ((i * 0.37) % 1)) + Math.sin(t * 1.3 + i) * h * 0.06, Math.sin(a) * size * 0.62);
      m.rotation.set(0, t * 2 + i, 0.6);
      m.scale.setScalar(size * 0.045 * (0.25 + 0.75 * Math.max(0, Math.sin(t * 3.4 + i * 1.7))));
    });
  }

  /** At eye level, a little above the animal, at the distance that fits it in the frame. */
  #aimCamera(dt) {
    this.dist += (this.#fitDistance(this.zoom) - this.dist) * damp(7, dt);
    this.look.lerp(tmp.set(0, this.middle, 0), damp(4, dt));
    this.camera.position.set(this.look.x - Math.sin(this.yaw) * this.dist, Math.max(0.22, this.look.y + this.dist * 0.11), this.look.z + Math.cos(this.yaw) * this.dist);
    this.camera.lookAt(this.look);
    const { fog } = this.scene;
    fog.near = this.dist + FOG_START * this.scale;
    fog.far = Math.max(fog.near + 20, this.style.horizonM * this.scale);
  }

  /** Two passes: the sky, then the scene over it, so the landscape covers the sky however far out it stands. */
  #render() {
    this.renderer.clear();
    this.renderer.render(this.sky.scene, this.camera);
    this.renderer.clearDepth();
    this.renderer.render(this.scene, this.camera);
  }

  /** Where the animal is on screen and how big (CSS px): r for the focus ring, tall is its height. */
  subjectOnScreen() {
    return this.animal && this.#subjectOn(this.canvas.clientWidth, this.canvas.clientHeight);
  }

  /** The same on a screen of this size. */
  #subjectOn(w, h) {
    const p = this.animal.body.getWorldPosition(tmp);
    p.y += this.h * 0.5 - this.animal.leap; // it jumps in the ring, not with it
    const d = p.distanceTo(this.camera.position);
    p.project(this.camera);
    const px = h / 2 / (d * TAN); // px per metre, that far away
    return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h, r: 0.5 * Math.max(this.h, this.w * 0.8) * px, tall: this.h * px };
  }

  /** What of a screen of this size gets on a photo: a square around the animal. */
  #squareOn(w, h) {
    return squareIn({ x: 0, y: 0, w, h }, this.#subjectOn(w, h), Math.min(w, h) * CROP);
  }

  /** …of this screen: {x, y, w} in CSS px. */
  get square() {
    return this.#squareOn(this.canvas.clientWidth, this.canvas.clientHeight);
  }

  /**
   * The photo you just took: {print, thumb}, two squares around the animal as JPEGs (data URLs), or null: this browser won't let us, or took the canvas
   * away (the card then shows an icon).
   * @param {boolean} soft  with a good circle round it: what's nearer or further than the animal melts away
   */
  capture(soft) {
    const { width, height } = this.canvas;
    const square = this.#squareOn(width, height);
    return this.#prints(square, this.#subjectOn(width, height), soft && square.w / height);
  }

  /** open: with a wide-open lens; how much of the height you see the photo is wide. */
  #prints(square, subject, open) {
    if (this.renderer.getContext().isContextLost()) return null; // it would be a black picture
    const close = squareIn(square, subject, Math.min(square.w, Math.max(square.w * THUMB_MIN, subject.r * THUMB_ROOM)));
    const [print, thumb] = [[square, PRINT_PX], [close, THUMB_PX]].map(([cut, px]) => {
      const paper = Object.assign(document.createElement('canvas'), { width: px, height: px });
      const g = paper.getContext('2d');
      g.imageSmoothingQuality = 'high';
      return { paper, g, cut, px };
    });
    try {
      this.#expose(open, (layer) => {
        for (const { g, cut: { x, y, w }, px } of [print, thumb]) {
          g.globalAlpha = 1 / (layer + 1); // so that they all count as much
          g.drawImage(this.canvas, x, y, w, w, 0, 0, px, px);
        }
      });
      return { print: print.paper.toDataURL('image/jpeg', JPEG), thumb: thumb.paper.toDataURL('image/jpeg', JPEG) };
    } catch {
      return null;
    }
  }

  /** Take the photo: once, or as a lens that's wide open does it, from all over it, always aimed at the animal. Only what's as far away as that is in the same place each time. */
  #expose(open, taken) {
    const { camera, look, dist } = this;
    const points = open ? LENS : [[0, 0]];
    const lights = [this.sun, this.hemi];
    const eye = camera.position.clone();
    const [right, up] = [0, 1].map((axis) => new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, axis));
    const reach = open ? 2 * dist * TAN * open : 0; // metres that are as wide as the photo, where the animal is
    for (const light of lights) light.intensity *= this.exposure;
    points.forEach(([x, y], i) => {
      camera.position.copy(eye).addScaledVector(right, x * reach).addScaledVector(up, y * reach);
      camera.lookAt(look);
      this.#render();
      taken(i);
    });
    for (const light of lights) light.intensity /= this.exposure;
  }

  /**
   * Take one photo of a scene without showing it (this canvas may be hidden), framed like one taken on a phone.
   * @param {object} o  as open(): the scene as you met it; at: {yawDeg, zoom} where you stood when you took the photo
   *   (setView); moment: it does its quirk; hand: with a circle round it, soft as in capture()
   * @returns {{print:string, thumb:string}|null}  as capture()
   */
  develop(o) {
    const w = PRINT_PX / CROP;
    const h = w * PHONE_SHAPE;
    const { camera } = this;
    this.renderer.setDrawingBufferSize(PRINT_PX, PRINT_PX, 1);
    camera.setViewOffset(w, h, 0, 0, w, h);
    this.#stage(o);
    this.setView(o.at.yawDeg, o.at.zoom);
    this.dist = this.#fitDistance(o.at.zoom);
    const still = STILL_S[this.animal.motion];
    if (still) {
      this.animal.phase = 0;
      this.t = still;
    }
    this.#pose(0, { posing: o.moment ? PEAK : null, restless: false });
    this.#aimCamera(0);
    this.sky.update(0, camera);
    this.backdrop.weather.update(0, camera);
    this.sun.intensity = this.sunlight;
    this.scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const subject = this.#subjectOn(w, h);
    const { x, y } = squareIn({ x: 0, y: 0, w, h }, subject, PRINT_PX);
    camera.setViewOffset(w, h, x, y, PRINT_PX, PRINT_PX); // only the part that ends up on the print
    const photo = this.#prints({ x: 0, y: 0, w: PRINT_PX, h: PRINT_PX }, { ...subject, x: subject.x - x, y: subject.y - y }, o.hand && PRINT_PX / h);
    this.clear();
    return photo;
  }

  /** Remove the animal. */
  clear() {
    this.stars.removeFromParent(); // kept for the next shiny
    this.animal?.dispose();
    this.animal = null;
  }

  /** For tests: what the GPU holds (it should stay flat however often the scene opens). */
  get memory() {
    return { ...this.renderer.info.memory, programs: this.renderer.info.programs?.length ?? 0 };
  }
}

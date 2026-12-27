// A species on a stand that turns: its 3D model, drawn by the studio and copied to a canvas of its own (Studio.show), so it takes no renderer.

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { RAD, TAU } from '../../core/base/maths.js';
import { POSES, STUDIO } from '../../data/film/film.js';
import { STAND } from '../../data/models/stand.js';
import { COLORS, FILM } from '../../data/screens/theme.js';
import { reduceMotion } from '../base/motion.js';
import { studio } from '../film/studio.js';
import { creatureRecipe, forget, isBuilt } from './model-kit.js';
import { Model } from './model.js';

const { EVERY_S, LASTS_S } = CONFIG.QUIRKS;
const SHAPE = new THREE.Color(FILM.blank);
const LIGHT = { sun: COLORS.paper, ground: COLORS.paper, strong: STUDIO.SOFTER };
const ROUND = Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * TAU), Math.sin((i / 16) * TAU)]);

export class Turntable {
  /** @param {HTMLCanvasElement} canvas  no larger than the studio's */
  constructor(canvas) {
    this.g = canvas.getContext('2d');
    this.camera = new THREE.PerspectiveCamera(STAND.FOV, canvas.width / canvas.height, 0.1, 400);
    const flat = (color, more) => new THREE.MeshBasicMaterial({ color, ...more });
    this.edge = flat(COLORS.paper);
    this.disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64).translate(0, -0.5, 0), [this.edge, flat(COLORS.paper), this.edge]);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), flat(COLORS.ink, { transparent: true, opacity: STAND.SHADOW, depthWrite: false }));
    this.group = new THREE.Group();
    this.group.add(this.disc, this.shadow);
    this.model = null;
  }

  /**
   * The same species in another look only changes colour.
   * @param {{entry:object, tint:string, edge:string, dark:boolean}} o
   *   tint: the colour of its model in this look; edge: that of the stand's side; dark: a look you don't have yet, so only its shape
   */
  show({ entry, tint, edge, dark }) {
    this.edge.color.set(edge);
    if (entry !== this.entry) this.#put(entry);
    this.model.paint(new THREE.Color(tint));
    this.model.shade(SHAPE, dark ? 1 : 0);
  }

  #put(entry) {
    this.clear();
    this.entry = entry;
    this.recipe = creatureRecipe(entry);
    this.shared = isBuilt(this.recipe); // something else draws it too
    this.pose = POSES[entry.art] || POSES.standing;
    this.model = new Model(this.recipe);
    this.group.add(this.model.root);
    this.#place();
    this.still = reduceMotion();
    this.time = 0;
    this.since = this.still ? -Infinity : -STAND.GREETS_S; // seconds since its quirk began
    this.speed = this.still ? 0 : STAND.FIRST;
    this.yaw = Math.PI + this.pose.turn * RAD - this.speed / STAND.SLOWS; // it comes to rest as it is on film
  }

  /** It stands in the middle, on a disc on which it can turn, and all of that fits in the picture. */
  #place() {
    const { model, pose, disc, shadow, camera } = this;
    model.animate(pose.t, 0);
    model.rest();
    model.body.position.y = pose.up || 0;
    const box = new THREE.Box3().setFromObject(model.root);
    const [size, at] = [box.getSize(new THREE.Vector3()), box.getCenter(new THREE.Vector3())];
    this.hover = pose.flies ? size.y * STAND.HOVER : 0;
    this.stands = this.hover - box.min.y;
    model.root.position.set(-at.x, this.stands, -at.z);
    const wide = Math.hypot(size.x, size.z) / 2;
    const reach = Math.max(1, ...(this.recipe.quirk?.keys || []).map(([, { up = 0, tall = 1 }]) => up + tall)); // how high it gets with its quirk, × its height
    const tall = this.hover * 2 + size.y * reach;
    const radius = Math.max(wide * STAND.ROOM, tall * STAND.LEAST);
    const thick = radius * STAND.THICK;
    disc.scale.set(radius, thick, radius);
    shadow.scale.set(size.x * 0.5, 1, size.z * 0.5);
    shadow.position.y = radius * 0.004;

    const up = (STAND.CAMERA_UP + STAND.TILT * pose.tilt) * RAD;
    const towards = new THREE.Vector3(0, Math.sin(up), Math.cos(up));
    const over = new THREE.Vector3(0, Math.cos(up), -Math.sin(up));
    const rims = [[radius, -thick], [radius, 0], [wide, tall / 2], [wide * 0.7, tall]].flatMap(([r, y]) => ROUND.map(([c, s]) => new THREE.Vector3(r * c, y, r * s)));
    const heights = rims.map((p) => p.dot(over));
    const middle = over.clone().multiplyScalar((Math.max(...heights) + Math.min(...heights)) / 2);
    const slope = Math.tan((STAND.FOV / 2) * RAD) * STAND.FILL;
    const far = Math.max(...rims.map((p) => p.sub(middle)).map((p) => p.dot(towards) + Math.max(Math.abs(p.x) / camera.aspect, Math.abs(p.dot(over))) / slope));
    camera.position.copy(middle).addScaledVector(towards, far);
    camera.lookAt(middle);
  }

  /** With your finger. by: how far, as a share of its width */
  turn(by) {
    this.yaw += by * STAND.ALONG;
  }

  /** You let go of it at this speed: shares of its width a second. */
  let(speed) {
    this.speed = speed * STAND.ALONG;
  }

  /** It does its quirk. What has none only turns. */
  tap() {
    if (this.recipe.quirk) this.since = 0;
    else this.speed = STAND.PUSH;
  }

  update(dt) {
    const { model } = this;
    this.time += dt;
    this.since += dt;
    this.yaw += this.speed * dt;
    this.speed *= Math.exp(-dt * STAND.SLOWS);
    this.group.rotation.y = this.yaw;
    model.animate(this.pose.t + this.time, dt);
    if (!STAND.MOVES.includes(model.motion)) model.rest();
    model.body.position.y += this.pose.up || 0;
    model.root.position.y = this.stands + Math.sin(this.time * 1.9) * this.hover * 0.3;
    if (this.since > EVERY_S && !this.still) this.since = 0;
    const u = this.since / LASTS_S;
    model.quirk(u >= 0 && u < 1 ? u : null);
    studio().show(this.group, this.camera, this.g, LIGHT);
  }

  /** It's put away. */
  clear() {
    if (!this.model) return;
    this.model.dispose();
    if (!this.shared) forget(this.recipe);
    this.model = this.entry = null;
  }
}

// What moves around you on the map: your walking buddy, the signpost that pops up for every km, and an
// animal you release, running off. They live in scene metres near the avatar, not at a place on earth.

import * as THREE from 'three';
import { smoothingFactor, wrapPi } from '../core/geo.js';
import { coatOf } from '../core/skins.js';
import { Model } from './model.js';
import { creatureRecipe } from './model-kit.js';
import { toon } from './toon.js';

const LIFT = 0.25; // feet stay out of a slope

export class Companions {
  /** @param {import('./three-layer.js').ThreeLayer} layer */
  constructor(layer) {
    this.layer = layer;
    this.animalScale = layer.cfg.RENDER.WORLD_SCALE * layer.cfg.SPAWNS.SCALE;
    this.buddy = null; // a Model
    this.mood = 'calm';
    this.signs = []; // {root, age}
    this.runners = []; // {model, dir, age}
  }

  // --- the buddy ------------------------------------------------------------------------------------

  /** Your walking buddy (a catalogue entry) walks beside you; null sends it home. */
  setBuddy(entry) {
    this.buddy?.dispose();
    this.buddy = null;
    if (!entry) return;
    this.buddy = new Model(creatureRecipe(entry), { tint: coatOf(entry), snowy: this.layer.snowy, phase: 1 });
    this.buddy.root.position.copy(this.layer.player.root.position);
    this.layer.scene.add(this.buddy.root);
  }

  /** 'happy' (hops: its favourite biome) | 'calm' | 'sleepy' (curls up after standing still). */
  setMood(mood) {
    this.mood = mood;
  }

  /** Where the buddy is on screen (its gifts and hearts start there), or null. */
  buddyPoint() {
    return this.buddy ? this.layer.screenOfObject(this.buddy.root, 2) : null;
  }

  #moveBuddy(dt, t, zoom, decals) {
    const b = this.buddy;
    const { root, body } = b;
    const player = this.layer.player.root;
    const target = this.#beside(6.5, 3); // a little behind you, on your right
    const dx = target.x - root.position.x;
    const dz = target.z - root.position.z;
    const away = Math.hypot(dx, dz);
    // Far behind (a teleport, a hidden page): appear beside you instead of flying across the map.
    const f = away > 150 * zoom ? 1 : smoothingFactor(2.5, dt);
    root.position.set(root.position.x + dx * f, player.position.y + LIFT, root.position.z + dz * f);
    const moving = away > 0.8 * zoom;
    // Face where it's going; at rest, look the same way as you.
    const want = moving ? Math.atan2(-dx, -dz) : player.rotation.y;
    root.rotation.y += wrapPi(want - root.rotation.y) * smoothingFactor(5, dt);
    const asleep = this.mood === 'sleepy' && !moving;
    body.scale.set(...(asleep ? [1.1, 0.7, 1.1] : [1, 1, 1])); // curled up
    const hops = this.mood === 'happy' && !moving && b.recipe.motion !== 'float';
    b.motion = hops ? 'hop' : b.recipe.motion;
    if (asleep) b.rest();
    else b.animate(t, dt, { walking: moving });
    const k = this.animalScale * this.layer.cfg.MOVEMENT.BUDDY.SCALE * zoom;
    root.scale.setScalar(k);
    decals.shadow(root.position.x, player.position.y, root.position.z, 1.2 * k);
  }

  // --- signposts and released animals ------------------------------------------------------------------

  /** A signpost pops up just ahead of you for a few seconds (a trail marker). Returns it, for bubbles to start from. */
  popSignpost() {
    const root = signpost();
    root.position.copy(this.#onScreen(-7, 9)); // up and to the left of you, never behind
    root.rotation.y = -this.layer.bearing + 0.5;
    root.scale.setScalar(0.001);
    this.layer.scene.add(root);
    this.signs.push({ root, age: 0 });
    return root;
  }

  /** A recovered animal runs off into the map, up the screen, and is gone. */
  release(entry) {
    const model = new Model(creatureRecipe(entry), { tint: coatOf(entry), snowy: this.layer.snowy });
    const b = this.layer.bearing;
    model.root.position.copy(this.#onScreen(8, 5));
    model.root.rotation.y = -b;
    this.layer.scene.add(model.root);
    this.runners.push({ model, dir: new THREE.Vector3(Math.sin(b), 0, -Math.cos(b)), age: 0 });
  }

  update(dt, t, zoom, decals) {
    if (this.buddy) this.#moveBuddy(dt, t, zoom, decals);
    for (const s of this.signs) {
      s.age += dt;
      // Pop in with an overshoot, stand, shrink away.
      const grow = Math.min(1, s.age / 0.45);
      const pop = grow < 1 ? Math.sin(grow * Math.PI * 0.75) / Math.sin(Math.PI * 0.75) : 1;
      const k = this.layer.cfg.RENDER.WORLD_SCALE * pop * fade(SIGN_S - s.age, 0.5) * zoom;
      s.root.scale.setScalar(Math.max(0.001, k));
      s.root.rotation.y += dt * 0.4;
      decals.shadow(s.root.position.x, s.root.position.y, s.root.position.z, 1.5 * k);
      if (s.age >= SIGN_S) s.root.removeFromParent();
    }
    this.signs = this.signs.filter((s) => s.age < SIGN_S);
    for (const r of this.runners) {
      r.age += dt;
      const { root } = r.model;
      const running = r.age > 0.6; // a beat to look around, then off it goes
      if (running) root.position.addScaledVector(r.dir, 7 * zoom * dt);
      r.model.animate(t, dt, { walking: running });
      const k = this.animalScale * fade(RUN_S - r.age, 1.2) * zoom;
      root.scale.setScalar(Math.max(0.001, k));
      decals.shadow(root.position.x, root.position.y, root.position.z, 1.2 * k);
      if (r.age >= RUN_S) r.model.dispose();
    }
    this.runners = this.runners.filter((r) => r.age < RUN_S);
  }

  setSnowy(snowy) {
    this.buddy?.setWhen({ snowy });
  }

  /** The scene's origin moved by (dx, dz): stay where you are on earth. */
  shift(dx, dz) {
    for (const root of [this.buddy?.root, ...this.signs.map((s) => s.root), ...this.runners.map((r) => r.model.root)]) {
      if (root) root.position.set(root.position.x - dx, root.position.y, root.position.z - dz);
    }
  }

  /** Something is popping up or running: worth a smooth frame rate. */
  get busy() {
    return this.signs.length + this.runners.length > 0;
  }

  // --- spots near the avatar (metres before zoom scaling) --------------------------------------------------

  /** Seen from the avatar: x to its right, z behind it. */
  #beside(x, z) {
    const { position: p, rotation } = this.layer.player.root;
    const k = this.layer.objectScale;
    const c = Math.cos(rotation.y);
    const s = Math.sin(rotation.y);
    return { x: p.x + (x * c + z * s) * k, z: p.z + (-x * s + z * c) * k };
  }

  /** Seen on screen: x to the right, `up` the screen (the camera's bearing; north is −z). */
  #onScreen(x, up) {
    const p = this.layer.player.root.position;
    const k = this.layer.objectScale;
    const b = this.layer.bearing;
    return new THREE.Vector3(p.x + (Math.sin(b) * up + Math.cos(b) * x) * k, p.y, p.z + (-Math.cos(b) * up + Math.sin(b) * x) * k);
  }
}

const SIGN_S = 5.5; // how long a signpost stands
const RUN_S = 5; // how long a released animal stays in view
const fade = (left, over) => Math.min(1, Math.max(0, left / over));

let signParts = null;
/** A little wooden signpost with two arms. */
function signpost() {
  signParts ??= {
    post: new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 4.6, 7).translate(0, 2.3, 0), toon('#8a5a3c')),
    board: new THREE.BoxGeometry(2.6, 0.7, 0.18).translate(1.1, 0, 0),
    tip: new THREE.ConeGeometry(0.5, 0.6, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.26).translate(2.65, 0, 0),
    paint: [toon('#ffcf33', { emissive: '#6b4a00' }), toon('#5ccf6e')],
  };
  const { post, board, tip, paint } = signParts;
  const root = new THREE.Group();
  root.add(post.clone());
  for (const [y, turn, material] of [[4, 0.25, paint[0]], [3.1, -2.6, paint[1]]]) {
    const arm = new THREE.Group();
    arm.add(new THREE.Mesh(board, material), new THREE.Mesh(tip, material));
    arm.position.y = y;
    arm.rotation.y = turn;
    root.add(arm);
  }
  return root;
}

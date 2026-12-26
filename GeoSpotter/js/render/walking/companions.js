// What moves around you on the map: your walking buddy, the signpost that pops up for every km, and an
// animal you release, running off. They live in scene metres near the avatar, not at a place on earth.

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { clamp } from '../../core/base/maths.js';
import { smoothingFactor, wrapPi } from '../../core/base/geo.js';
import { quirkAt } from '../../core/wildlife/quirks.js';
import { coatOf } from '../../core/wildlife/skins.js';
import { Model } from '../models/model.js';
import { creatureRecipe, MARKS } from '../models/model-kit.js';

const LIFT = 0.25; // feet stay out of a slope
const SIGN_S = 5.5; // how long a signpost stands
const RUN_S = 5; // how long a released animal stays in view
const fade = (left, over) => clamp(left / over);

export class Companions {
  /** @param {import('../map/three-layer.js').ThreeLayer} layer */
  constructor(layer) {
    this.layer = layer;
    this.animalScale = CONFIG.RENDER.WORLD_SCALE * CONFIG.SPAWNS.SCALE;
    this.buddy = null; // a Model
    this.mood = 'calm';
    this.passing = []; // signposts and released animals: {model, age, stays (seconds), dir: which way it runs}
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
    const hops = this.mood === 'happy' && !moving && b.recipe.motion !== 'float';
    b.motion = hops ? 'hop' : b.recipe.motion;
    if (this.mood === 'sleepy' && !moving) {
      b.rest();
      body.scale.set(1.1, 0.7, 1.1); // curled up
    } else {
      b.animate(t, dt, { walking: moving });
      if (!moving) b.quirk(quirkAt(t, b.phase, CONFIG.QUIRKS));
    }
    const k = this.animalScale * CONFIG.MOVEMENT.BUDDY.SCALE * zoom;
    root.scale.setScalar(k);
    decals.shadow(root.position.x, player.position.y, root.position.z, 1.2 * k);
  }

  // --- signposts and released animals ------------------------------------------------------------------

  /** A signpost pops up just ahead of you for a few seconds (a trail marker). Returns it, for bubbles to start from. */
  popSignpost() {
    const model = new Model(MARKS.signpost);
    model.root.position.copy(this.#onScreen(-7, 9)); // up and to the left of you, never behind
    model.root.rotation.y = -this.layer.bearing + 0.5;
    model.root.scale.setScalar(0.001);
    this.layer.scene.add(model.root);
    this.passing.push({ model, age: 0, stays: SIGN_S });
    return model.root;
  }

  /** A recovered animal runs off into the map, up the screen, and is gone. */
  release(entry) {
    const model = new Model(creatureRecipe(entry), { tint: coatOf(entry), snowy: this.layer.snowy });
    const b = this.layer.bearing;
    model.root.position.copy(this.#onScreen(8, 5));
    model.root.rotation.y = -b;
    this.layer.scene.add(model.root);
    this.passing.push({ model, age: 0, stays: RUN_S, dir: new THREE.Vector3(Math.sin(b), 0, -Math.cos(b)) });
  }

  update(dt, t, zoom, decals) {
    if (this.buddy) this.#moveBuddy(dt, t, zoom, decals);
    for (const it of this.passing) {
      it.age += dt;
      const { root } = it.model;
      let k;
      if (it.dir) {
        const running = it.age > 0.6; // a beat to look around, then off it goes
        if (running) root.position.addScaledVector(it.dir, 7 * zoom * dt);
        it.model.animate(t, dt, { walking: running });
        k = this.animalScale * fade(it.stays - it.age, 1.2) * zoom;
      } else {
        // A signpost pops in with an overshoot, stands, shrinks away.
        const grow = Math.min(1, it.age / 0.45);
        const pop = grow < 1 ? Math.sin(grow * Math.PI * 0.75) / Math.sin(Math.PI * 0.75) : 1;
        k = CONFIG.RENDER.WORLD_SCALE * pop * fade(it.stays - it.age, 0.5) * zoom;
        root.rotation.y += dt * 0.4;
      }
      root.scale.setScalar(Math.max(0.001, k));
      decals.shadow(root.position.x, root.position.y, root.position.z, (it.dir ? 1.2 : 1.5) * k);
      if (it.age >= it.stays) it.model.dispose();
    }
    this.passing = this.passing.filter((it) => it.age < it.stays);
  }

  setSnowy(snowy) {
    this.buddy?.setWhen({ snowy });
  }

  /** The scene's origin moved by (dx, dz): stay where you are on earth. */
  shift(dx, dz) {
    for (const model of [this.buddy, ...this.passing.map((it) => it.model)]) {
      if (model) model.root.position.set(model.root.position.x - dx, model.root.position.y, model.root.position.z - dz);
    }
  }

  /** Something is popping up or running: worth a smooth frame rate. */
  get busy() {
    return this.passing.length > 0;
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

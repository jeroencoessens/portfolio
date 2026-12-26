// One model close to the player (or in the photo scene): its meshes, its colour, its idle movement.
// The recipe comes from js/data/models/models.js, the geometry from render/models/model-kit.js. Models face −z (north).

import * as THREE from 'three';
import { nearMeshes, variantOf } from './model-kit.js';
import { paintMaterial } from './toon.js';

// Materials are handed back and used again, so objects coming and going never make the GPU rebuild a shader.
const spare = [];
const NO_GLOW = new THREE.Color(0);

function takeMaterial(opacity) {
  const m = spare.pop() || paintMaterial();
  const clear = opacity < 1;
  if (m.transparent !== clear) {
    m.transparent = clear;
    m.needsUpdate = true;
  }
  m.opacity = opacity;
  m.shade.value.w = 0;
  return m;
}

export class Model {
  /**
   * @param {object} recipe  creatureRecipe(entry) or placeRecipe(asset)
   * @param {{tint?:THREE.ColorRepresentation, snowy?:boolean, freed?:boolean, phase?:number}} [o]
   *   phase: where in its idle movement it starts (radians), so copies don't move in step
   */
  constructor(recipe, { tint = '#ffffff', snowy = false, freed = false, phase = 0 } = {}) {
    this.recipe = recipe;
    this.motion = recipe.motion || null;
    this.phase = phase;
    this.root = new THREE.Group(); // place, turn and scale this one
    this.body = new THREE.Group(); // moves by itself
    this.root.add(this.body);
    this.meshes = [];
    this.materials = [];
    this.spin = phase;
    this.color = new THREE.Color(tint);
    this.glow = NO_GLOW;
    this.setWhen({ snowy, freed });
  }

  /** Snow or no snow, animals held or freed: shows the parts that belong to it. */
  setWhen(when) {
    this.when = { ...this.when, ...when };
    const variant = variantOf(this.recipe, this.when);
    if (variant === this.variant) return;
    this.variant = variant;
    this.#clear();
    const byOpacity = new Map();
    for (const { mover, at, opacity, geometry } of nearMeshes(this.recipe, this.when)) {
      if (!byOpacity.has(opacity)) byOpacity.set(opacity, takeMaterial(opacity));
      const mesh = new THREE.Mesh(geometry, byOpacity.get(opacity));
      mesh.position.set(...at);
      (mover === 'still' ? this.root : this.body).add(mesh);
      this.meshes.push({ mover, mesh });
    }
    this.materials = [...byOpacity.values()];
    this.paint(this.color, this.glow);
  }

  /** The model's own colour, and the light its coloured parts give off. */
  paint(color, glow = NO_GLOW) {
    if (color !== this.color) this.color.copy(color);
    this.glow = glow;
    for (const m of this.materials) {
      m.color.copy(this.color);
      m.emissive.copy(glow);
    }
  }

  /** Hide its colours behind this one: 0 = as it is, 1 = only a dark shape. */
  shade(color, amount) {
    for (const m of this.materials) m.shade.value.set(color.r, color.g, color.b, amount);
  }

  /**
   * Idle movement, every frame.
   * @param {number} t  seconds
   * @param {number} dt
   * @param {{walking?:boolean, spin?:number}} [o]  walking: on the move; spin: how fast a place's parts turn (rad/s)
   */
  animate(t, dt, { walking = false, spin = 0.6 } = {}) {
    if (this.motion) this.#moveBody(t, walking);
    this.spin += dt * spin;
    for (const { mover, mesh } of this.meshes) {
      if (mover === 'floats' || mover === 'floatspins') mesh.position.y = Math.sin(t * 2 + this.phase) * 0.4;
      if (mover === 'spins' || mover === 'floatspins') mesh.rotation.y = this.spin;
      const turn = PART_MOVES[mover];
      if (turn) turn(mesh.rotation, t, this.phase);
    }
  }

  /** Stand still, where it belongs: every movement starts from here. */
  rest() {
    this.body.position.set(0, 0, 0);
    this.body.rotation.set(0, 0, 0);
    this.body.visible = true; // a fish is only seen while it leaps
  }

  #moveBody(t, walking) {
    const ph = this.phase;
    const b = this.body;
    this.rest();
    switch (walking && this.motion !== 'float' ? 'walk' : this.motion) {
      case 'walk':
        b.position.y = Math.abs(Math.sin(t * 7 + ph)) * 0.18;
        break;
      case 'hop': {
        const u = (t * 0.45 + ph) % 1;
        b.position.y = u < 0.18 ? Math.sin((u / 0.18) * Math.PI) * 0.6 : 0;
        break;
      }
      case 'bob':
        b.position.y = Math.sin(t * 1.6 + ph) * 0.1;
        b.rotation.z = Math.sin(t * 1.1 + ph) * 0.05;
        break;
      case 'float':
        b.position.set(Math.sin(t * 0.7 + ph) * 1.1, 2.6 + Math.sin(t * 1.9 + ph) * 0.45, Math.cos(t * 0.9 + ph) * 0.9);
        b.rotation.y = Math.sin(t * 0.35 + ph) * 1.6;
        break;
      case 'jump': {
        const k = ((t * 0.33 + ph) % 1) / 0.32;
        b.visible = k < 1;
        if (!b.visible) break; // under water, at its spot
        b.rotation.x = (k - 0.5) * 2.2;
        b.position.set(0, Math.sin(k * Math.PI) * 2.2, b.rotation.x);
        break;
      }
      case 'sway':
        b.rotation.z = Math.sin(t * 1.2 + ph) * 0.05;
        b.rotation.x = Math.cos(t * 0.9 + ph) * 0.035;
        break;
      case 'crawl':
        b.position.z = Math.sin(t * 0.5 + ph) * 0.25;
        break;
      default: // idle: look around now and then
        b.rotation.y = Math.sin(t * 0.35 + ph) * 0.45;
    }
  }

  /** Take it out of the scene and hand its materials back. */
  dispose() {
    this.root.removeFromParent();
    this.#clear();
  }

  #clear() {
    for (const { mesh } of this.meshes) mesh.removeFromParent();
    spare.push(...this.materials);
    this.meshes = [];
    this.materials = [];
  }
}

const PART_MOVES = {
  flapL: (r, t, ph) => (r.z = -(0.2 + Math.sin(t * 13 + ph) * 0.65)),
  flapR: (r, t, ph) => (r.z = 0.2 + Math.sin(t * 13 + ph) * 0.65),
  flutterL: (r, t, ph) => (r.z = -Math.abs(Math.sin(t * 9 + ph)) * 1.1),
  flutterR: (r, t, ph) => (r.z = Math.abs(Math.sin(t * 9 + ph)) * 1.1),
  buzzL: (r, t, ph) => (r.z = -(0.25 + Math.sin(t * 46 + ph) * 0.35)),
  buzzR: (r, t, ph) => (r.z = 0.25 + Math.sin(t * 46 + ph) * 0.35),
  tail: (r, t, ph) => (r.y = Math.sin(t * 3 + ph) * 0.35),
  head: (r, t, ph) => (r.y = Math.sin(t * 0.6 + ph) * 0.9),
  graze: (r, t, ph) => (r.x = (-Math.max(0, Math.sin(t * 0.4 + ph) - 0.3) / 0.7) * 0.9),
};

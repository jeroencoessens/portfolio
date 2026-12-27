// Everything around the animal in the photo scene: ground, far landscape, water, scenery and weather. Every mesh is built once: an encounter only
// repaints it, and moves the water's points and the copies.

import * as THREE from 'three';
import { backdropFor } from '../../core/world/atmosphere.js';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';
import { Ground } from './ground.js';
import { Landscape } from './landscape.js';
import { Layout } from './layout.js';
import { Scenery } from './scenery.js';
import { Water } from './water.js';
import { LensWeather } from './weather.js';

export class Backdrop {
  /** @param {THREE.Scene} scene */
  constructor(scene) {
    this.root = new THREE.Group();
    scene.add(this.root);
    this.ground = new Ground(this.root);
    this.landscape = new Landscape(this.root);
    this.water = new Water(this.root);
    this.scenery = new Scenery(this.root);
    this.weather = new LensWeather(scene);
  }

  /**
   * @param {object} env  the biome, and the world now (core/world/world.js contextAt)
   * @param {object} o  as in Layout, and group: which group of life the animal is of
   * @returns {object} the style (core/world/atmosphere.js backdropFor)
   */
  paint(env, o) {
    const s = backdropFor(env.biome, env, ATMOSPHERE);
    const l = (this.layout = new Layout(s, o));
    this.ground.paint(s, l);
    this.landscape.paint(s, l);
    this.water.paint(s, l);
    this.scenery.paint(s, l, o.group);
    this.weather.paint(s, l.scale);
    return s;
  }

  /** How high the surface under the animal is (scene metres): the water's, or 0 on land. */
  get surface() {
    return this.layout.water && this.layout.land(0, 0) < 0 ? this.water.height : 0;
  }
}

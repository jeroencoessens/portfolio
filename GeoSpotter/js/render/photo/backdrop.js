// Everything around the animal in the photo scene, in the mood of a catching screen (bright, friendly) and in step
// with the map: the ground, the far landscape, water, scenery and weather, by biome, season, weather and time
// of day. Presentation only, no game rule; a port of the Unity app's Rendering/Photo.
//
// Light for phones: every mesh is built once; an encounter only rewrites colours, the water's points and the
// copies' places, from the spawn's seed. Nothing is made per frame.

import * as THREE from 'three';
import { Ground } from './ground.js';
import { Landscape } from './landscape.js';
import { Layout } from './layout.js';
import { Scenery } from './scenery.js';
import { backdropStyle } from './style.js';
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
   * Paint and place it all for this encounter.
   * @param {object} env  the biome and the world now (see backdropStyle)
   * @param {{seed:number, scale:number, subjectRadius:number, clearRadius:number, aquatic:boolean, swimmer:boolean, group?:string}} o
   *   scale: reference metres → scene metres; subjectRadius in scene metres; clearRadius in reference metres
   * @returns {object} the style (the viewfinder takes the sky, the haze and the sun's strength from it)
   */
  paint(env, o) {
    const s = backdropStyle(env);
    const l = (this.layout = new Layout(s, o));
    this.ground.paint(s, l);
    this.landscape.paint(s, l);
    this.water.paint(s, l);
    this.scenery.paint(s, l, o.group);
    this.weather.paint(s, l.scale);
    return s;
  }

  /** How high the surface is under the subject (scene metres): the water it swims in, or 0 on land. */
  get surface() {
    return this.layout.water && this.layout.land(0, 0) < 0 ? this.water.height : 0;
  }
}

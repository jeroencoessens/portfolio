// The flowers of your wild corner (app/wildlife/corner.js says which and where): they open one after another, from the middle out, sway for a while,
// and close again. All of one kind are one draw call (render/models/many.js).

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { ManyModels } from '../models/many.js';
import { creatureRecipe, farGeometry } from '../models/model-kit.js';

const OPEN_S = 0.55; // one flower…
const WAVE_S = 1.7; // …and from the first to the last
const CLOSE_S = 0.5;
const HEIGHTS_EVERY_S = 0.5; // terrain tiles stream in, so the ground is measured again now and then

/** Out of the ground, a little too far, and back: 0…1. */
const spring = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);

export class Blooms {
  /** @param {import('../map/three-layer.js').ThreeLayer} layer */
  constructor(layer) {
    this.layer = layer;
    this.scale = CONFIG.RENDER.WORLD_SCALE * CONFIG.SPAWNS.SCALE * CONFIG.CORNER.SCALE;
    this.many = new ManyModels(layer.scene);
    this.all = new Map(); // id → {flowers, age, closing}
    this.timer = 0;
  }

  /**
   * This one is open now; any other closes.
   * @param {{id:string, flowers:() => {lat:number, lng:number, entry:object, color:string, size:number, turn:number}[]}|null} corner  the middle ones first
   */
  set(corner) {
    for (const [id, b] of this.all) if (id !== corner?.id) b.closing ??= CLOSE_S;
    if (!corner || this.all.has(corner.id)) return;
    const flowers = corner.flowers();
    const made = flowers.map((f, i) => ({ ...f, tone: new THREE.Color(f.color), from: (i / flowers.length) * WAVE_S }));
    this.all.set(corner.id, { flowers: made, age: 0, closing: null });
    this.replace();
  }

  /** Their spots in the scene (its origin may have moved) and the ground there. */
  replace() {
    for (const { flowers } of this.all.values()) for (const f of flowers) Object.assign(f, this.layer.toLocal(f.lat, f.lng), { y: this.layer.elevationAt(f.lat, f.lng) });
  }

  /** @param {import('../map/decals.js').Decals} decals  this frame's ground marks */
  update(dt, zoom, decals) {
    if (!this.all.size && !this.drawn) return;
    this.timer += dt;
    if (this.layer.hasTerrain && this.timer > HEIGHTS_EVERY_S) {
      this.timer = 0;
      this.replace();
    }
    this.many.begin();
    for (const [id, b] of this.all) {
      b.age += dt;
      if (b.closing !== null && (b.closing -= dt) <= 0) {
        this.all.delete(id);
        continue;
      }
      const left = b.closing === null ? 1 : b.closing / CLOSE_S;
      for (const f of b.flowers) {
        const k = spring((b.age - f.from) / OPEN_S) * left * f.size * this.scale * zoom;
        if (k <= 0) continue;
        f.geometry ??= farGeometry(creatureRecipe(f.entry), {}); // when its turn comes: they aren't all made in one frame
        this.many.add(f.geometry, f.x, f.y, f.z, f.turn, k, f.tone, f.turn);
        decals.shadow(f.x, f.y, f.z, 0.9 * k);
      }
    }
    this.many.end();
    this.drawn = this.all.size > 0;
  }

  /** They're opening: worth a smooth frame rate. */
  get busy() {
    return [...this.all.values()].some((b) => b.closing !== null || b.age < WAVE_S + OPEN_S);
  }
}

/** All animals in the world, and how they move. */
import * as THREE from 'three';
import { toneOf } from '../config/look.js';
import { KINDS, beast, sizeOf } from './animals.js';
import { LENGTH, ahead, inShade, inView } from './bend.js';
import { Copies } from './copies.js';
import { material } from './materials.js';
import { EASE } from './motions.js';

const ROOM = 14; // of a kind at the same time
const { damp, euclideanModulo, lerp } = THREE.MathUtils;
const chance = (perSecond, dt) => Math.random() < perSecond * dt;
/** Turn the short way. */
const turnTo = (a, b, t) => a + (euclideanModulo(b - a + Math.PI, Math.PI * 2) - Math.PI) * t;

export class Beast {
  constructor(herd, { kind, young = false, n }) {
    Object.assign(this, {
      herd, kind, young, size: sizeOf(kind, young), tone: toneOf(n),
      x: 0, h: 0, y: 0, along: 0, turn: Math.PI, shown: 1, light: 1,
      step: 0, stride: 0, hop: 0, nod: 0, stretch: 0, blink: 0, ears: 0, tail: 0, aside: 0, lies: 0,
      // What they do by themselves: look around, blink, wag. `mood` is how lively.
      mood: 1, grazes: false, sleeps: false, clock: Math.random() * 10, untilBlink: 1 + Math.random() * 3,
      wants: { aside: 0, nod: 0, ears: 0 },
    });
  }

  /** @param {{x:number, along:number, h?:number, turn?:number}} place */
  put(place) {
    Object.assign(this, place);
    return this;
  }

  /**
   * One jump: down a bit, up, and soft on its feet.
   * @param {{x:number, along:number, h?:number}} to
   * @param {{seconds?:number, high?:number, turn?:number, land?:() => void}} [o]
   */
  async jump(to, { seconds = 0.3, high = 0.9, turn = null, land } = {}) {
    const from = { x: this.x, along: this.along, h: this.h, turn: this.turn };
    const far = euclideanModulo(to.along - from.along + LENGTH / 2, LENGTH) - LENGTH / 2;
    await this.herd.motions.run(seconds, (t) => {
      this.x = lerp(from.x, to.x, t);
      this.along = from.along + far * t;
      this.h = lerp(from.h, to.h ?? from.h, t);
      this.y = high * 4 * t * (1 - t);
      if (turn !== null) this.turn = turnTo(from.turn, turn, EASE.calm(Math.min(1, t * 1.6)));
      this.hop = Math.sin(Math.PI * t) * 0.75;
      this.stretch = 0.16 * Math.sin(Math.PI * t) - 0.2 * Math.max(0, 1 - t * 7);
      this.ears = -0.5 * (1 - t * 2);
    });
    this.hop = this.y = 0;
    land?.();
    this.squash();
  }
  /** Soft on its feet. It does not wait for that. */
  squash(much = 0.24) {
    this.herd.motions.run(0.26, (t) => {
      this.stretch = -much * Math.cos(t * Math.PI * 2.2) * (1 - t) ** 1.5;
    });
  }

  /** Walks there. @param {{x:number, along:number, h?:number}} to @param {{speed?:number, turn?:number}} [o] units a second */
  async walk(to, { speed = 3, turn = null } = {}) {
    const from = { x: this.x, along: this.along, h: this.h, turn: this.turn };
    const along = euclideanModulo(to.along - from.along + LENGTH / 2, LENGTH) - LENGTH / 2, far = Math.hypot(to.x - from.x, along);
    if (far < 0.05) return;
    const way = Math.atan2(to.x - from.x, -along), bounce = this.size < 0.8 ? 0.1 : 0.06;
    await this.herd.motions.run(far / speed, (t) => {
      this.x = lerp(from.x, to.x, t);
      this.along = from.along + along * t;
      this.h = lerp(from.h, to.h ?? from.h, t);
      this.turn = turnTo(from.turn, way, Math.min(1, t * far * 0.9));
      this.stride = Math.min(1, Math.min(t, 1 - t) * far * 2);
      this.y = Math.abs(Math.sin(this.step)) * bounce * this.stride;
    });
    this.stride = this.y = 0;
    if (turn !== null) await this.face(turn);
  }
  face(turn, seconds = 0.35) {
    const from = this.turn;
    return this.herd.motions.run(seconds, (t) => (this.turn = turnTo(from, turn, t)), EASE.calm);
  }
  /** Jumps on the spot, because it is so good. */
  async cheer(times = 2, high = 0.55) {
    for (let i = 0; i < times; i++) await this.jump({ x: this.x, along: this.along }, { seconds: 0.3, high: high * (1 - i * 0.18) });
  }
  async pop(seconds = 0.45) {
    await this.herd.motions.run(seconds, (t) => (this.shown = t), EASE.out);
  }
  async vanish(seconds = 0.3) {
    await this.herd.motions.run(seconds, (t) => (this.shown = 1 - t), EASE.in);
    this.herd.remove(this);
  }

  live(dt) {
    this.clock += dt;
    this.step += dt * 15;
    const { clock, wants, mood } = this, calm = 1 - Math.min(1, this.hop + this.stride);
    this.lies = damp(this.lies, this.sleeps ? 1 : 0, 4, dt);
    if (this.sleeps) this.blink = damp(this.blink, 1, 6, dt);
    else if ((this.untilBlink -= dt) < 0) {
      this.blink = this.untilBlink > -0.13 ? 1 : 0;
      if (!this.blink) this.untilBlink = 1.4 + Math.random() * 3.6;
    } else this.blink = damp(this.blink, 0, 30, dt);
    if (chance(0.55 * mood, dt)) wants.aside = (Math.random() - 0.5) * 1.3;
    if (chance(0.5 * mood, dt)) wants.aside = 0;
    if (this.grazes && chance(0.35, dt)) wants.nod = wants.nod ? 0 : 0.95;
    if (!this.grazes || this.sleeps) wants.nod = this.sleeps ? 0.3 : 0;
    if (chance(0.5, dt)) this.twitch = 0.25;
    this.twitch = Math.max(0, (this.twitch ?? 0) - dt);
    this.aside = damp(this.aside, (this.looks ?? wants.aside) * calm, 5, dt);
    this.nod = damp(this.nod, (wants.nod + (wants.nod > 0.5 ? Math.sin(clock * 9) * 0.06 : 0)) * calm, 4, dt);
    if (!this.hop) this.ears = damp(this.ears, this.twitch ? Math.sin(this.twitch * 40) * 0.5 : Math.sin(clock * 1.3) * 0.05, 14, dt);
    this.tail = Math.sin(clock * (6 + mood * 3)) * 0.32 * mood * (this.sleeps ? 0 : 1);
    this.breath = Math.sin(clock * (this.sleeps ? 1.6 : 2.6)) * 0.018;
  }
}

export class Herd {
  /** @param {import('./motions.js').Motions} motions */
  constructor(motions) {
    this.motions = motions;
    this.group = new THREE.Group();
    this.material = material(['BEAST', 'RIM']);
    this.kinds = new Map();
    this.all = new Set();
  }

  #kind(kind) {
    if (this.kinds.has(kind)) return this.kinds.get(kind);
    // Everybody of a kind shares the model, and has an own pose.
    const copies = new Copies(beast(kind).clone(), this.material, ROOM), { geometry } = copies.object;
    const own = (size) => new THREE.InstancedBufferAttribute(new Float32Array(ROOM * size), size);
    const pose = { gait: own(4), mood: own(4), neck: own(4) }, { neck, hip } = KINDS[kind];
    for (const [name, attribute] of Object.entries(pose)) geometry.setAttribute(name, attribute);
    for (let i = 0; i < ROOM; i++) pose.neck.setXYZW(i, ...neck, hip);
    const entry = { copies, pose, list: [] };
    this.group.add(copies.object);
    this.kinds.set(kind, entry);
    return entry;
  }

  /** @param {{kind:string, young?:boolean, n?:number}} who @returns {Beast} */
  add(who) {
    const own = this.#kind(who.kind), one = new Beast(this, who);
    if (own.list.length >= ROOM) this.remove(own.list[0]);
    own.list.push(one);
    this.all.add(one);
    return one;
  }
  remove(one) {
    this.all.delete(one);
    const own = this.kinds.get(one.kind);
    own.list = own.list.filter((other) => other !== one);
  }
  clear() {
    for (const one of [...this.all]) this.remove(one);
  }

  /** @param {number} dt @param {boolean} [all] also those you cannot see */
  update(dt, all = false) {
    for (const { copies, pose, list } of this.kinds.values()) {
      for (const one of list) one.live(dt);
      const near = all ? list : list.filter((one) => inShade(ahead(one.along)));
      const seen = all ? list : [...near, ...list.filter((one) => !near.includes(one) && inView(ahead(one.along)))];
      copies.shaded = near.length;
      copies.object.count = seen.length;
      copies.object.visible = seen.length > 0;
      seen.forEach((one, i) => {
        copies.put(i, { x: one.x, h: one.h + one.y, along: one.along, turn: one.turn, size: one.size });
        copies.look.setXYZW(i, one.shown, one.light, one.tone, one.lies);
        pose.gait.setXYZW(i, Math.sin(one.step) * 0.75 * one.stride, one.hop, one.nod, one.stretch + one.breath);
        pose.mood.setXYZW(i, one.blink, one.ears, one.tail, one.aside);
      });
      copies.look.needsUpdate = pose.gait.needsUpdate = pose.mood.needsUpdate = true;
    }
  }
}

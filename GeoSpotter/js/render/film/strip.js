// The strip of film: pull it up frame by frame, out of its canister or through what you have of one species. A roll ends on the light table.
// What comes out of a canister is a negative. It develops by itself from the moment you see it, wherever it is by then.

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { clamp } from '../../core/base/maths.js';
import { reduceMotion } from '../base/motion.js';
import { Blank, clearFrames } from './frame.js';
import { HOLES, PITCH } from './layout.js';
import { spring, still } from './spring.js';
import { sticker } from './sticker.js';

const LEADER = 0.95; // its length
const TONGUE = 0.6; // of which this much is cut narrow
const TAIL = 0.6;
const NEAR = 0.3; // this close to the gate a frame is seen
const IN_GATE = 0.12; // this close, and it has arrived
const PULL = 0.15; // pull this far, or as fast, and the next one comes
const FLING_S = 0.16; // how long it goes on when you let go
const STICK_S = 0.5; // until a frame on the light table gets its sticker
const KEEP = 2; // without a canister, this many frames exist on each side of the one you look at
const LOOK_AT = 0.04; // a frame you picked up from the table hangs at this height
const STEADY = 0.006; // less than this isn't leaning: a phone in your hand always trembles

export class Strip {
  /**
   * @param {{stage:object, darkroom:object, sound:object, on:{arrive:Function, seen:Function, end:Function, pick:Function}}} o
   *   sound: ui/base/sound.js · on.arrive(i): a frame is in the gate · seen(i): one has developed, wherever it is · end(): you pulled
   *   past the last one · pick(i): picked up from the table, or put back (−1)
   */
  constructor({ stage, darkroom, sound, on }) {
    Object.assign(this, { stage, darkroom, sound, on });
    this.pivot = new THREE.Group();
    stage.scene.add(this.pivot);
    stage.movers.add(this);
    this.tilt = { x: still(), y: still() };
    this.lean = { x: 0, y: 0 }; // how the phone is held…
    this.leant = { x: 0, y: 0 }; // …and how it was when this was last drawn for it
    this.clear();
  }

  clear() {
    for (const { frame, sticker: s } of this.slots || []) {
      frame?.dispose();
      for (const part of s ? [s.geometry, s.material.map, s.material] : []) part.dispose(); // its picture too, though it's shared: see clearFrames
    }
    this.leader?.dispose();
    this.tail?.dispose();
    clearFrames();
    this.leader = this.tail = this.can = null;
    this.slots = [];
    this.mode = 'strip';
    this.run = still();
    this.arrived = null;
    this.picked = -1;
    this.held = false;
    this.stage.dirty = true;
  }

  /**
   * @param {object[]} prints  for darkroom.frame(). sticker: the word on the one it gets on the light table, if any
   * @param {{canister?:object, gate?:number, start?:number}} o  canister: they come out of it, undeveloped; gate: where you look
   *   at them (height); start: the first one you see
   */
  load(prints, { canister = null, gate = 0, start = 0 } = {}) {
    this.clear();
    this.can = canister;
    this.gate = gate;
    this.slots = prints.map((print) => ({ print, frame: null, out: null, develop: canister ? 0 : 1, turn: still() })); // out: seconds since you saw it, or null
    if (canister) {
      this.leader = new Blank(LEADER, TONGUE);
      this.tail = new Blank(TAIL);
      this.pivot.add(this.leader.group, this.tail.group);
      this.run = still((canister.slot + 0.34 - gate - PITCH / 2 - LEADER) / PITCH);
      this.first = this.run.x;
    } else this.run = still(start);
    this.hole = Math.floor(this.run.x * HOLES);
  }

  /** The frame in the gate. */
  get current() {
    return clamp(Math.round(this.run.x), 0, this.slots.length - 1);
  }

  // --- the finger ---

  down() {
    this.held = true;
    this.dragged = { x: 0, y: 0 };
  }

  /** dx, dy: pixels since the last call. */
  move(dx, dy) {
    this.dragged.x += dx;
    this.dragged.y += dy;
    const far = this.stage.px * 0.4; // a finger this far tilts it all the way
    this.tilt.x.to = clamp(this.dragged.x / far, -1, 1);
    if (this.mode !== 'strip') {
      this.tilt.y.to = clamp(-this.dragged.y / far, -1, 1);
      return;
    }
    const step = -dy / this.stage.px / PITCH;
    const [lo, hi] = this.#ends();
    this.run.x += this.run.x + step > hi || this.run.x + step < lo ? step * 0.3 : step;
  }

  /** vy: how fast the finger went when it let go (px/s). */
  up(vx, vy) {
    if (!this.held) return;
    this.held = false;
    this.tilt.x.to = this.tilt.y.to = 0;
    if (this.mode !== 'strip') return;
    this.run.v = -vy / this.stage.px / PITCH;
    const further = this.run.v * FLING_S;
    if (!this.can) return void (this.run.to = clamp(Math.round(this.run.x + further), ...this.#ends()));
    // One frame for each pull, however hard.
    const pulled = further - this.dragged.y / this.stage.px / PITCH;
    if (Math.abs(pulled) > PULL) this.next(Math.sign(pulled));
  }

  #ends() {
    return [this.can && this.run.x < 0 ? this.first : 0, this.slots.length - 1];
  }

  tap(x, y) {
    if (this.mode === 'table') return this.#tapTable(x, y);
    if (this.can) return this.next();
    this.turnOver(this.current);
  }

  next(step = 1) {
    if (this.mode !== 'strip') return;
    const from = this.run.to;
    if (from < 0 && step < 0) return; // nothing is out yet
    const to = from < 0 ? 0 : Math.round(from) + step;
    if (this.can && to >= this.slots.length) return this.on.end();
    this.run.to = clamp(to, 0, this.slots.length - 1);
  }

  turnOver(i) {
    const s = this.slots[i];
    if (!s?.frame || s.develop < 1) return;
    s.frame.needBack();
    s.turn.to = s.turn.to ? 0 : 1;
    this.sound.turn();
  }

  /** A photo for the back came in, maybe after the frame was turned over. */
  addPhoto(print, photo) {
    print.photo = photo;
    this.slots.find((s) => s.print === print)?.frame?.renewBack();
    this.stage.dirty = true;
  }

  /** The mouse moves the light. x, y: −1…1 from the middle. */
  hover(x, y) {
    if (this.held || reduceMotion()) return;
    this.tilt.x.to = clamp(x, -1, 1);
    this.tilt.y.to = clamp(y, -1, 1);
  }

  /** The arrow keys. way: −1 or 1 */
  sideways(way) {
    if (this.mode === 'table') this.pickUp(this.picked + way);
    else this.hover(this.tilt.x.to + way * 0.5, 0);
  }

  // --- developing ---

  #develop(s, i, dt) {
    if (s.out === null || s.develop === 1) return false;
    const { LOOK_S, SECONDS } = CONFIG.ROLLS.DEVELOP;
    const seconds = SECONDS[s.print.finish];
    const was = s.develop;
    s.out += dt;
    s.develop = clamp((s.out - LOOK_S) / seconds, 0, 1);
    if (s.frame) s.frame.develop = s.develop;
    if (!was && s.develop) this.sound.develop(s.print.finish, seconds);
    if (s.develop === 1) {
      this.on.seen(i);
      // The light swings past once.
      if (!reduceMotion() && (this.mode === 'table' || i === this.current)) this.tilt.x.v += (i % 2 ? -1 : 1) * (6 + s.print.finish * 2.2);
    }
    return true;
  }

  // --- the light table ---

  /** Onto the light table. room: {top, bottom}, heights on the stage */
  lay(room) {
    this.arrange(room);
    this.mode = 'table';
    this.slots.forEach((s, i) => {
      const from = this.gate + (this.run.x - i) * PITCH;
      s.place = { x: still(0), y: still(clamp(from, -this.stage.h, this.stage.h)), size: still(1), turn: still(0), z: still(0) };
      s.wait = reduceMotion() ? 0 : 0.09 * i;
      this.sound.slide(s.wait);
      if (s.frame) this.#ready(s);
    });
    this.time = 0;
    this.pivot.position.set(0, 0, 0);
    this.pivot.rotation.set(0, 0, 0);
    this.leader?.group.removeFromParent();
    this.tail?.group.removeFromParent();
  }

  /** Where each frame lies, as big as fits. */
  arrange({ top, bottom }) {
    const { w } = this.stage;
    const n = this.slots.length;
    const gap = 0.1;
    const h = Math.max(0.4, top - bottom); // always some room, however small the screen
    let best = { s: 0 };
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const s = Math.min((w * 0.9) / (cols + gap * (cols - 1)), h / (rows * PITCH + gap * (rows - 1)), 0.8);
      if (s > best.s + 0.001) best = { s, cols, rows };
    }
    const { s: size, cols, rows } = best;
    this.slots.forEach((s, i) => {
      const row = Math.floor(i / cols);
      const inRow = row === rows - 1 ? n - row * cols : cols;
      const x = ((i % cols) - (inRow - 1) / 2) * size * (1 + gap);
      const y = (top + bottom) / 2 - (row - (rows - 1) / 2) * size * (PITCH + gap);
      s.lies = { x, y, size, turn: ((i * 37) % 7) * 0.012 - 0.036 };
    });
    this.stage.dirty = true;
  }

  #tapTable(x, y) {
    const p = this.stage.at(x, y);
    if (this.picked >= 0) {
      const inside = Math.abs(p.x) < 0.5 && Math.abs(p.y - LOOK_AT) < PITCH / 2;
      if (inside) return this.turnOver(this.picked);
      return this.putBack();
    }
    this.pickUp(this.slots.findIndex((s) => Math.abs(p.x - s.lies.x) < s.lies.size / 2 && Math.abs(p.y - s.lies.y) < (s.lies.size * PITCH) / 2));
  }

  pickUp(i) {
    if (this.mode !== 'table' || !this.slots[i]) return;
    if (this.picked >= 0) this.slots[this.picked].turn.to = 0;
    this.picked = i;
    this.sound.slide();
    this.on.pick(i);
  }

  putBack() {
    if (this.picked < 0) return false;
    this.slots[this.picked].turn.to = 0;
    this.picked = -1;
    this.sound.slide();
    this.on.pick(-1);
    return true;
  }

  // --- every animation frame ---

  update(dt) {
    if (!this.slots.length) return false;
    let moved = this.#makeNext();
    const loose = !this.held && !this.tilt.x.to && !this.tilt.y.to;
    for (const axis of [this.tilt.x, this.tilt.y]) moved = spring(axis, dt, loose ? 8 : 15, loose ? 0.3 : 0.85) || moved;
    moved = (this.mode === 'strip' ? this.#pull(dt) : this.#lie(dt)) || moved;
    const tilt = [clamp(this.tilt.x.x + this.lean.x, -1.3, 1.3), clamp(this.tilt.y.x + this.lean.y, -1.3, 1.3)];
    this.slots.forEach((s, i) => {
      if (!s.frame) return;
      moved = this.#develop(s, i, dt) || moved;
      moved = spring(s.turn, dt, 11, 0.75) || moved;
      const looked = this.mode === 'strip' ? i === this.current : i === this.picked;
      s.frame.tilt = looked || this.mode === 'table' ? tilt : [0, 0];
      const own = this.mode === 'table' && looked;
      s.frame.group.rotation.x = own ? -tilt[1] * 0.3 : 0;
      s.frame.group.rotation.y = s.turn.x * Math.PI + (own ? tilt[0] * 0.36 : 0);
      if (this.mode === 'strip') s.frame.group.position.z = Math.sin(clamp(s.turn.x, 0, 1) * Math.PI) * 0.45;
    });
    if (this.mode === 'strip') {
      this.pivot.position.y = this.gate;
      this.pivot.rotation.set(-tilt[1] * 0.22, tilt[0] * 0.3, 0);
    }
    if (Math.hypot(this.lean.x - this.leant.x, this.lean.y - this.leant.y) > STEADY) {
      Object.assign(this.leant, this.lean);
      moved = true;
    }
    return moved;
  }

  /** Makes one missing frame, the nearest, and lets go of those far away. */
  #makeNext() {
    const near = this.current;
    const wanted = (i) => !!this.can || this.mode === 'table' || Math.abs(i - near) <= KEEP;
    this.slots.forEach((s, i) => {
      if (!s.frame || wanted(i)) return;
      s.frame.dispose();
      s.frame = null;
    });
    const missing = this.slots.map((s, i) => ({ s, i })).filter(({ s, i }) => !s.frame && wanted(i)).sort((a, b) => Math.abs(a.i - near) - Math.abs(b.i - near))[0];
    if (!missing || !this.darkroom.ready) return false;
    this.#make(missing.s);
    return true;
  }

  #make(s) {
    s.frame = this.darkroom.frame(s.print);
    s.frame.develop = s.develop;
    this.pivot.add(s.frame.group);
    this.stage.renderer.initTexture(s.frame.uniforms.animal.value);
    if (this.mode === 'table') this.#ready(s);
  }

  /** For the light table: all of it shows, and it gets its sticker. */
  #ready(s) {
    s.frame.cut = -1e6;
    if (!s.print.sticker) return;
    s.sticker = sticker(s.print.sticker);
    s.sticker.visible = false;
    s.frame.group.add(s.sticker);
    s.stuck = still(0);
  }

  #pull(dt) {
    let moved = this.held;
    if (!this.held) moved = spring(this.run, dt, this.can && this.run.x < -0.3 ? 9 : 14, 1);
    else this.run.v = 0;
    const at = this.run.x;
    const hole = Math.floor(at * HOLES);
    if (hole !== this.hole && Math.abs(hole - this.hole) < 5) this.sound.tick();
    this.hole = hole;

    const i = this.current;
    if (i !== this.arrived && Math.abs(at - i) < IN_GATE) {
      this.arrived = i;
      this.sound.gate();
      this.on.arrive(i);
    }
    this.slots.forEach((slot, k) => {
      if (at > k - NEAR) slot.out ??= 0;
      if (!slot.frame) return;
      const off = at - k;
      slot.frame.group.position.set(0, off * PITCH, slot.frame.group.position.z);
      slot.frame.group.visible = Math.abs(off * PITCH) < this.stage.h * 0.9;
      const rest = off > 0 ? 0.07 : 0.2; // darker above the gate: words are written there
      slot.frame.dim = rest + (1 - rest) * clamp(1.35 - Math.abs(off) * 1.7, 0, 1);
      slot.frame.cut = this.can ? this.can.slot : -1e6;
    });
    for (const [blank, y] of [[this.leader, at * PITCH + PITCH / 2 + LEADER / 2], [this.tail, (at - this.slots.length + 1) * PITCH - PITCH / 2 - TAIL / 2]]) {
      if (!blank) continue;
      blank.group.position.y = y;
      blank.dim = 0.42;
      blank.cut = this.can.slot;
    }
    return moved;
  }

  #lie(dt) {
    let moved = false;
    this.time += dt;
    this.slots.forEach((s, i) => {
      if (this.time < s.wait || !s.frame) return void (moved = true);
      s.out ??= 0; // on the table you see them all
      const up = this.picked === i;
      const goal = up ? { x: 0, y: LOOK_AT, size: 0.96, turn: 0, z: 0.5 } : { ...s.lies, z: 0 };
      for (const [k, v] of Object.entries(s.place)) {
        v.to = goal[k];
        moved = spring(v, dt, 12, 0.8) || moved;
      }
      const { x, y, size, turn, z } = s.place;
      const g = s.frame.group;
      g.position.set(x.x, y.x, z.x);
      g.scale.setScalar(size.x);
      g.rotation.z = turn.x;
      g.visible = true;
      g.renderOrder = up ? 2 : 0;
      s.lit = (s.lit ?? 1) + ((this.picked < 0 || up ? 1 : 0.35) - (s.lit ?? 1)) * Math.min(1, dt * 12);
      s.frame.dim = s.lit;
      if (s.sticker) {
        const on = !up && s.develop === 1 && this.time > s.wait + STICK_S;
        if (on && !s.stuck.to) this.sound.stick();
        s.stuck.to = Number(on);
        moved = spring(s.stuck, dt, 18, 0.5) || moved;
        s.sticker.visible = s.stuck.x > 0.02;
        s.sticker.scale.setScalar(Math.max(0.02, s.stuck.x));
        s.sticker.material.color.setScalar(s.lit);
      }
    });
    return moved || this.time < 1.5;
  }
}

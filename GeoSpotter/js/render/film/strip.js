// The strip of film. Pull it up frame by frame, out of its canister or through what you have of one species. What comes out of
// a canister is still a negative: hold on and you can study it, let go and it develops. At the end the frames lie on the
// light table, where you pick one up and turn it over.

import * as THREE from 'three';
import { Blank, clearFrames } from './frame.js';
import { HOLES, PITCH } from './layout.js';
import { clamp, spring, still } from './spring.js';
import { calm } from './stage.js';

const LEADER = 0.95; // its length
const TONGUE = 0.6; // of which this much is cut narrow
const TAIL = 0.6;
const LOOK_S = 0.7; // a negative waits this long before it develops by itself
const DEVELOP_S = [0.95, 1.05, 1.3, 1.7, 2.2]; // per finish
const KEEP = 2; // frames that exist on each side of the one you look at: you never see further
const STEADY = 0.006; // a phone in your hand always trembles: less than this isn't leaning

/** What a photographer does on a contact sheet: a red grease pencil around the ones to keep. */
const mark = (() => {
  const plane = new THREE.PlaneGeometry(1.06, 1.317);
  let texture;
  return () => {
    if (!texture) {
      const canvas = Object.assign(document.createElement('canvas'), { width: 330, height: 410 });
      const g = canvas.getContext('2d');
      g.strokeStyle = '#e5352b';
      g.lineCap = g.lineJoin = 'round';
      const around = [[40, 26], [170, 18], [298, 30], [306, 110], [300, 280], [304, 384], [180, 392], [34, 386], [24, 300], [30, 120], [22, 14]];
      for (const [wide, seen, off] of [[8, 0.95, 0], [4, 0.5, 4]]) {
        g.lineWidth = wide;
        g.globalAlpha = seen;
        g.beginPath();
        g.moveTo(around[0][0] - 22, around[0][1] + off);
        for (let i = 0; i < around.length - 1; i++) {
          const [x, y] = around[i];
          const [nx, ny] = around[i + 1];
          g.quadraticCurveTo(x + off, y + off * 0.6, (x + nx) / 2, (y + ny) / 2);
        }
        g.lineTo(26 + off, 4);
        g.stroke();
      }
      texture = new THREE.CanvasTexture(canvas);
    }
    return new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false }));
  };
})();

export class Strip {
  /**
   * @param {{stage:object, darkroom:object, sound:object, on:{arrive:Function, seen:Function, end:Function, pick:Function}}} o
   *   sound: ui/sound.js · on.arrive(i): a frame is in the gate · seen(i): …and developed · end(): you pulled past the last
   *   one · pick(i): picked up from the table, or put back (−1)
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
    for (const { frame, ring } of this.slots || []) {
      frame?.dispose();
      for (const part of ring ? [ring.geometry, ring.material.map, ring.material] : []) part.dispose();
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
   * @param {object[]} prints  (darkroom.js) `keep`: it gets the red pencil on the light table
   * @param {{canister?:object, gate?:number, start?:number}} o  canister: they come out of it, undeveloped; gate: where you look
   *   at them (height); start: the first one you see
   */
  load(prints, { canister = null, gate = 0, start = 0 } = {}) {
    this.clear();
    this.can = canister;
    this.gate = gate;
    this.slots = prints.map((print) => ({ print, frame: null, state: canister ? 'negative' : 'done', develop: canister ? 0 : 1, turn: still() }));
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

  // --- what the finger does ----------------------------------------------------------------------------------------------

  down() {
    this.held = true;
    this.from = this.run.x;
    this.speed = 0;
    this.dragged = { x: 0, y: 0 };
  }

  /** dx, dy: pixels since the last call; dt: seconds. */
  move(dx, dy, dt) {
    this.dragged.x += dx;
    this.dragged.y += dy;
    const far = this.stage.px * 0.4; // as far as it tilts
    this.tilt.x.to = clamp(this.dragged.x / far, -1, 1);
    if (this.mode !== 'strip') {
      this.tilt.y.to = clamp(-this.dragged.y / far, -1, 1);
      return;
    }
    const step = -dy / this.stage.px / PITCH;
    const [lo, hi] = this.#ends();
    this.run.x += this.run.x + step > hi || this.run.x + step < lo ? step * 0.3 : step;
    this.speed += (step / Math.max(dt, 0.004) - this.speed) * 0.4;
  }

  /** rested: the finger lay still before it let go. */
  up(rested) {
    if (!this.held) return;
    this.held = false;
    this.tilt.x.to = this.tilt.y.to = 0;
    if (this.mode !== 'strip') return;
    if (rested) this.speed = 0;
    const [lo, hi] = this.#ends();
    const far = this.run.x + this.speed * 0.16;
    this.run.v = this.speed;
    if (this.can) {
      if (this.run.x > this.slots.length - 0.86) return this.on.end();
      // One frame at a time, however hard you pull.
      const next = this.from < -0.5 ? (far > this.first + 0.12 ? 0 : this.first) : clamp(Math.round(far + (far > this.from ? 0.2 : -0.2)), Math.round(this.from) - 1, Math.round(this.from) + 1);
      this.run.to = clamp(next, this.from < -0.5 ? this.first : 0, this.slots.length - 1);
    } else this.run.to = clamp(Math.round(far), lo, hi);
  }

  #ends() {
    return [this.can && this.run.x < 0 ? this.first : 0, this.slots.length - 1];
  }

  /** The tap does what's next: develop, go on, pick up, turn over. */
  tap(x, y) {
    if (this.mode === 'table') return this.#tapTable(x, y);
    if (this.can) return this.next();
    this.turnOver(this.current);
  }

  next(step = 1) {
    if (this.mode !== 'strip') return;
    if (this.can && this.run.x < -0.5) return (this.run.to = 0);
    const s = this.slots[this.current];
    if (this.can && step > 0 && s.state !== 'done' && this.arrived === this.current) return s.state === 'negative' ? this.#start(s) : this.#finish(this.current);
    const to = Math.round(this.run.to) + step;
    if (this.can && to >= this.slots.length) return this.on.end();
    this.run.to = clamp(to, 0, this.slots.length - 1);
  }

  turnOver(i) {
    const s = this.slots[i];
    if (!s?.frame || s.state !== 'done') return;
    s.frame.needBack();
    s.turn.to = s.turn.to ? 0 : 1;
    this.sound.turn();
  }

  /** The photo you took yourself is there: it goes on the back, also when you turned the frame over before it came. */
  addPhoto(print, photo) {
    print.photo = photo;
    this.slots.find((s) => s.print === print)?.frame?.renewBack();
    this.stage.dirty = true;
  }

  /** A mouse over the frame moves the light. x, y: −1…1 from its middle. */
  hover(x, y) {
    if (this.held || calm.matches) return;
    this.tilt.x.to = clamp(x, -1, 1);
    this.tilt.y.to = clamp(y, -1, 1);
  }

  /** The arrow keys: on the table the next frame, else the light a step to the side. */
  sideways(way) {
    if (this.mode === 'table') this.pickUp(this.picked + way);
    else this.hover(this.tilt.x.to + way * 0.5, 0);
  }

  // --- developing ----------------------------------------------------------------------------------------------------------

  #start(s) {
    s.state = 'developing';
    this.sound.develop(s.print.finish, DEVELOP_S[s.print.finish]);
  }

  #finish(i) {
    const s = this.slots[i];
    if (s.state === 'done') return;
    s.state = 'done';
    s.develop = 1;
    if (s.frame) s.frame.develop = 1;
    this.on.seen(i);
    // The light swings past, so you see what it's made of.
    if (!calm.matches) this.tilt.x.v += (i % 2 ? -1 : 1) * (6 + s.print.finish * 2.2);
  }

  /** Straight to the light table. */
  showAll() {
    this.slots.forEach((_, i) => this.#finish(i));
    this.on.end();
  }

  // --- the light table -----------------------------------------------------------------------------------------------------

  /** Cut the strip and lay its frames down, as big as fits between these heights. */
  lay(room) {
    this.arrange(room);
    this.slots.forEach((s, i) => {
      if (!s.frame) this.#make(s); // you were quick
      const from = this.gate + (this.run.x - i) * PITCH;
      s.place = { x: still(0), y: still(clamp(from, -this.stage.h, this.stage.h)), size: still(1), turn: still(0), z: still(0) };
      s.wait = calm.matches ? 0 : 0.09 * i;
      this.sound.slide(s.wait);
      s.frame.cut = -1e6;
      if (s.print.keep) {
        s.ring = mark();
        s.ring.position.z = 0.02;
        s.ring.rotation.z = (i % 3) * 0.03 - 0.03;
        s.ring.visible = false;
        s.frame.group.add(s.ring);
        s.ringed = still(0);
        this.sound.pencil(s.wait + 0.55);
      }
    });
    this.mode = 'table';
    this.time = 0;
    this.pivot.position.set(0, 0, 0);
    this.pivot.rotation.set(0, 0, 0);
    this.leader?.group.removeFromParent();
    this.tail?.group.removeFromParent();
  }

  /** Where each frame lies: again when the screen turns. */
  arrange({ top, bottom }) {
    const { w } = this.stage;
    const n = this.slots.length;
    const gap = 0.1;
    const h = Math.max(0.4, top - bottom); // always some, on however small a screen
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
      const inside = Math.abs(p.x) < 0.5 && Math.abs(p.y - 0.04) < PITCH / 2;
      if (inside) return this.turnOver(this.picked);
      return this.putBack();
    }
    this.pickUp(this.slots.findIndex((s) => Math.abs(p.x - s.lies.x) < s.lies.size / 2 && Math.abs(p.y - s.lies.y) < (s.lies.size * PITCH) / 2));
  }

  /** Pick one up from the table; the one you were holding goes back. */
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

  // --- every frame of the screen -------------------------------------------------------------------------------------------

  update(dt) {
    if (!this.slots.length) return false;
    let moved = this.#makeNext();
    const loose = !this.held && !this.tilt.x.to && !this.tilt.y.to;
    for (const axis of [this.tilt.x, this.tilt.y]) moved = spring(axis, dt, loose ? 8 : 15, loose ? 0.3 : 0.85) || moved;
    moved = (this.mode === 'strip' ? this.#pull(dt) : this.#lie(dt)) || moved;
    const tilt = [clamp(this.tilt.x.x + this.lean.x, -1.3, 1.3), clamp(this.tilt.y.x + this.lean.y, -1.3, 1.3)];
    this.slots.forEach((s, i) => {
      if (!s.frame) return;
      if (s.state === 'developing') {
        s.develop += dt / DEVELOP_S[s.print.finish];
        s.frame.develop = Math.min(1, s.develop);
        if (s.develop >= 1) this.#finish(i);
        moved = true;
      }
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

  /** Make one frame that's needed and isn't there yet; let go of what's far away. */
  #makeNext() {
    const near = this.current;
    const wanted = (i) => !!this.can || this.mode === 'table' || Math.abs(i - near) <= KEEP;
    this.slots.forEach((s, i) => {
      if (!s.frame || wanted(i)) return;
      s.frame.dispose();
      s.frame = null;
    });
    const missing = this.slots.map((s, i) => ({ s, i })).filter(({ s, i }) => !s.frame && wanted(i)).sort((a, b) => Math.abs(a.i - near) - Math.abs(b.i - near))[0];
    if (missing) this.#make(missing.s);
    return !!missing;
  }

  #make(s) {
    s.frame = this.darkroom.frame(s.print);
    s.frame.develop = s.develop;
    this.pivot.add(s.frame.group);
    this.stage.renderer.initTexture(s.frame.uniforms.animal.value);
  }

  #pull(dt) {
    let moved = this.held;
    if (!this.held) moved = spring(this.run, dt, this.can && this.run.x < -0.3 ? 9 : 14, 1);
    else this.run.v = 0;
    const at = this.run.x;
    const hole = Math.floor(at * HOLES);
    if (hole !== this.hole && Math.abs(hole - this.hole) < 5) this.sound.tick();
    this.hole = hole;

    const i = Math.round(at);
    const s = this.slots[i];
    if (this.arrived !== null && Math.abs(at - this.arrived) > 0.3) this.arrived = null;
    if (s && !this.held && Math.abs(at - i) < 0.02 && this.arrived !== i) {
      this.arrived = i;
      this.waited = 0;
      this.sound.gate();
      this.on.arrive(i);
    }
    if (s?.state === 'negative' && this.arrived === i && s.frame) {
      moved = true;
      if (!this.held && (this.waited += dt) > LOOK_S) this.#start(s);
    }
    this.slots.forEach((slot, k) => {
      if (this.can && k < at - 0.4) this.#finish(k); // you pulled on before it was done
      if (!slot.frame) return;
      const off = at - k;
      slot.frame.group.position.set(0, off * PITCH, slot.frame.group.position.z);
      slot.frame.group.visible = Math.abs(off * PITCH) < this.stage.h * 0.9;
      const rest = off > 0 ? 0.07 : 0.2; // what's written above it has to stay readable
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
      if (this.time < s.wait) return void (moved = true);
      const up = this.picked === i;
      const goal = up ? { x: 0, y: 0.04, size: 0.96, turn: 0, z: 0.5 } : { ...s.lies, z: 0 };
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
      if (s.ring) {
        s.ringed.to = up || this.time < s.wait + 0.5 ? 0 : 1;
        moved = spring(s.ringed, dt, 16, 0.55) || moved;
        s.ring.scale.setScalar(Math.max(0.001, 1.25 - s.ringed.x * 0.25));
        s.ring.material.opacity = clamp(s.ringed.x, 0, 1) * s.lit * s.lit;
        s.ring.visible = s.ringed.x > 0.02;
      }
    });
    return moved || this.time < 1.5;
  }
}

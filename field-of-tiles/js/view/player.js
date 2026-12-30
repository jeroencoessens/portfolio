/** Wolfer. */
import * as THREE from 'three';
import { LAMP } from '../config/look.js';
import { turn } from '../sim/vector.js';
import { halo } from './lamps.js';
import { single, uniforms } from './materials.js';
import { group, part, vehicle } from './vehicles.js';

const FUR = '#f0e4cd', FUR_LIGHT = '#fbf5e8', FUR_SHADE = '#dfcfb2', PINK = '#efa398', COLLAR = '#f7f4ee';
const TROUSERS = '#cfbc9a', TROUSERS_HEM = '#b8a481', SHOES = '#9b6c4b', IRON = '#5b5047';
const SIZE = 1.12, HIP = 0.72;
const SIDES = [-1, 1];
const smooth = { smooth: true };
const soft = { smooth: true, detail: 2 };
const round = { smooth: true, detail: 3 };

/** Height and distance forward of the seat, and the height of the vehicle. */
const SEATS = {
  raft: { y: -0.45, z: -0.3, lift: 0.05 },
  boat: { y: -0.1, z: -0.5, lift: 0.1 },
  bus: { y: 0.95, z: 0.1, lift: 0 },
  plane: { y: -0.25, z: 0.05, lift: 3.4 },
};

const { clamp, damp } = THREE.MathUtils;

/** Knitted diamonds for the jumper. */
function argyle(base, dark, light) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 128 });
  const g = canvas.getContext('2d');
  const diamond = (x, y, w, h) => {
    g.beginPath();
    g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.lineTo(x - w, y); g.closePath();
  };
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = dark;
  g.fillRect(0, 112, 512, 16);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? light : '#ffffffbb';
    diamond(32 + i * 64, 58, 28, 32);
    g.fill();
  }
  g.strokeStyle = 'rgba(255,255,255,.55)';
  g.lineWidth = 2;
  g.setLineDash([7, 5]);
  for (let i = 0; i < 10; i++) {
    diamond(i * 64 - 32, 58, 32, 36);
    g.stroke();
  }
  return new THREE.CanvasTexture(canvas);
}

// ── The body, drawn into shapes ─────────────────────────────────────────

const collar = (jumper) => (s) => s
  .ball(0.37, jumper, { at: [0, 0.03, 0], size: [1, 0.35, 1], ...soft })
  .ball(0.26, jumper, { at: [0, 0.6, 0], size: [1, 0.5, 1], ...soft })
  .tube(0.17, 0.21, 0.1, COLLAR, { at: [0, 0.62, 0], sides: 14, ...smooth })
  .cone(0.09, 0.2, COLLAR, { at: [-0.07, 0.68, 0.19], turn: [2.7, 0, 0.5], sides: 4 })
  .cone(0.09, 0.2, COLLAR, { at: [0.07, 0.68, 0.19], turn: [2.7, 0, -0.5], sides: 4 });

const face = (happy) => (s) => {
  const [inner, outer] = happy ? [0.66, 0.69] : [0.665, 0.625]; // of the eyebrows
  s.ball(0.5, FUR, { at: [0, 0.4, 0], size: [1.08, 0.98, 0.96], ...round })
    .ball(0.25, FUR, { at: [0, 0.27, 0.42], size: [1, 0.72, 1], ...round })
    .ball(0.24, FUR_LIGHT, { at: [0, 0.2, 0.38], size: [1.05, 0.6, 1], ...round })
    .ball(0.075, '#3d3231', { at: [0, 0.36, 0.67], size: [1.2, 0.85, 0.8], ...soft })
    .ball(0.12, '#c9675f', { at: [0, happy ? 0.11 : 0.14, 0.5], size: [0.9, happy ? 0.6 : 0.28, 0.6], ...soft });
  for (const x of SIDES) {
    s.ball(0.115, '#ffffff', { at: [x * 0.2, 0.47, 0.41], size: [0.85, 1.1, 0.5], ...round })
      .ball(0.082, '#4f86c6', { at: [x * 0.2, 0.465, 0.455], size: [0.85, 1.1, 0.4], ...soft })
      .ball(0.05, '#1d2430', { at: [x * 0.2, 0.465, 0.48], size: [0.85, 1.1, 0.4], ...soft })
      .ball(0.02, '#ffffff', { at: [x * 0.2 + 0.03, 0.51, 0.505], ...smooth })
      .limb([x * 0.13, inner, 0.42], [x * 0.29, outer, 0.37], 0.018, 0.014, '#b9a27c', smooth);
    for (const [r, h, out, y, z, tilt] of [[0.2, 0.32, 0.4, 0.25, 0.08, 2.25], [0.15, 0.24, 0.42, 0.36, 0.06, 1.75]]) {
      s.cone(r, h, FUR, { at: [x * out, y, z], turn: [0, 0, x * -tilt], size: [1, 1, 0.8], sides: 10, ...smooth });
    }
  }
  const tufts = [[0.1, 0.26, 0, 0.16, 0.15], [0.09, 0.22, 0.08, 0.1, -0.5], [0.09, 0.2, -0.08, 0.1, 0.6]];
  for (const [r, h, x, z, tilt] of tufts) {
    s.cone(r, h, FUR, { at: [x, 0.81, z], turn: [0.65, 0, tilt], sides: 9, ...smooth });
  }
};
const lids = (s) => SIDES.forEach((x) =>
  s.ball(0.125, FUR, { at: [x * 0.2, 0.47, 0.42], size: [0.9, 1.1, 0.58], ...soft }));
const ear = (s) => s
  .cone(0.2, 0.74, FUR, { at: [0, -0.06, 0], size: [1, 1, 0.52], sides: 12, ...smooth })
  .cone(0.135, 0.56, PINK, { at: [0, -0.02, 0.055], size: [1, 1, 0.5], sides: 12, ...smooth });
const arm = (x, jumper, cuffs) => (s) => s
  .ball(0.12, jumper, soft)
  .limb([0, 0, 0], [x * 0.09, -0.42, 0.02], 0.115, 0.1, jumper, { sides: 12, ...smooth })
  .tube(0.108, 0.108, 0.07, cuffs, { at: [x * 0.09, -0.45, 0.02], sides: 12, ...smooth })
  .ball(0.115, FUR, { at: [x * 0.095, -0.52, 0.03], ...soft });
const leg = (s) => s
  .limb([0, 0.04, 0], [0, -0.55, 0], 0.17, 0.125, TROUSERS, { sides: 12, ...smooth })
  .tube(0.135, 0.135, 0.06, TROUSERS_HEM, { at: [0, -0.58, 0], sides: 12, ...smooth })
  .ball(0.16, SHOES, { at: [0, -0.62, 0.06], size: [0.85, 0.62, 1.3], ...soft });
const tail = (s) => s
  .limb([0, 0, 0.02], [0, 0.1, -0.3], 0.08, 0.17, FUR_SHADE, { sides: 12, ...smooth })
  .ball(0.2, FUR_SHADE, { at: [0, 0.16, -0.42], turn: [0.5, 0, 0], size: [0.95, 0.95, 1.5], ...soft })
  .ball(0.13, FUR_LIGHT, { at: [0, 0.27, -0.64], turn: [0.6, 0, 0], size: [0.9, 0.9, 1.4], ...soft });

/** Hangs from the hand at night. */
const lantern = (s) => s
  .limb([0, 0, 0], [0, -0.12, 0], 0.016, 0.016, IRON)
  .tube(0.04, 0.12, 0.07, IRON, { at: [0, -0.18, 0], sides: 6 })
  .tube(0.09, 0.09, 0.17, '#ffe2a0', { at: [0, -0.35, 0], sides: 6, glow: LAMP })
  .tube(0.11, 0.11, 0.04, IRON, { at: [0, -0.39, 0], sides: 6 });

export class PlayerModel {
  /** @param {{jumper?:string, cuffs?:string, diamonds?:string, happy?:boolean}} [o] colours, and the face */
  constructor({ jumper = '#5068b8', cuffs = '#3d529c', diamonds = '#8fa4e0', happy = false } = {}) {
    this.object = new THREE.Group();
    this.object.scale.setScalar(SIZE);
    this.tilt = group(this.object); // leans in turns
    this.wolf = group(this.tilt);
    this.hips = group(this.wolf, [0, HIP, 0]);
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.37, 0.62, 22, 1, true).translate(0, 0.31, 0),
      single({ map: argyle(jumper, cuffs, diamonds) }),
    );
    torso.castShadow = true;
    torso.rotation.y = 0.2;
    this.hips.add(torso);
    part(collar(jumper), this.hips);

    this.head = group(this.hips, [0, 0.72, 0]);
    part(face(happy), this.head);
    this.lids = part(lids, this.head);
    this.ears = SIDES.map((x) => {
      const at = group(this.head, [x * 0.29, 0.72, -0.03]);
      at.rotation.z = x * -0.17;
      part(ear, at);
      return at;
    });
    this.arms = SIDES.map((x) => {
      const at = group(this.hips, [x * 0.27, 0.54, 0]);
      part(arm(x, jumper, cuffs), at);
      return at;
    });
    this.lantern = part(lantern, this.arms[1], [0.095, -0.56, 0.05]);
    this.lantern.add(halo(0.1));
    this.lantern.children[0].position.y = -0.26;
    this.lantern.visible = false;
    this.legs = SIDES.map((x) => {
      const at = group(this.wolf, [x * 0.17, HIP, 0]);
      part(leg, at);
      return at;
    });
    this.tail = group(this.hips, [0, 0.08, -0.3]);
    part(tail, this.tail);

    /** Which boat, bus or plane, as a name from vehicles.js. */
    this.look = (kind) => kind;
    this.vehicles = new Map(); // made on first use
    this.vehicle = null; // the current one
    this.lift = 0;
    this.bank = 0;
    this.lastFacing = 0;
    this.cheer = 0;
    this.time = 0;
  }

  /** A jump of joy. */
  celebrate() {
    this.cheer = 1;
  }

  /** @param {import('../sim/walker.js').Walker} walker */
  update(dt, walker) {
    this.time += dt;
    this.cheer = Math.max(0, this.cheer - dt * 1.6);
    const seat = SEATS[walker.mode];
    this.#ride(dt, walker, seat);
    this.#move(walker, seat);
  }

  /** Get in or out for this way of moving. */
  #board(id) {
    if (id && !this.vehicles.has(id)) this.vehicles.set(id, vehicle(id, this.tilt));
    const next = this.vehicles.get(id) ?? null;
    if (next === this.vehicle) return;
    if (this.vehicle) this.vehicle.visible = false;
    if (next) next.visible = true;
    this.vehicle = next;
  }

  #ride(dt, { mode, facing }, seat) {
    const t = this.time, { rotation, position } = this.tilt;
    this.#board(seat && (mode === 'raft' ? mode : this.look(mode)));
    const turning = turn(this.lastFacing, facing) / Math.max(dt, 0.001);
    this.lastFacing = facing;
    this.bank = damp(this.bank, clamp(-turning * 0.12, -0.5, 0.5), 6, dt);
    this.lift = damp(this.lift, seat?.lift ?? 0, 4, dt);
    position.y = this.lift;
    if (mode === 'raft' || mode === 'boat') {
      position.y += Math.sin(t * 2.2) * 0.05;
      rotation.set(Math.sin(t * 1.9) * 0.03, 0, Math.sin(t * 1.6) * 0.04 + this.bank * 0.3);
    } else if (mode === 'plane') {
      position.y += Math.sin(t * 1.7) * 0.12;
      rotation.set(0.05, 0, this.bank);
      this.vehicle.propeller.rotation.z = t * 28;
    } else {
      rotation.set(0, 0, this.bank * 0.25);
      if (this.vehicle) this.vehicle.body.position.y = Math.abs(Math.sin(t * 17)) * 0.035;
    }
  }

  #move({ mode, speed, walked }, seat) {
    const t = this.time;
    const running = !seat && speed > 0.2, cheering = this.cheer > 0;
    const stride = running ? clamp(0.35 + speed * 0.07, 0.4, 1.05) : 0;
    const phase = walked * (speed > 8 ? 1.75 : 2.3), swing = Math.sin(phase) * stride;
    const { y = 0, z = 0 } = { ...seat, ...this.vehicle?.seat };
    this.wolf.position.set(0, y + Math.sin(this.cheer * Math.PI) * 0.7, z);

    const hop = running ? Math.abs(Math.cos(phase)) * 0.09 * (stride + 0.3) : Math.sin(t * 2) * 0.012;
    this.hips.position.y = HIP + hop;
    this.hips.rotation.set(running ? 0.06 + speed * 0.018 : 0, swing * 0.16, 0);
    const rest = (seat ? -0.9 : 0) + (cheering ? -2.6 : 0);
    const seen = !seat || mode === 'raft'; // of everything below the arms
    SIDES.forEach((side, i) => {
      this.legs[i].visible = seen;
      this.legs[i].rotation.x = seat ? -1.3 : -side * swing;
      this.arms[i].rotation.set(rest + side * swing * 0.9, 0, side * (0.12 + stride * 0.15));
    });
    this.lantern.visible = seen && uniforms.lamps.value > 0.2;
    this.lantern.rotation.x = -this.arms[1].rotation.x * 0.8; // it hangs down

    if (running) this.head.rotation.set(-0.05 - speed * 0.012, -swing * 0.12, Math.sin(phase) * 0.05);
    else this.head.rotation.set(Math.sin(t * 0.9) * 0.03, Math.sin(t * 0.5) * 0.18, 0);
    const flick = Math.max(0, Math.sin(t * 0.9 + 2) - 0.97) * 12, back = -hop * 2.2 - speed * 0.02;
    this.ears[0].rotation.x = back + flick;
    this.ears[1].rotation.x = back;
    this.lids.visible = (t * 0.37) % 1 > 0.965;
    this.tail.rotation.set(running ? 0.25 : 0, Math.sin(t * (running ? 9 : 2.4)) * 0.35, 0);
  }
}

/** Wolfer, built from primitives and animated in code. */
import * as THREE from 'three';
import { group, part, vehicle } from './vehicles.js';

const FUR = '#f0e4cd', FUR_SHADE = '#dfcfb2', PINK = '#efa398', JUMPER = '#5068b8', TROUSERS = '#cfbc9a', SHOES = '#9b6c4b';
const HIP = 0.72;

/** Knitted band of diamonds for the jumper. */
function argyle(base, dark, light) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = dark;
  g.fillRect(0, 112, 512, 16);
  for (let i = 0; i < 8; i++) {
    const x = 32 + i * 64;
    g.fillStyle = i % 2 ? light : '#ffffffbb';
    g.beginPath();
    g.moveTo(x, 26); g.lineTo(x + 28, 58); g.lineTo(x, 90); g.lineTo(x - 28, 58);
    g.fill();
  }
  g.strokeStyle = 'rgba(255,255,255,.55)';
  g.lineWidth = 2;
  g.setLineDash([7, 5]);
  for (let i = -1; i < 9; i++) {
    const x = i * 64;
    g.beginPath();
    g.moveTo(x, 58); g.lineTo(x + 32, 22); g.lineTo(x + 64, 58); g.lineTo(x + 32, 94); g.closePath();
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}

/** Where Wolfer sits: height, how far forward, and how high the vehicle floats. */
const SEATS = {
  raft: { y: -0.45, z: -0.3, lift: 0.05 },
  boat: { y: -0.1, z: -0.5, lift: 0.1 },
  bus: { y: 0.95, z: 0.1, lift: 0 },
  plane: { y: -0.25, z: 0.05, lift: 3.4 },
};

export class PlayerModel {
  /** @param {{jumper?:string, cuffs?:string, diamonds?:string}} [o] colours, so guardians can use the same model */
  constructor({ jumper = JUMPER, cuffs = '#3d529c', diamonds = '#8fa4e0' } = {}) {
    this.object = new THREE.Group();
    this.object.scale.setScalar(1.12);
    this.tilt = group(this.object); // leaning and banking
    this.wolf = group(this.tilt);
    const hips = (this.hips = group(this.wolf, [0, HIP, 0]));

    // Torso with the argyle jumper.
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.37, 0.62, 22, 1, true).translate(0, 0.31, 0), new THREE.MeshLambertMaterial({ map: argyle(jumper, cuffs, diamonds) }));
    torso.castShadow = true;
    torso.rotation.y = 0.2;
    hips.add(torso);
    part((s) => s
      .ball(0.37, jumper, { at: [0, 0.03, 0], size: [1, 0.35, 1], detail: 2, smooth: true })
      .ball(0.26, jumper, { at: [0, 0.6, 0], size: [1, 0.5, 1], detail: 2, smooth: true })
      .tube(0.17, 0.21, 0.1, '#f7f4ee', { at: [0, 0.62, 0], sides: 14, smooth: true })
      .cone(0.09, 0.2, '#f7f4ee', { at: [-0.07, 0.68, 0.19], turn: [2.7, 0, 0.5], sides: 4 })
      .cone(0.09, 0.2, '#f7f4ee', { at: [0.07, 0.68, 0.19], turn: [2.7, 0, -0.5], sides: 4 }), hips);

    // Head: large, with tall ears.
    this.head = group(hips, [0, 0.72, 0]);
    part((s) => {
      const o = { smooth: true, detail: 3 };
      s.ball(0.5, FUR, { ...o, at: [0, 0.4, 0], size: [1.08, 0.98, 0.96] })
        .ball(0.25, FUR, { ...o, at: [0, 0.27, 0.42], size: [1, 0.72, 1] })
        .ball(0.24, '#fbf5e8', { ...o, at: [0, 0.2, 0.38], size: [1.05, 0.6, 1] })
        .ball(0.075, '#3d3231', { ...o, at: [0, 0.36, 0.67], size: [1.2, 0.85, 0.8] })
        .ball(0.12, '#c9675f', { ...o, at: [0, 0.14, 0.5], size: [0.9, 0.28, 0.6] });
      for (const x of [-1, 1]) {
        s.ball(0.115, '#ffffff', { ...o, at: [x * 0.2, 0.47, 0.41], size: [0.85, 1.1, 0.5] })
          .ball(0.082, '#4f86c6', { ...o, at: [x * 0.2, 0.465, 0.455], size: [0.85, 1.1, 0.4] })
          .ball(0.05, '#1d2430', { ...o, at: [x * 0.2, 0.465, 0.48], size: [0.85, 1.1, 0.4] })
          .ball(0.02, '#ffffff', { ...o, at: [x * 0.2 + 0.03, 0.51, 0.505] })
          .limb([x * 0.13, 0.665, 0.42], [x * 0.29, 0.625, 0.37], 0.018, 0.014, '#b9a27c', { smooth: true })
          .cone(0.2, 0.32, FUR, { at: [x * 0.4, 0.25, 0.08], turn: [0, 0, x * -2.25], size: [1, 1, 0.8], sides: 10, smooth: true })
          .cone(0.15, 0.24, FUR, { at: [x * 0.42, 0.36, 0.06], turn: [0, 0, x * -1.75], size: [1, 1, 0.8], sides: 10, smooth: true });
      }
      s.cone(0.1, 0.26, FUR, { at: [0, 0.81, 0.16], turn: [0.7, 0, 0.15], sides: 9, smooth: true })
        .cone(0.09, 0.22, FUR, { at: [0.08, 0.81, 0.1], turn: [0.6, 0, -0.5], sides: 9, smooth: true })
        .cone(0.09, 0.2, FUR, { at: [-0.08, 0.81, 0.1], turn: [0.6, 0, 0.6], sides: 9, smooth: true });
    }, this.head);
    this.ears = [-1, 1].map((x) => {
      const ear = group(this.head, [x * 0.29, 0.72, -0.03]);
      ear.rotation.z = x * -0.17;
      part((s) => s
        .cone(0.2, 0.74, FUR, { at: [0, -0.06, 0], size: [1, 1, 0.52], sides: 12, smooth: true })
        .cone(0.135, 0.56, PINK, { at: [0, -0.02, 0.055], size: [1, 1, 0.5], sides: 12, smooth: true }), ear);
      return ear;
    });
    this.lids = part((s) => [-1, 1].forEach((x) => s.ball(0.125, FUR, { smooth: true, detail: 2, at: [x * 0.2, 0.47, 0.42], size: [0.9, 1.1, 0.58] })), this.head);

    this.arms = [-1, 1].map((x) => {
      const arm = group(hips, [x * 0.27, 0.54, 0]);
      part((s) => s
        .ball(0.12, jumper, { smooth: true, detail: 2 })
        .limb([0, 0, 0], [x * 0.09, -0.42, 0.02], 0.115, 0.1, jumper, { smooth: true, sides: 12 })
        .tube(0.108, 0.108, 0.07, cuffs, { at: [x * 0.09, -0.45, 0.02], sides: 12, smooth: true })
        .ball(0.115, FUR, { at: [x * 0.095, -0.52, 0.03], smooth: true, detail: 2 }), arm);
      return arm;
    });
    this.legs = [-1, 1].map((x) => {
      const leg = group(this.wolf, [x * 0.17, HIP, 0]);
      part((s) => s
        .limb([0, 0.04, 0], [0, -0.55, 0], 0.17, 0.125, TROUSERS, { smooth: true, sides: 12 })
        .tube(0.135, 0.135, 0.06, '#b8a481', { at: [0, -0.58, 0], sides: 12, smooth: true })
        .ball(0.16, SHOES, { at: [0, -0.62, 0.06], size: [0.85, 0.62, 1.3], smooth: true, detail: 2 }), leg);
      return leg;
    });
    this.tail = group(hips, [0, 0.08, -0.3]);
    part((s) => s
      .limb([0, 0, 0.02], [0, 0.1, -0.3], 0.08, 0.17, FUR_SHADE, { smooth: true, sides: 12 })
      .ball(0.2, FUR_SHADE, { at: [0, 0.16, -0.42], size: [0.95, 0.95, 1.5], smooth: true, detail: 2, turn: [0.5, 0, 0] })
      .ball(0.13, '#fbf5e8', { at: [0, 0.27, -0.64], size: [0.9, 0.9, 1.4], smooth: true, detail: 2, turn: [0.6, 0, 0] }), this.tail);

    /** Which boat, bus or plane you use, as a name from vehicles.js. The scene asks the game. */
    this.look = (kind) => kind;
    this.vehicles = new Map(); // made when you first use them
    this.vehicle = null; // the one you are in
    this.lift = 0;
    this.bank = 0;
    this.lastFacing = 0;
    this.cheer = 0;
    this.time = 0;
  }

  /** A little jump of joy. */
  celebrate() {
    this.cheer = 1;
  }

  /** Get into the vehicle for this way of moving, or out. */
  #board(id) {
    if (id && !this.vehicles.has(id)) this.vehicles.set(id, vehicle(id, this.tilt));
    const next = this.vehicles.get(id) ?? null;
    if (next === this.vehicle) return;
    if (this.vehicle) this.vehicle.visible = false;
    if (next) next.visible = true;
    this.vehicle = next;
  }

  /** @param {import('../sim/walker.js').Walker} walker */
  update(dt, walker) {
    this.time += dt;
    const t = this.time;
    const { mode, speed } = walker;
    const seat = SEATS[mode];
    this.#board(seat && (mode === 'raft' ? mode : this.look(mode)));
    for (const leg of this.legs) leg.visible = !seat || mode === 'raft';

    // Turning tilts the vehicle.
    let turn = walker.facing - this.lastFacing;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.lastFacing = walker.facing;
    this.bank += (THREE.MathUtils.clamp(-turn / Math.max(dt, 0.001) * 0.12, -0.5, 0.5) - this.bank) * (1 - Math.exp(-dt * 6));
    this.lift += ((seat?.lift ?? 0) - this.lift) * (1 - Math.exp(-dt * 4));
    const onWater = mode === 'raft' || mode === 'boat';
    this.tilt.position.y = this.lift + (onWater ? Math.sin(t * 2.2) * 0.05 : mode === 'plane' ? Math.sin(t * 1.7) * 0.12 : 0);
    this.tilt.rotation.z = mode === 'plane' ? this.bank : onWater ? Math.sin(t * 1.6) * 0.04 + this.bank * 0.3 : this.bank * 0.25;
    this.tilt.rotation.x = onWater ? Math.sin(t * 1.9) * 0.03 : mode === 'plane' ? 0.05 : 0;
    if (this.vehicle?.propeller) this.vehicle.propeller.rotation.z = t * 28;
    if (mode === 'bus') this.vehicle.body.position.y = Math.abs(Math.sin(t * 17)) * 0.035;

    const { y = 0, z = 0 } = { ...seat, ...this.vehicle?.seat };
    this.wolf.position.set(0, y, z);
    const running = !seat && speed > 0.2;
    const stride = running ? THREE.MathUtils.clamp(0.35 + speed * 0.07, 0.4, 1.05) : 0;
    const phase = walker.walked * (speed > 8 ? 1.75 : 2.3);
    const swing = Math.sin(phase) * stride;
    this.legs[0].rotation.x = seat ? -1.3 : swing;
    this.legs[1].rotation.x = seat ? -1.3 : -swing;
    const wave = this.cheer > 0 ? -2.6 : 0;
    const rest = seat ? -0.9 : 0;
    this.arms[0].rotation.x = -swing * 0.9 + rest + wave;
    this.arms[1].rotation.x = swing * 0.9 + rest + wave;
    this.arms[0].rotation.z = -0.12 - stride * 0.15;
    this.arms[1].rotation.z = 0.12 + stride * 0.15;

    const hop = running ? Math.abs(Math.cos(phase)) * 0.09 * (stride + 0.3) : Math.sin(t * 2) * 0.012;
    this.cheer = Math.max(0, this.cheer - dt * 1.6);
    this.wolf.position.y += Math.sin(Math.min(1, this.cheer) * Math.PI) * 0.7;
    this.hips.position.y = HIP + hop;
    this.hips.rotation.x = running ? 0.06 + speed * 0.018 : 0;
    this.hips.rotation.y = swing * 0.16;
    this.head.rotation.set(running ? -0.05 - speed * 0.012 : Math.sin(t * 0.9) * 0.03, -swing * 0.12 + (running ? 0 : Math.sin(t * 0.5) * 0.18), running ? Math.sin(phase) * 0.05 : 0);
    const flick = Math.max(0, Math.sin(t * 0.9 + 2) - 0.97) * 12;
    this.ears[0].rotation.x = -hop * 2.2 - speed * 0.02 + flick;
    this.ears[1].rotation.x = -hop * 2.2 - speed * 0.02;
    this.lids.visible = (t * 0.37) % 1 > 0.965;
    this.tail.rotation.set(running ? 0.25 : 0, Math.sin(t * (running ? 9 : 2.4)) * 0.35, 0);
  }
}

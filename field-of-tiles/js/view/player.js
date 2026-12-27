/** Wolfer and the vehicles, built from primitives and animated in code. */
import * as THREE from 'three';
import { Shape } from './shapes.js';
import { solid } from './materials.js';

const FUR = '#f0e4cd', FUR_SHADE = '#dfcfb2', PINK = '#efa398', JUMPER = '#5068b8', TROUSERS = '#cfbc9a', SHOES = '#9b6c4b';
const HIP = 0.72;

function part(build, parent, at = [0, 0, 0]) {
  const shape = new Shape();
  build(shape);
  const mesh = new THREE.Mesh(shape.build(), solid);
  mesh.castShadow = true;
  mesh.position.set(...at);
  parent.add(mesh);
  return mesh;
}
const group = (parent, at = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...at);
  parent.add(g);
  return g;
};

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

function vehicles(parent) {
  const make = (build) => {
    const v = group(parent);
    v.visible = false;
    v.body = part(build, v);
    return v;
  };
  const raft = make((s) => s
    .box(1.5, 0.12, 2.3, '#a8703f', { at: [0, -0.08, 0] })
    .box(0.14, 0.42, 2.3, '#8f5a30', { at: [-0.78, -0.06, 0], turn: [0, 0, 0.18] })
    .box(0.14, 0.42, 2.3, '#8f5a30', { at: [0.78, -0.06, 0], turn: [0, 0, -0.18] })
    .box(1.5, 0.42, 0.14, '#8f5a30', { at: [0, -0.06, -1.15], turn: [-0.12, 0, 0] })
    .box(1.1, 0.46, 0.14, '#8f5a30', { at: [0, -0.06, 1.22], turn: [0.3, 0, 0] })
    .box(1.4, 0.08, 0.34, '#c08a55', { at: [0, 0.2, -0.35] }));
  const boat = make((s) => s
    .box(1.7, 0.6, 3.2, '#f4f1ea', { at: [0, -0.18, -0.2] })
    .cone(0.86, 1.5, '#f4f1ea', { at: [0, 0.12, 1.4], turn: [Math.PI / 2, 0, 0], size: [1, 1, 0.36], sides: 4 })
    .box(1.76, 0.16, 3.24, '#0aa587', { at: [0, 0.26, -0.2] })
    .box(1.3, 0.1, 2.4, '#c08a55', { at: [0, 0.36, -0.3] })
    .tube(0.05, 0.07, 3.3, '#8f5a30', { at: [0, 0.3, 0.75] })
    .add(sail(1.7, 2.6), '#ffffff', { at: [0, 0.75, 0.68] })
    .add(sail(-1.0, 2.1), '#0aa587', { at: [0, 0.75, 0.84] }));
  const bus = make((s) => {
    s.box(1.75, 0.75, 3.3, '#f08a24', { at: [0, 0.32, 0] })
      .box(1.68, 0.62, 3.1, '#fdf6e4', { at: [0, 1.07, -0.05] })
      .box(1.5, 0.12, 2.9, '#f08a24', { at: [0, 1.69, -0.05] })
      .box(1.45, 0.42, 0.06, '#36506b', { at: [0, 1.15, 1.5] })
      .box(1.3, 0.38, 0.06, '#36506b', { at: [0, 1.15, -1.6] })
      .ball(0.14, '#fff6c8', { at: [-0.55, 0.72, 1.66], size: [1, 1, 0.4] })
      .ball(0.14, '#fff6c8', { at: [0.55, 0.72, 1.66], size: [1, 1, 0.4] })
      .box(1.8, 0.14, 0.12, '#d9d4c8', { at: [0, 0.32, 1.66] });
    for (const x of [-0.86, 0.86]) for (const z of [-1.05, -0.2, 0.65]) s.box(0.04, 0.4, 0.68, '#36506b', { at: [x, 1.15, z] });
    for (const x of [-0.8, 0.8]) for (const z of [-1.05, 1.05]) {
      s.tube(0.36, 0.36, 0.26, '#2c2c2e', { at: [x + (x > 0 ? -0.1 : 0.36), 0.36, z], turn: [0, 0, Math.PI / 2], sides: 12 });
      s.tube(0.17, 0.17, 0.28, '#d9d4c8', { at: [x + (x > 0 ? -0.1 : 0.38), 0.36, z], turn: [0, 0, Math.PI / 2], sides: 8 });
    }
  });
  const plane = make((s) => s
    .limb([0, 0.1, -2.1], [0, 0.35, 0.2], 0.16, 0.56, '#f4f1ea', { sides: 9 })
    .limb([0, 0.35, 0.2], [0, 0.3, 1.5], 0.56, 0.42, '#f4f1ea', { sides: 9 })
    .limb([0, 0.3, 1.5], [0, 0.28, 1.8], 0.43, 0.3, '#e0433c', { sides: 9 })
    .box(5.4, 0.1, 1.05, '#e0433c', { at: [0, 0.2, 0.55] })
    .box(5.42, 0.11, 0.24, '#f4f1ea', { at: [0, 0.2, 0.12] })
    .box(2.0, 0.08, 0.6, '#e0433c', { at: [0, 0.22, -1.95] })
    .box(0.09, 0.85, 0.62, '#e0433c', { at: [0, 0.25, -2.0] })
    .box(0.7, 0.3, 0.06, '#9fd0ee', { at: [0, 0.78, 0.62], turn: [-0.4, 0, 0] })
    .tube(0.2, 0.2, 0.12, '#2c2c2e', { at: [-0.7, -0.66, 0.75], turn: [0, 0, Math.PI / 2], sides: 10 })
    .tube(0.2, 0.2, 0.12, '#2c2c2e', { at: [0.82, -0.66, 0.75], turn: [0, 0, Math.PI / 2], sides: 10 })
    .limb([-0.76, -0.62, 0.75], [-0.3, 0.1, 0.6], 0.05, 0.05, '#8a8a8a')
    .limb([0.76, -0.62, 0.75], [0.3, 0.1, 0.6], 0.05, 0.05, '#8a8a8a'));
  plane.propeller = part((s) => s.box(2.0, 0.16, 0.05, '#5a4636', { at: [0, -0.08, 0] }).ball(0.13, '#f0b429'), plane, [0, 0.28, 1.88]);
  return { raft, boat, bus, plane };
}
/** A triangular sail in the y-z plane. */
function sail(depth, height) {
  const g = new THREE.BufferGeometry();
  const d = -depth;
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.12, 0, d, 0, height, 0, 0, 0, 0, 0, height, 0, 0.12, 0, d], 3));
  g.computeVertexNormals();
  return g;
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

    this.vehicles = vehicles(this.tilt);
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

  /** @param {import('../sim/walker.js').Walker} walker */
  update(dt, walker) {
    this.time += dt;
    const t = this.time;
    const { mode, speed } = walker;
    const seat = SEATS[mode];
    for (const [name, v] of Object.entries(this.vehicles)) v.visible = name === mode;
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
    this.vehicles.plane.propeller.rotation.z = t * 28;
    this.vehicles.bus.body.position.y = mode === 'bus' ? Math.abs(Math.sin(t * 17)) * 0.035 : 0;

    this.wolf.position.set(0, seat?.y ?? 0, seat?.z ?? 0);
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

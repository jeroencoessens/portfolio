/**
 * The farmers, in the same proportions as Wolfer. How somebody looks is a small
 * object in config/farmers.js:
 *
 *   skin, hair    colours
 *   style         short, long, bun, tail, braid, curls, bald, or covered (with `cover`, the colour of the headscarf)
 *   top, legs     colours. `long: true` makes the top reach the knees
 *   over, vest, apron, scarf, band, boots    more clothes, each a colour
 *   hat           [cap, sun, flat or beanie, colour]
 *   beard, moustache, glasses    true
 */
import * as THREE from 'three';
import { Shape } from './shapes.js';
import { solid } from './materials.js';

const HIP = 0.72; // the same as Wolfer
const NECK = HIP + 0.66;
const HEAD = 0.46; // size of the head, above the neck
const round = { smooth: true, detail: 2 };

const mix = (a, b, part) => `#${new THREE.Color(a).lerp(new THREE.Color(b), part).getHexString()}`;

/** Part of a tube, for clothes that are open at the front. `open` in radians. */
const wrap = (top, bottom, height, open) => new THREE.CylinderGeometry(top, bottom, height, 18, 1, true, open / 2, Math.PI * 2 - open).translate(0, height / 2, 0);
/** The upper half of a ball. */
const dome = (r) => new THREE.SphereGeometry(r, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2);

function body(s, look) {
  const { skin, top, long, over, vest, apron, scarf, band } = look;
  const legs = over ?? look.legs, boots = look.boots ?? '#5b4030';
  for (const x of [-0.16, 0.16]) {
    s.limb([x, HIP + 0.04, 0], [x, 0.24, 0], 0.17, 0.125, legs, { smooth: true, sides: 12 })
      .tube(0.145, 0.15, 0.24, boots, { at: [x, 0.08, 0], sides: 12, smooth: true })
      .ball(0.16, boots, { ...round, at: [x, 0.09, 0.07], size: [0.88, 0.6, 1.35] });
  }
  s.tube(0.24, 0.35, 0.62, top, { at: [0, HIP, 0], sides: 18, smooth: true })
    .ball(0.325, over ?? (long ? top : legs), { ...round, at: [0, HIP + 0.01, 0], size: [1, 0.4, 1] })
    .ball(0.25, top, { ...round, at: [0, HIP + 0.6, 0], size: [1, 0.5, 1] })
    .tube(0.12, 0.14, 0.16, skin, { at: [0, HIP + 0.62, 0], sides: 12, smooth: true });
  if (long) s.tube(0.35, 0.42, 0.42, top, { at: [0, HIP - 0.38, 0], sides: 18, smooth: true });
  if (over) {
    s.tube(0.325, 0.37, 0.24, over, { at: [0, HIP, 0], sides: 18, smooth: true })
      .add(new THREE.CylinderGeometry(0.275, 0.33, 0.28, 12, 1, true, -0.75, 1.5).translate(0, 0.14, 0), over, { at: [0, HIP + 0.22, 0.008], smooth: true });
    for (const x of [-1, 1]) {
      s.limb([x * 0.15, HIP + 0.48, 0.245], [x * 0.15, HIP + 0.7, 0.07], 0.034, 0.034, over, { sides: 6 })
        .ball(0.03, '#f1d36b', { ...round, at: [x * 0.15, HIP + 0.47, 0.26] });
    }
  }
  if (vest) s.add(wrap(0.262, 0.375, 0.6, 1.1), vest, { at: [0, HIP + 0.02, 0], smooth: true });
  if (apron) {
    s.add(new THREE.CylinderGeometry(0.29, 0.42, 0.74, 14, 1, true, -1.05, 2.1).translate(0, 0.37, 0), apron, { at: [0, HIP - 0.24, 0.012], smooth: true })
      .add(wrap(0.342, 0.352, 0.06, 1.9), mix(apron, '#8a7a5a', 0.35), { at: [0, HIP + 0.12, 0], smooth: true });
  }
  if (scarf) s.tube(0.21, 0.24, 0.13, scarf, { at: [0, NECK - 0.1, 0.01], sides: 14, smooth: true }).box(0.13, 0.26, 0.05, scarf, { at: [0.1, NECK - 0.3, 0.285], turn: [-0.18, 0.3, 0.12] }).box(0.12, 0.2, 0.05, scarf, { at: [0.01, NECK - 0.27, 0.29], turn: [-0.18, 0, -0.08] });
  if (band) {
    s.tube(0.262, 0.285, 0.09, band, { at: [0, HIP + 0.42, 0], sides: 18, smooth: true });
    for (let i = 0; i < 10; i++) s.ball(0.03, band, { ...round, at: [Math.sin(i * 0.628) * 0.3, HIP + 0.34, Math.cos(i * 0.628) * 0.3] });
  }
}

/** An arm that hangs down from the shoulder. The sleeves are rolled up. */
function arm(s, { skin, top, long }, side) {
  const elbow = [side * 0.07, -0.26, 0.01], hand = [side * 0.1, -0.5, 0.04];
  s.ball(0.12, top, round)
    .limb([0, 0, 0], elbow, 0.115, 0.1, top, { smooth: true, sides: 12 })
    .ball(0.1, top, { ...round, at: elbow })
    .limb(elbow, hand, long ? 0.1 : 0.075, long ? 0.095 : 0.065, long ? top : skin, { smooth: true, sides: 10 })
    .ball(0.095, skin, { ...round, at: [side * 0.105, -0.56, 0.05] });
}

function face(s, { skin, hair, style, beard, moustache, glasses }) {
  const fine = { smooth: true, detail: 3 };
  s.ball(HEAD, skin, { ...fine, size: [1, 0.98, 0.95] })
    .ball(0.07, mix(skin, '#c4573f', 0.16), { ...round, at: [0, -0.05, 0.445], size: [0.95, 0.9, 0.9] })
    .add(new THREE.TorusGeometry(0.1, 0.017, 6, 12, Math.PI * 0.8), mix(skin, '#7a1f1c', 0.62), { at: [0, -0.115, beard ? 0.452 : 0.425], turn: [0.28, 0, Math.PI * 1.1], smooth: true });
  for (const x of [-1, 1]) {
    if (style !== 'covered') s.ball(0.09, skin, { ...round, at: [x * 0.45, -0.02, 0], size: [0.6, 1, 0.9] });
    s.ball(0.085, mix(skin, '#e2574a', 0.2), { ...round, at: [x * 0.265, -0.11, 0.325], size: [1, 0.75, 0.5] })
      .ball(0.095, '#ffffff', { ...fine, at: [x * 0.165, 0.055, 0.385], size: [0.85, 1.1, 0.5] })
      .ball(0.062, '#5a3d28', { ...fine, at: [x * 0.16, 0.05, 0.425], size: [0.85, 1.1, 0.35] })
      .ball(0.038, '#1d1a1c', { ...round, at: [x * 0.16, 0.05, 0.442], size: [0.85, 1.1, 0.3] })
      .ball(0.016, '#ffffff', { ...round, at: [x * 0.16 + 0.025, 0.085, 0.452] })
      .limb([x * 0.09, 0.205, 0.405], [x * 0.25, 0.185, 0.365], 0.02, 0.014, mix(hair, '#3a2a22', 0.35), { smooth: true });
    if (moustache || beard) {
      const middle = [x * 0.115, -0.108, 0.437], end = [x * 0.235, -0.175, 0.37], thin = beard ? 0.05 : 0.016;
      s.limb([x * 0.02, -0.092, 0.452], middle, 0.034, 0.04, hair, { smooth: true, sides: 10 }).ball(0.04, hair, { ...round, at: middle })
        .limb(middle, end, 0.04, thin, hair, { smooth: true, sides: 10 }).ball(thin, hair, { ...round, at: end });
    }
    if (glasses) {
      s.add(new THREE.TorusGeometry(0.115, 0.014, 6, 20), '#2d3036', { at: [x * 0.165, 0.05, 0.462], turn: [0, x * 0.22, 0], smooth: true })
        .limb([x * 0.275, 0.06, 0.43], [x * 0.425, 0.05, 0.24], 0.013, 0.013, '#2d3036')
        .limb([x * 0.425, 0.05, 0.24], [x * 0.47, 0.03, 0.02], 0.013, 0.013, '#2d3036');
    }
  }
  if (glasses) s.limb([-0.055, 0.06, 0.475], [0.055, 0.06, 0.475], 0.013, 0.013, '#2d3036');
  if (beard) {
    s.ball(0.33, hair, { ...fine, at: [0, -0.215, 0.115], size: [1.12, 0.8, 0.88] });
    for (const x of [-1, 1]) s.limb([x * 0.4, 0.05, 0.1], [x * 0.33, -0.2, 0.15], 0.06, 0.09, hair, { smooth: true });
  }
}

function hairdo(s, { hair, style, cover, hat }) {
  if (style === 'covered') {
    const shade = mix(cover, '#1d2a2a', 0.12);
    s.ball(0.5, cover, { smooth: true, detail: 3, at: [0, 0.005, -0.1], size: [1, 1.01, 0.97] })
      .add(new THREE.TorusGeometry(0.415, 0.056, 8, 28), cover, { at: [0, 0, 0.165], turn: [-0.06, 0, 0], smooth: true })
      .tube(0.3, 0.38, 0.3, cover, { at: [0, -0.56, -0.02], sides: 16, smooth: true })
      .ball(0.35, shade, { ...round, at: [0, -0.33, 0.02], size: [1.05, 0.55, 1] });
    return;
  }
  if (style === 'bald') {
    for (const x of [-1, 1]) s.ball(0.17, hair, { ...round, at: [x * 0.34, 0, -0.16], size: [0.75, 1.1, 1.3] });
    s.ball(0.3, hair, { ...round, at: [0, -0.02, -0.24], size: [1.1, 0.8, 0.8] });
    return;
  }
  s.ball(0.475, hair, { smooth: true, detail: 3, at: [0, hat ? -0.02 : 0.075, -0.075], size: [1, hat ? 0.86 : 0.96, 0.95] });
  if (!hat) for (const [x, y, r] of [[-0.16, 0.3, 0.15], [0.05, 0.33, 0.17], [0.22, 0.27, 0.13]]) s.ball(r, hair, { ...round, at: [x, y, 0.24], size: [1.15, 0.7, 0.8] });
  if (style === 'long') s.ball(0.42, hair, { ...round, at: [0, -0.24, -0.15], size: [1.08, 1.05, 0.72] });
  if (style === 'bun') s.ball(0.19, hair, { ...round, at: [0, hat ? -0.12 : 0.53, hat ? -0.5 : -0.16] });
  if (style === 'tail') s.ball(0.12, hair, { ...round, at: [0, 0.1, -0.52] }).limb([0, 0.1, -0.54], [0, -0.42, -0.62], 0.13, 0.05, hair, { smooth: true, sides: 10 });
  if (style === 'braid') for (let i = 0; i < 6; i++) s.ball(0.115 - i * 0.008, hair, { ...round, at: [0.32 + Math.sin(i * 0.5) * 0.04, -0.16 - i * 0.12, -0.14 + i * 0.075], size: [1, 0.85, 1] });
  if (style === 'curls') {
    for (let i = 0; i < 44; i++) {
      const y = 0.5 - i * 0.019, a = i * 2.4, r = Math.sqrt(0.25 - y * y); // evenly over a ball, but not over the face
      const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
      if (z < (y > 0.2 ? 0.34 : 0.05) && !(hat && y > 0.05)) s.ball(0.13, hair, { smooth: true, detail: 1, at: [x, y + 0.05, z - 0.06] });
    }
  }
}

function headgear(s, [kind, color]) {
  const dark = mix(color, '#1c1a18', 0.3);
  if (kind === 'sun') {
    s.tube(0.3, 0.44, 0.3, color, { at: [0, 0.2, -0.04], turn: [-0.08, 0, 0], sides: 18, smooth: true })
      .ball(0.3, color, { ...round, at: [0, 0.5, -0.065], size: [1, 0.3, 1] })
      .tube(0.435, 0.455, 0.08, dark, { at: [0, 0.2, -0.04], turn: [-0.08, 0, 0], sides: 18, smooth: true })
      .tube(0.68, 0.74, 0.035, color, { at: [0, 0.175, -0.02], turn: [-0.1, 0, 0], sides: 22, vary: 0.02 });
    return;
  }
  const y = kind === 'beanie' ? 0.09 : 0.14;
  s.add(dome(0.5), color, { at: [0, y, -0.04], turn: [-0.12, 0, 0], size: [1, { beanie: 0.94, cap: 0.76, flat: 0.64 }[kind], kind === 'flat' ? 1.06 : 1], smooth: true });
  if (kind === 'beanie') s.tube(0.505, 0.515, 0.13, dark, { at: [0, 0.055, -0.035], turn: [-0.12, 0, 0], sides: 20, smooth: true }).ball(0.1, '#f1ece0', { ...round, at: [0, 0.58, -0.1] });
  else if (kind === 'flat') s.ball(0.3, dark, { ...round, at: [0, 0.165, 0.4], turn: [0.16, 0, 0], size: [1.05, 0.13, 0.8] });
  else s.tube(0.36, 0.37, 0.035, dark, { at: [0, 0.175, 0.36], turn: [0.13, 0, 0], sides: 24, smooth: true }).ball(0.045, dark, { ...round, at: [0, 0.515, -0.085], size: [1, 0.6, 1] });
}

export class Person {
  constructor(look) {
    this.object = new THREE.Group();
    const part = (build, at, parent = this.object) => {
      const shape = new Shape();
      build(shape);
      const mesh = new THREE.Mesh(shape.build(), solid);
      mesh.castShadow = true;
      mesh.position.set(...at);
      parent.add(mesh);
      return mesh;
    };
    this.body = part((s) => body(s, look), [0, 0, 0]);
    part((s) => arm(s, look, -1), [-0.27, NECK - 0.12, 0], this.body).rotation.z = -0.1;
    this.arm = part((s) => arm(s, look, 1), [0.27, NECK - 0.12, 0], this.body);
    this.head = part((s) => {
      face(s, look);
      hairdo(s, look);
      if (look.hat) headgear(s, look.hat);
    }, [0, NECK + HEAD, 0], this.body);
    this.lids = part((s) => [-1, 1].forEach((x) => s.ball(0.1, look.skin, { ...round, at: [x * 0.165, 0.055, 0.395], size: [0.95, 1.12, 0.56] })), [0, 0, 0], this.head);
    this.lids.visible = false;
    this.time = Math.random() * 20;
    this.cheer = 0;
  }

  /** A little jump of joy. */
  celebrate() {
    this.cheer = 1;
  }

  /** @param {number} dt @param {boolean} [waving] somebody who wants to talk waves now and then */
  update(dt, waving = false) {
    const t = (this.time += dt);
    const turn = waving ? t % 3.6 : 9;
    const up = this.cheer > 0 ? 1 : Math.min(1, turn * 4, Math.max(0, (1.9 - turn) * 4)); // how far the arm is raised
    this.arm.rotation.z = 0.1 + up * (2.5 + Math.sin(t * 11) * 0.28);
    this.cheer = Math.max(0, this.cheer - dt * 1.2);
    this.body.position.y = Math.sin(this.cheer * Math.PI) * 0.5;
    this.body.scale.set(1, 1 + Math.sin(t * 2.1) * 0.008, 1);
    this.head.rotation.set(Math.sin(t * 0.9) * 0.04, Math.sin(t * 0.53) * 0.16, up * -0.08);
    this.lids.visible = (t * 0.31) % 1 > 0.965;
  }

  dispose() {
    this.object.traverse((o) => o.geometry?.dispose());
  }
}

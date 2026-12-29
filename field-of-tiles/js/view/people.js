/**
 * The farmers. How somebody looks is an object from config/farmers.js:
 *
 *   skin, hair    colours
 *   style         short, long, bun, tail, braid, curls, bald, or covered (with `cover`, a colour)
 *   top, legs     colours, `long: true` for a top down to the knees
 *   over, vest, apron, scarf, band, boots    colours
 *   hat           [cap, sun, flat or beanie, colour]
 *   beard, moustache, glasses    true
 */
import * as THREE from 'three';
import { solid } from './materials.js';
import { Shape } from './shapes.js';

const HIP = 0.72; // units
const NECK = HIP + 0.66;
const HEAD = 0.46; // above the neck
const SIDES = [-1, 1];
const smooth = { smooth: true };

const mix = (a, b, part) => `#${new THREE.Color(a).lerp(new THREE.Color(b), part).getHexString()}`;

/** Part of a tube, standing on y = 0. The part starts at `from` and is `arc` wide, in radians. */
const curved = (top, bottom, height, from, arc, sides = 18) =>
  new THREE.CylinderGeometry(top, bottom, height, sides, 1, true, from, arc).translate(0, height / 2, 0);
/** Around the body, open at the front. */
const wrap = (top, bottom, height, open) => curved(top, bottom, height, open / 2, Math.PI * 2 - open);
/** The upper half of a ball. */
const dome = (r) => new THREE.SphereGeometry(r, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2);
const ring = (r, thick, sides, arc) => new THREE.TorusGeometry(r, thick, 6, sides, arc);

// ── Clothes ─────────────────────────────────────────────────────────────

/** What somebody can wear over the rest, each in its own colour. */
const CLOTHES = {
  over(s, color) {
    s.tube(0.325, 0.37, 0.24, color, { at: [0, HIP, 0], sides: 18, ...smooth })
      .add(curved(0.275, 0.33, 0.28, -0.75, 1.5, 12), color, { at: [0, HIP + 0.22, 0.008], ...smooth });
    for (const x of SIDES) {
      s.limb([x * 0.15, HIP + 0.48, 0.245], [x * 0.15, HIP + 0.7, 0.07], 0.034, 0.034, color, { sides: 6 })
        .ball(0.03, '#f1d36b', { at: [x * 0.15, HIP + 0.47, 0.26], ...smooth });
    }
  },
  vest(s, color) {
    s.add(wrap(0.262, 0.375, 0.6, 1.1), color, { at: [0, HIP + 0.02, 0], ...smooth });
  },
  apron(s, color) {
    s.add(curved(0.29, 0.42, 0.74, -1.05, 2.1, 14), color, { at: [0, HIP - 0.24, 0.012], ...smooth })
      .add(wrap(0.342, 0.352, 0.06, 1.9), mix(color, '#8a7a5a', 0.35), { at: [0, HIP + 0.12, 0], ...smooth });
  },
  scarf(s, color) {
    s.tube(0.21, 0.24, 0.13, color, { at: [0, NECK - 0.1, 0.01], sides: 14, ...smooth })
      .box(0.13, 0.26, 0.05, color, { at: [0.1, NECK - 0.3, 0.285], turn: [-0.18, 0.3, 0.12] })
      .box(0.12, 0.2, 0.05, color, { at: [0.01, NECK - 0.27, 0.29], turn: [-0.18, 0, -0.08] });
  },
  band(s, color) {
    s.tube(0.262, 0.285, 0.09, color, { at: [0, HIP + 0.42, 0], sides: 18, ...smooth });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      s.ball(0.03, color, { at: [Math.sin(a) * 0.3, HIP + 0.34, Math.cos(a) * 0.3], ...smooth });
    }
  },
};

function body(s, look) {
  const { skin, top, long, over, boots = '#5b4030' } = look;
  const legs = over ?? look.legs;
  for (const x of [-0.16, 0.16]) {
    s.limb([x, HIP + 0.04, 0], [x, 0.24, 0], 0.17, 0.125, legs, { sides: 12, ...smooth })
      .tube(0.145, 0.15, 0.24, boots, { at: [x, 0.08, 0], sides: 12, ...smooth })
      .ball(0.16, boots, { at: [x, 0.09, 0.07], size: [0.88, 0.6, 1.35], ...smooth });
  }
  s.tube(0.24, 0.35, 0.62, top, { at: [0, HIP, 0], sides: 18, ...smooth })
    .ball(0.325, over ?? (long ? top : legs), { at: [0, HIP + 0.01, 0], size: [1, 0.4, 1], ...smooth })
    .ball(0.25, top, { at: [0, HIP + 0.6, 0], size: [1, 0.5, 1], ...smooth })
    .tube(0.12, 0.14, 0.16, skin, { at: [0, HIP + 0.62, 0], sides: 12, ...smooth });
  if (long) s.tube(0.35, 0.42, 0.42, top, { at: [0, HIP - 0.38, 0], sides: 18, ...smooth });
  for (const [piece, wear] of Object.entries(CLOTHES)) if (look[piece]) wear(s, look[piece]);
}

/** An arm hanging down from the shoulder, with rolled up sleeves. */
function arm(s, { skin, top, long }, side) {
  const elbow = [side * 0.07, -0.26, 0.01], hand = [side * 0.1, -0.5, 0.04];
  s.ball(0.12, top, smooth)
    .limb([0, 0, 0], elbow, 0.115, 0.1, top, { sides: 12, ...smooth })
    .ball(0.1, top, { at: elbow, ...smooth })
    .limb(elbow, hand, long ? 0.1 : 0.075, long ? 0.095 : 0.065, long ? top : skin, { sides: 10, ...smooth })
    .ball(0.095, skin, { at: [side * 0.105, -0.56, 0.05], ...smooth });
}

// ── The head ────────────────────────────────────────────────────────────

function eye(s, x, hair) {
  s.ball(0.095, '#ffffff', { at: [x * 0.165, 0.055, 0.385], size: [0.85, 1.1, 0.5], ...smooth })
    .ball(0.062, '#5a3d28', { at: [x * 0.16, 0.05, 0.425], size: [0.85, 1.1, 0.35], ...smooth })
    .ball(0.038, '#1d1a1c', { at: [x * 0.16, 0.05, 0.442], size: [0.85, 1.1, 0.3], ...smooth })
    .ball(0.016, '#ffffff', { at: [x * 0.16 + 0.025, 0.085, 0.452], ...smooth })
    .limb([x * 0.09, 0.205, 0.405], [x * 0.25, 0.185, 0.365], 0.02, 0.014, mix(hair, '#3a2a22', 0.35), smooth);
}

function moustache(s, x, hair, beard) {
  const middle = [x * 0.115, -0.108, 0.437], end = [x * 0.235, -0.175, 0.37], thin = beard ? 0.05 : 0.016;
  s.limb([x * 0.02, -0.092, 0.452], middle, 0.034, 0.04, hair, { sides: 10, ...smooth })
    .ball(0.04, hair, { at: middle, ...smooth })
    .limb(middle, end, 0.04, thin, hair, { sides: 10, ...smooth })
    .ball(thin, hair, { at: end, ...smooth });
}

function glasses(s) {
  const frame = '#2d3036', thin = 0.013;
  for (const x of SIDES) {
    s.add(ring(0.115, 0.014, 20), frame, { at: [x * 0.165, 0.05, 0.462], turn: [0, x * 0.22, 0], ...smooth })
      .limb([x * 0.275, 0.06, 0.43], [x * 0.425, 0.05, 0.24], thin, thin, frame)
      .limb([x * 0.425, 0.05, 0.24], [x * 0.47, 0.03, 0.02], thin, thin, frame);
  }
  s.limb([-0.055, 0.06, 0.475], [0.055, 0.06, 0.475], thin, thin, frame);
}

function face(s, look) {
  const { skin, hair, style, beard } = look;
  s.ball(HEAD, skin, { size: [1, 0.98, 0.95], ...smooth })
    .ball(0.07, mix(skin, '#c4573f', 0.16), { at: [0, -0.05, 0.445], size: [0.95, 0.9, 0.9], ...smooth })
    .add(ring(0.1, 0.017, 12, Math.PI * 0.8), mix(skin, '#7a1f1c', 0.62), {
      at: [0, -0.115, beard ? 0.452 : 0.425], turn: [0.28, 0, Math.PI * 1.1], ...smooth,
    });
  for (const x of SIDES) {
    if (style !== 'covered') s.ball(0.09, skin, { at: [x * 0.45, -0.02, 0], size: [0.6, 1, 0.9], ...smooth });
    s.ball(0.085, mix(skin, '#e2574a', 0.2), { at: [x * 0.265, -0.11, 0.325], size: [1, 0.75, 0.5], ...smooth });
    eye(s, x, hair);
    if (look.moustache || beard) moustache(s, x, hair, beard);
    if (beard) s.limb([x * 0.4, 0.05, 0.1], [x * 0.33, -0.2, 0.15], 0.06, 0.09, hair, smooth);
  }
  if (beard) s.ball(0.33, hair, { at: [0, -0.215, 0.115], size: [1.12, 0.8, 0.88], ...smooth });
  if (look.glasses) glasses(s);
}

/** Hair on top of the head, with a fringe when there is no hat. */
function crown(s, hair, hat) {
  s.ball(0.475, hair, { at: [0, hat ? -0.02 : 0.075, -0.075], size: [1, hat ? 0.86 : 0.96, 0.95], ...smooth });
  if (hat) return;
  for (const [x, y, r] of [[-0.16, 0.3, 0.15], [0.05, 0.33, 0.17], [0.22, 0.27, 0.13]]) {
    s.ball(r, hair, { at: [x, y, 0.24], size: [1.15, 0.7, 0.8], ...smooth });
  }
}

const HAIR = {
  covered(s, { cover }) {
    s.ball(0.5, cover, { at: [0, 0.005, -0.1], size: [1, 1.01, 0.97], ...smooth })
      .add(ring(0.415, 0.056, 28), cover, { at: [0, 0, 0.165], turn: [-0.06, 0, 0], ...smooth })
      .tube(0.3, 0.38, 0.3, cover, { at: [0, -0.56, -0.02], sides: 16, ...smooth })
      .ball(0.35, mix(cover, '#1d2a2a', 0.12), { at: [0, -0.33, 0.02], size: [1.05, 0.55, 1], ...smooth });
  },
  bald(s, { hair }) {
    for (const x of SIDES) s.ball(0.17, hair, { at: [x * 0.34, 0, -0.16], size: [0.75, 1.1, 1.3], ...smooth });
    s.ball(0.3, hair, { at: [0, -0.02, -0.24], size: [1.1, 0.8, 0.8], ...smooth });
  },
  short: (s, { hair, hat }) => crown(s, hair, hat),
  long(s, { hair, hat }) {
    crown(s, hair, hat);
    s.ball(0.42, hair, { at: [0, -0.24, -0.15], size: [1.08, 1.05, 0.72], ...smooth });
  },
  bun(s, { hair, hat }) {
    crown(s, hair, hat);
    s.ball(0.19, hair, { at: hat ? [0, -0.12, -0.5] : [0, 0.53, -0.16], ...smooth });
  },
  tail(s, { hair, hat }) {
    crown(s, hair, hat);
    s.ball(0.12, hair, { at: [0, 0.1, -0.52], ...smooth })
      .limb([0, 0.1, -0.54], [0, -0.42, -0.62], 0.13, 0.05, hair, { sides: 10, ...smooth });
  },
  braid(s, { hair, hat }) {
    crown(s, hair, hat);
    for (let i = 0; i < 6; i++) {
      const at = [0.32 + Math.sin(i * 0.5) * 0.04, -0.16 - i * 0.12, -0.14 + i * 0.075];
      s.ball(0.115 - i * 0.008, hair, { at, size: [1, 0.85, 1], ...smooth });
    }
  },
  curls(s, { hair, hat }) {
    crown(s, hair, hat);
    // Spread over a ball, except the face.
    for (let i = 0; i < 44; i++) {
      const y = 0.5 - i * 0.019, a = i * 2.4, r = Math.sqrt(0.25 - y * y), z = Math.cos(a) * r;
      const inFace = z >= (y > 0.2 ? 0.34 : 0.05), underHat = hat && y > 0.05;
      if (!inFace && !underHat) s.ball(0.13, hair, { detail: 1, at: [Math.sin(a) * r, y + 0.05, z - 0.06], ...smooth });
    }
  },
};

/** Caps in different shapes: how high they sit and their size. */
const cap = (s, color, y, size) =>
  s.add(dome(0.5), color, { at: [0, y, -0.04], turn: [-0.12, 0, 0], size, ...smooth });
const HATS = {
  sun(s, color, dark) {
    s.tube(0.3, 0.44, 0.3, color, { at: [0, 0.2, -0.04], turn: [-0.08, 0, 0], sides: 18, ...smooth })
      .ball(0.3, color, { at: [0, 0.5, -0.065], size: [1, 0.3, 1], ...smooth })
      .tube(0.435, 0.455, 0.08, dark, { at: [0, 0.2, -0.04], turn: [-0.08, 0, 0], sides: 18, ...smooth })
      .tube(0.68, 0.74, 0.035, color, { at: [0, 0.175, -0.02], turn: [-0.1, 0, 0], sides: 22, vary: 0.02 });
  },
  beanie(s, color, dark) {
    cap(s, color, 0.09, [1, 0.94, 1])
      .tube(0.505, 0.515, 0.13, dark, { at: [0, 0.055, -0.035], turn: [-0.12, 0, 0], sides: 20, ...smooth })
      .ball(0.1, '#f1ece0', { at: [0, 0.58, -0.1], ...smooth });
  },
  flat(s, color, dark) {
    cap(s, color, 0.14, [1, 0.64, 1.06])
      .ball(0.3, dark, { at: [0, 0.165, 0.4], turn: [0.16, 0, 0], size: [1.05, 0.13, 0.8], ...smooth });
  },
  cap(s, color, dark) {
    cap(s, color, 0.14, [1, 0.76, 1])
      .tube(0.36, 0.37, 0.035, dark, { at: [0, 0.175, 0.36], turn: [0.13, 0, 0], sides: 24, ...smooth })
      .ball(0.045, dark, { at: [0, 0.515, -0.085], size: [1, 0.6, 1], ...smooth });
  },
};

function head(s, look) {
  face(s, look);
  HAIR[look.style](s, look);
  if (look.hat) {
    const [kind, color] = look.hat;
    HATS[kind](s, color, mix(color, '#1c1a18', 0.3));
  }
}
const lids = (s, { skin }) => SIDES.forEach((x) =>
  s.ball(0.1, skin, { at: [x * 0.165, 0.055, 0.395], size: [0.95, 1.12, 0.56], ...smooth }));

// ── Somebody ────────────────────────────────────────────────────────────

const WAVE = { every: 3.6, lasts: 1.9 }; // seconds

export class Person {
  constructor(look) {
    this.object = new THREE.Group();
    const part = (draw, at = [0, 0, 0], parent = this.object) => {
      const shape = new Shape();
      draw(shape);
      const mesh = new THREE.Mesh(shape.build(), solid);
      mesh.castShadow = true;
      mesh.position.set(...at);
      parent.add(mesh);
      return mesh;
    };
    this.body = part((s) => body(s, look));
    part((s) => arm(s, look, -1), [-0.27, NECK - 0.12, 0], this.body).rotation.z = -0.1;
    this.arm = part((s) => arm(s, look, 1), [0.27, NECK - 0.12, 0], this.body);
    this.head = part((s) => head(s, look), [0, NECK + HEAD, 0], this.body);
    this.lids = part((s) => lids(s, look), [0, 0, 0], this.head);
    this.lids.visible = false;
    this.time = Math.random() * 20;
    this.cheer = 0;
  }

  /** A jump of joy. */
  celebrate() {
    this.cheer = 1;
  }

  /** @param {number} dt @param {boolean} [waving] now and then */
  update(dt, waving = false) {
    this.time += dt;
    const t = this.time, wave = t % WAVE.every;
    let up = 0; // how far the arm is raised
    if (this.cheer > 0) up = 1;
    else if (waving) up = Math.min(1, wave * 4, Math.max(0, (WAVE.lasts - wave) * 4));
    this.cheer = Math.max(0, this.cheer - dt * 1.2);
    this.arm.rotation.z = 0.1 + up * (2.5 + Math.sin(t * 11) * 0.28);
    this.body.position.y = Math.sin(this.cheer * Math.PI) * 0.5;
    this.body.scale.y = 1 + Math.sin(t * 2.1) * 0.008;
    this.head.rotation.set(Math.sin(t * 0.9) * 0.04, Math.sin(t * 0.53) * 0.16, up * -0.08);
    this.lids.visible = (t * 0.31) % 1 > 0.965;
  }

  dispose() {
    this.object.traverse((o) => o.geometry?.dispose());
  }
}

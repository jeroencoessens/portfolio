/**
 * The animals: toys with big heads, short legs and glossy eyes. Everybody looks along +z and is about 1.5 long.
 *
 * Parts are bones: 0 body, 1 head, 2 and 3 front legs, 4 and 5 hind legs (a bird only has 2 and 3), 6 tail,
 * 7 and 8 ears, 9 eyes, 10 and 11 wings, 12 the wreath. The shaders turn them: see BEAST in materials.js.
 */
import * as THREE from 'three';
import { Loft } from './loft.js';
import { model } from './shapes.js';

const SMOOTH = { smooth: true };
const color = new THREE.Color();
const both = (draw) => [1, -1].forEach(draw);
const near = (x, y, z, [a, b, c, r]) => THREE.MathUtils.smoothstep(r + 0.045 - Math.hypot(x - a, y - b, z - c), 0, 0.09);

/** Paint for a skin. `belly` comes up to `low`, and `spots` are [x, y, z, radius]. */
const coat = ({ belly = null, low = 0.4, soft = 0.16, spots = [], spot = '#4a3c3a', tip = null, from = 0 } = {}) => (x, y, z, out) => {
  if (belly) out.lerp(color.set(belly), THREE.MathUtils.smoothstep(low + soft - y, 0, soft * 2));
  for (const one of spots) out.lerp(color.set(spot), near(x, y, z, one));
  if (tip) out.lerp(color.set(tip), THREE.MathUtils.smoothstep(z, from - 0.05, from + 0.05));
};
const skin = (s, loft, paint, options = {}) => s.add(loft.geometry(options.sides), options.color, { ...SMOOTH, paint, ...options });

function eyes(s, loft, t, degrees, r, { white = null } = {}) {
  both((side) => {
    const at = loft.at(t, side > 0 ? degrees : 180 - degrees, -r * 0.32), [x, y, z] = at;
    s.part(9, at);
    if (white) s.ball(r * 1.35, white, { at: [x * 0.985, y, z - r * 0.2], ...SMOOTH, detail: 2 });
    s.ball(r, '#241c1e', { at, size: [0.85, 1.08, 0.85], ...SMOOTH, detail: 2 });
    s.ball(r * 0.34, '#ffffff', { at: [x + side * r * 0.12, y + r * 0.5, z + r * 0.66], ...SMOOTH, detail: 1 });
  });
}
const cheeks = (s, loft, t, degrees, r, tint) => {
  s.part(1);
  both((side) => s.ball(r, tint, { at: loft.at(t, side > 0 ? degrees : 180 - degrees, -r * 0.62), size: [0.9, 0.72, 0.9], ...SMOOTH, detail: 2 }));
};
/** Four legs, or two. */
function legs(s, { x, front, back, hip, r, foot = r * 0.86, color: tint, hoof, high = 0.13, sock = null }) {
  const pairs = back === undefined ? [[2, front]] : [[2, front], [4, back]];
  for (const [part, z] of pairs) {
    both((side) => {
      const n = part + (side > 0 ? 0 : 1);
      s.part(n, [side * x, hip, z]);
      const row = new Loft([[z, hip + r * 0.5, 0.02, 0.02], [z, hip + r * 0.35, r, r], [z, hip * 0.55, r * 0.95, r * 0.95], [z, high, foot, foot]], { steps: 2 });
      // The row goes down, so its ovals lie flat.
      s.add(row.geometry(12), tint, { at: [side * x, 0, 0], ...SMOOTH, paint: sock && ((_, y, __, out) => out.lerp(color.set(sock), THREE.MathUtils.smoothstep(hip * 0.72 - y, -0.03, 0.05))) });
      const shoe = new Loft([[z, high + 0.02, foot * 0.98, foot * 0.98], [z + 0.01, high * 0.5, foot * 1.12, foot * 1.12], [z + 0.01, 0.015, foot * 1.1, foot * 1.1], [z + 0.01, 0, foot * 0.9, foot * 0.9]], { steps: 2 });
      s.add(shoe.geometry(12), hoof, { at: [side * x, 0, 0], ...SMOOTH });
    });
  }
}
/** An ear like a leaf: `long` and `wide`, standing out from its root. */
function ears(s, root, { long, wide, thick = 0.05, turn, color: tint, inside = null }) {
  both((side) => {
    const at = [root[0] * side, root[1], root[2]];
    s.group({ at, turn: [turn[0], turn[1] * side, turn[2] * side] }, () => {
      s.part(side > 0 ? 7 : 8);
      s.add(round(s, 12, 8).translate(0, 0.86, 0), tint, { size: [wide, long / 1.86, thick], ...SMOOTH });
      if (inside) s.add(round(s, 10, 7).translate(0, 0.86, 0), inside, { at: [0, long * 0.03, thick * 0.5], size: [wide * 0.66, (long / 1.86) * 0.82, thick * 0.62], ...SMOOTH });
    });
  });
}
const round = (s, wide, high) => new THREE.SphereGeometry(1, ...[wide, high].map((n) => (s.rough ? Math.ceil(n / 2) : n)));
const nose = (s, at, size, tint) => s.part(1).ball(1, tint, { at, size, ...SMOOTH, detail: 2 });

// ── Pigs ────────────────────────────────────────────────────────────────

function pig(s, { skin: pink, belly, snout, hoof, blush, spots = [], spot, head: face = [] }) {
  const body = new Loft([[-0.76, 0.6, 0.02, 0.02], [-0.7, 0.6, 0.27, 0.28], [-0.45, 0.6, 0.44, 0.43], [-0.02, 0.58, 0.48, 0.46], [0.34, 0.61, 0.43, 0.43], [0.58, 0.66, 0.28, 0.3], [0.66, 0.68, 0.02, 0.02]]);
  skin(s, body, coat({ belly, low: 0.34, spots, spot }), { color: pink });
  legs(s, { x: 0.25, front: 0.36, back: -0.42, hip: 0.34, r: 0.14, color: pink, hoof });
  const head = new Loft([[0.36, 0.95, 0.02, 0.02], [0.42, 0.95, 0.27, 0.25], [0.62, 0.96, 0.42, 0.38], [0.84, 0.94, 0.41, 0.37], [1.02, 0.9, 0.3, 0.28], [1.1, 0.87, 0.19, 0.17], [1.2, 0.855, 0.18, 0.155]]);
  s.part(1);
  skin(s, head, coat({ spots: face, spot }), { color: pink });
  s.add(new Loft([[1.17, 0.855, 0.185, 0.155], [1.21, 0.855, 0.195, 0.165], [1.25, 0.855, 0.18, 0.15], [1.262, 0.855, 0.02, 0.02]], { steps: 2 }).geometry(18), snout, SMOOTH);
  both((side) => s.ball(0.034, '#a5524f', { at: [side * 0.07, 0.865, 1.25], size: [0.8, 1.25, 0.5], ...SMOOTH, detail: 1 }));
  cheeks(s, head, 0.66, -14, 0.1, blush);
  eyes(s, head, 0.7, 30, 0.062);
  ears(s, [0.24, 1.24, 0.66], { long: 0.36, wide: 0.17, thick: 0.045, turn: [0.72, 0.3, -0.42], color: pink, inside: snout });
  // The tail is a curl.
  s.part(6, [0, 0.72, -0.72]);
  const curl = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => {
    const a = i * 0.72, r = 0.085;
    return new THREE.Vector3(Math.cos(a) * r - r * (i < 2 ? 0.5 : 0), 0.74 + Math.sin(a) * r, -0.72 - i * 0.017);
  }));
  s.add(new THREE.TubeGeometry(curl, s.rough ? 10 : 26, 0.033, s.rough ? 4 : 7), pink, SMOOTH);
}

// ── Rabbits ─────────────────────────────────────────────────────────────

function rabbit(s, { fur, belly, inside }) {
  const body = new Loft([[-0.5, 0.36, 0.02, 0.02], [-0.45, 0.37, 0.22, 0.22], [-0.24, 0.38, 0.33, 0.33], [0.04, 0.4, 0.3, 0.3], [0.26, 0.46, 0.22, 0.24], [0.36, 0.52, 0.02, 0.02]]);
  skin(s, body, coat({ belly, low: 0.24 }), { color: fur });
  s.part(2, [0.13, 0.3, 0.24]).add(new Loft([[0.24, 0.34, 0.02, 0.02], [0.24, 0.3, 0.08, 0.08], [0.25, 0.06, 0.065, 0.065], [0.28, 0.01, 0.07, 0.1]]).geometry(10), fur, { at: [0.13, 0, 0], ...SMOOTH });
  s.part(3, [-0.13, 0.3, 0.24]).add(new Loft([[0.24, 0.34, 0.02, 0.02], [0.24, 0.3, 0.08, 0.08], [0.25, 0.06, 0.065, 0.065], [0.28, 0.01, 0.07, 0.1]]).geometry(10), fur, { at: [-0.13, 0, 0], ...SMOOTH });
  both((side) => {
    s.part(side > 0 ? 4 : 5, [side * 0.22, 0.3, -0.2]);
    s.ball(0.2, fur, { at: [side * 0.24, 0.26, -0.2], size: [0.62, 1, 1.15], ...SMOOTH });
    s.ball(0.1, belly, { at: [side * 0.24, 0.06, -0.02], size: [0.75, 0.6, 2.3], ...SMOOTH });
  });
  const head = new Loft([[0.08, 0.84, 0.02, 0.02], [0.13, 0.84, 0.2, 0.19], [0.3, 0.84, 0.3, 0.285], [0.48, 0.82, 0.28, 0.265], [0.61, 0.78, 0.17, 0.17], [0.665, 0.77, 0.02, 0.02]]);
  s.part(1);
  skin(s, head, coat({ belly, low: 0.66, soft: 0.07 }), { color: fur });
  nose(s, [0, 0.82, 0.655], [0.042, 0.032, 0.03], '#d98a86');
  cheeks(s, head, 0.72, -24, 0.075, '#f0b3a2');
  eyes(s, head, 0.66, 22, 0.056);
  ears(s, [0.12, 1.07, 0.26], { long: 0.66, wide: 0.1, thick: 0.05, turn: [-0.2, 0, -0.2], color: fur, inside });
  s.part(6, [0, 0.42, -0.48]).ball(0.13, belly, { at: [0, 0.44, -0.54], ...SMOOTH });
}

// ── Birds ───────────────────────────────────────────────────────────────

function feet(s, { x, z, hip, tint, web = false }) {
  both((side) => {
    s.part(side > 0 ? 2 : 3, [side * x, hip, z]);
    s.limb([side * x, hip, z], [side * x, 0.03, z + 0.02], 0.032, 0.028, tint, { sides: 6, smooth: true });
    if (web) s.ball(0.1, tint, { at: [side * x, 0.02, z + 0.09], size: [0.9, 0.2, 1.3], ...SMOOTH, detail: 1 });
    else for (const a of [-0.55, 0, 0.55]) s.limb([side * x, 0.025, z + 0.02], [side * x + Math.sin(a) * 0.14, 0.02, z + 0.02 + Math.cos(a) * 0.15], 0.024, 0.016, tint, { sides: 5, smooth: true });
  });
}
function wings(s, { at, size, tint, tip }) {
  both((side) => {
    s.part(side > 0 ? 10 : 11, [side * at[0] * 0.9, at[1] + size[1] * 0.7, at[2]]);
    s.add(round(s, 14, 10), tint, {
      at: [side * at[0], at[1], at[2]], size, turn: [-0.12, side * 0.08, 0], ...SMOOTH,
      paint: (x, y, z, out) => out.lerp(color.set(tip), THREE.MathUtils.smoothstep(-z, 0.15, 0.7)),
    });
  });
}
function hen(s, { feather, wing, tail, comb = 1, leg = '#eda13a' }) {
  const body = new Loft([[-0.55, 0.86, 0.02, 0.02], [-0.5, 0.8, 0.12, 0.13], [-0.34, 0.62, 0.27, 0.27], [-0.04, 0.52, 0.34, 0.32], [0.22, 0.6, 0.28, 0.26], [0.33, 0.8, 0.19, 0.18], [0.36, 0.96, 0.15, 0.15], [0.37, 1.08, 0.02, 0.02]]);
  skin(s, body, null, { color: feather });
  feet(s, { x: 0.13, z: 0.02, hip: 0.26, tint: leg });
  wings(s, { at: [0.3, 0.58, -0.08], size: [0.09, 0.2, 0.3], tint: wing, tip: tail });
  s.part(6, [0, 0.72, -0.44]);
  for (const [a, long] of [[-0.3, 0.36], [0, 0.44], [0.3, 0.36]]) s.ball(1, tail, { at: [a * 0.3, 0.93, -0.57], size: [0.055, long * 0.62, 0.1], turn: [-0.62, 0, a * 0.7], ...SMOOTH, detail: 2 });
  const head = new Loft([[0.18, 1.1, 0.02, 0.02], [0.22, 1.1, 0.14, 0.14], [0.36, 1.1, 0.2, 0.2], [0.5, 1.08, 0.15, 0.15], [0.55, 1.07, 0.02, 0.02]]);
  s.part(1);
  skin(s, head, null, { color: feather });
  s.add(new Loft([[0.48, 1.07, 0.06, 0.055], [0.58, 1.055, 0.04, 0.038], [0.66, 1.03, 0.006, 0.006]]).geometry(10), '#f0a63c', SMOOTH);
  both((side) => s.ball(0.05, '#d8402f', { at: [side * 0.035, 0.94, 0.52], size: [0.7, 1.4, 0.7], ...SMOOTH, detail: 1 }));
  for (const [z, y, r] of [[0.46, 1.29, 0.06], [0.37, 1.33, 0.08], [0.27, 1.3, 0.065]]) s.ball(r * comb, '#d8402f', { at: [0, y + (comb - 1) * 0.06, z], size: [0.55, 1.2, 0.95], ...SMOOTH, detail: 2 });
  eyes(s, head, 0.66, 20, 0.044);
}
function duck(s, { feather, wing, tail, neck = 0, head: cap = feather, bill = '#f2a03a' }) {
  const top = 0.92 + neck;
  const body = new Loft([[-0.66, 0.72, 0.02, 0.02], [-0.58, 0.64, 0.1, 0.07], [-0.38, 0.5, 0.26, 0.2], [-0.04, 0.44, 0.34, 0.28], [0.24, 0.5, 0.27, 0.26], [0.35, 0.66, 0.16, 0.16], [0.36, 0.72 + neck * 0.6, 0.125, 0.125], [0.37, top, 0.12, 0.12], [0.38, top + 0.06, 0.02, 0.02]]);
  skin(s, body, (x, y, z, out) => out.lerp(color.set(cap), THREE.MathUtils.smoothstep(y, 0.74, 0.8)), { color: feather });
  feet(s, { x: 0.13, z: 0.02, hip: 0.22, tint: bill, web: true });
  wings(s, { at: [0.3, 0.5, -0.1], size: [0.08, 0.17, 0.34], tint: wing, tip: tail });
  s.part(6, [0, 0.6, -0.5]).ball(1, tail, { at: [0, 0.69, -0.64], size: [0.1, 0.045, 0.16], turn: [0.6, 0, 0], ...SMOOTH, detail: 2 });
  const y = top + 0.04;
  const head = new Loft([[0.2, y, 0.02, 0.02], [0.24, y, 0.14, 0.14], [0.38, y + 0.01, 0.2, 0.2], [0.53, y - 0.01, 0.14, 0.14], [0.58, y - 0.02, 0.02, 0.02]]);
  s.part(1);
  skin(s, head, null, { color: cap });
  s.add(new Loft([[0.5, y - 0.03, 0.08, 0.06], [0.6, y - 0.055, 0.085, 0.04], [0.7, y - 0.055, 0.085, 0.03], [0.76, y - 0.05, 0.05, 0.016], [0.77, y - 0.05, 0.01, 0.006]]).geometry(12), bill, SMOOTH);
  eyes(s, head, 0.66, 22, 0.042);
}
function chick(s, { feather, wing, bill = '#f0993a', web = false }) {
  const body = new Loft([[-0.34, 0.44, 0.02, 0.02], [-0.29, 0.41, 0.13, 0.12], [-0.08, 0.36, 0.27, 0.25], [0.12, 0.4, 0.25, 0.24], [0.25, 0.5, 0.02, 0.02]]);
  skin(s, body, null, { color: feather });
  feet(s, { x: 0.1, z: 0.02, hip: 0.18, tint: bill, web });
  wings(s, { at: [0.24, 0.38, -0.02], size: [0.06, 0.12, 0.17], tint: wing, tip: wing });
  s.part(6, [0, 0.44, -0.3]).ball(0.07, wing, { at: [0, 0.47, -0.33], size: [1, 0.7, 1.1], ...SMOOTH, detail: 2 });
  const head = new Loft([[-0.06, 0.72, 0.02, 0.02], [-0.02, 0.72, 0.16, 0.15], [0.14, 0.73, 0.235, 0.225], [0.3, 0.71, 0.18, 0.18], [0.37, 0.7, 0.02, 0.02]]);
  s.part(1);
  skin(s, head, null, { color: feather });
  if (web) s.add(new Loft([[0.3, 0.68, 0.08, 0.05], [0.42, 0.665, 0.085, 0.032], [0.48, 0.67, 0.02, 0.01]]).geometry(10), bill, SMOOTH);
  else s.add(new Loft([[0.33, 0.69, 0.05, 0.045], [0.45, 0.67, 0.006, 0.006]]).geometry(8), bill, SMOOTH);
  cheeks(s, head, 0.74, -18, 0.05, '#f8b27a');
  eyes(s, head, 0.68, 20, 0.045);
}

// ── Cattle and goats ────────────────────────────────────────────────────

function cow(s, { coat: fur, belly, spots = [], spot, muzzle, horn, horns = 1, hoof, fringe = null, face = [] }) {
  const body = new Loft([[-0.86, 0.86, 0.02, 0.02], [-0.8, 0.86, 0.3, 0.3], [-0.5, 0.84, 0.44, 0.42], [0, 0.8, 0.47, 0.44], [0.4, 0.86, 0.4, 0.42], [0.62, 1, 0.27, 0.3], [0.72, 1.12, 0.02, 0.02]], { round: 0.9 });
  skin(s, body, coat({ belly, low: 0.5, spots, spot }), { color: fur });
  legs(s, { x: 0.27, front: 0.4, back: -0.55, hip: 0.56, r: 0.14, color: fur, hoof });
  const head = new Loft([[0.42, 1.34, 0.02, 0.02], [0.48, 1.34, 0.24, 0.22], [0.66, 1.33, 0.34, 0.31], [0.88, 1.27, 0.29, 0.27], [1.06, 1.19, 0.235, 0.2], [1.2, 1.15, 0.23, 0.18], [1.28, 1.14, 0.13, 0.11], [1.3, 1.14, 0.02, 0.02]]);
  s.part(1);
  skin(s, head, (x, y, z, out) => {
    coat({ spots: face, spot })(x, y, z, out);
    out.lerp(color.set(muzzle), THREE.MathUtils.smoothstep(z, 1.02, 1.1));
  }, { color: fur });
  both((side) => s.ball(0.034, '#8a5650', { at: [side * 0.1, 1.2, 1.265], size: [1.1, 0.9, 0.5], ...SMOOTH, detail: 1 }));
  cheeks(s, head, 0.6, -18, 0.085, muzzle);
  eyes(s, head, 0.58, 26, 0.062);
  ears(s, [0.27, 1.45, 0.6], { long: 0.36, wide: 0.11, thick: 0.05, turn: [0.1, 0.2, -1.55], color: fur, inside: muzzle });
  s.part(1);
  both((side) => {
    const g = new Loft([[0, 0, 0.075, 0.075], [0.1 * horns, 0.05 * horns, 0.06, 0.06], [0.16 * horns, 0.17 * horns, 0.04, 0.04], [0.15 * horns, 0.27 * horns, 0.008, 0.008]]).geometry(9);
    s.add(g, horn, { at: [side * 0.17, 1.6, 0.6], turn: [0, side * Math.PI / 2, 0], ...SMOOTH });
  });
  if (fringe) for (const [x, z, r] of [[0, 0.82, 0.16], [0.12, 0.76, 0.14], [-0.12, 0.76, 0.14]]) s.ball(r, fringe, { at: [x, 1.52, z], size: [0.8, 0.9, 0.7], ...SMOOTH });
  s.part(6, [0, 1.06, -0.82]);
  s.limb([0, 1.06, -0.82], [0, 0.56, -0.95], 0.04, 0.03, fur, { sides: 7, smooth: true });
  s.ball(0.09, spot ?? fringe ?? '#6b4a3a', { at: [0, 0.5, -0.96], size: [0.8, 1.4, 0.8], ...SMOOTH, detail: 2 });
}
function goat(s, { coat: fur, belly, face, horn, hoof, beard }) {
  const body = new Loft([[-0.66, 0.78, 0.02, 0.02], [-0.6, 0.78, 0.22, 0.22], [-0.36, 0.76, 0.33, 0.32], [0, 0.73, 0.35, 0.33], [0.32, 0.79, 0.3, 0.31], [0.48, 0.95, 0.2, 0.21], [0.56, 1.1, 0.02, 0.02]]);
  skin(s, body, coat({ belly, low: 0.5, soft: 0.1 }), { color: fur });
  legs(s, { x: 0.2, front: 0.32, back: -0.42, hip: 0.5, r: 0.1, color: fur, hoof, sock: face });
  const head = new Loft([[0.32, 1.26, 0.02, 0.02], [0.37, 1.26, 0.18, 0.18], [0.52, 1.26, 0.27, 0.26], [0.7, 1.21, 0.22, 0.21], [0.86, 1.14, 0.15, 0.14], [0.95, 1.11, 0.12, 0.11], [1, 1.1, 0.02, 0.02]]);
  s.part(1);
  skin(s, head, (x, y, z, out) => out.lerp(color.set(face), THREE.MathUtils.smoothstep(z, 0.74, 0.84)), { color: fur });
  nose(s, [0, 1.15, 0.975], [0.05, 0.035, 0.03], '#8a5f5a');
  cheeks(s, head, 0.64, -16, 0.07, '#eeb3a0');
  eyes(s, head, 0.6, 24, 0.055);
  ears(s, [0.22, 1.33, 0.5], { long: 0.34, wide: 0.085, thick: 0.045, turn: [0.3, 0.2, -1.75], color: fur, inside: '#e8b3a2' });
  s.part(1);
  both((side) => s.add(new Loft([[0, 0, 0.065, 0.065], [-0.05, 0.16, 0.055, 0.055], [-0.17, 0.29, 0.042, 0.042], [-0.32, 0.33, 0.01, 0.01]]).geometry(9), horn, { at: [side * 0.1, 1.46, 0.5], turn: [0, side * 0.14, 0], ...SMOOTH }));
  s.add(new Loft([[0.84, 1.06, 0.06, 0.05], [0.83, 0.96, 0.05, 0.045], [0.81, 0.82, 0.008, 0.008]]).geometry(9), beard, SMOOTH);
  s.part(6, [0, 0.96, -0.6]).ball(0.09, belly, { at: [0, 1.02, -0.66], size: [0.7, 1.25, 0.7], turn: [-0.5, 0, 0], ...SMOOTH, detail: 2 });
}
function sheep(s, { wool, face, leg, blush }) {
  const body = new Loft([[-0.66, 0.74, 0.02, 0.02], [-0.58, 0.74, 0.3, 0.3], [-0.3, 0.74, 0.45, 0.42], [0.04, 0.74, 0.46, 0.43], [0.34, 0.8, 0.38, 0.38], [0.54, 0.9, 0.02, 0.02]]);
  skin(s, body, null, { color: wool });
  // Wool: a lot of small heaps.
  for (let i = 0; i < 46; i++) {
    const t = 0.16 + (((i * 0.618) % 1) * 0.68), a = (i * 137.5) % 360;
    if (a > 225 && a < 315) continue;
    s.ball(0.15, wool, { at: body.at(t, a, -0.045), ...SMOOTH, detail: 1, vary: 0 });
  }
  legs(s, { x: 0.22, front: 0.3, back: -0.36, hip: 0.42, r: 0.1, color: leg, hoof: '#4a3f3c' });
  const head = new Loft([[0.36, 1.1, 0.02, 0.02], [0.42, 1.1, 0.19, 0.19], [0.58, 1.08, 0.25, 0.25], [0.76, 1.02, 0.2, 0.2], [0.88, 0.98, 0.14, 0.13], [0.94, 0.97, 0.02, 0.02]]);
  s.part(1);
  skin(s, head, null, { color: face });
  for (const [x, y, z, r] of [[0, 1.33, 0.5, 0.17], [0.15, 1.28, 0.46, 0.14], [-0.15, 1.28, 0.46, 0.14], [0, 1.3, 0.64, 0.13], [0.11, 1.28, 0.6, 0.11], [-0.11, 1.28, 0.6, 0.11]]) s.ball(r, wool, { at: [x, y, z], ...SMOOTH, detail: 1 });
  nose(s, [0, 1.01, 0.925], [0.05, 0.034, 0.03], '#7d5a58');
  cheeks(s, head, 0.62, -18, 0.065, blush);
  eyes(s, head, 0.6, 20, 0.053);
  ears(s, [0.21, 1.16, 0.5], { long: 0.3, wide: 0.085, thick: 0.045, turn: [0.3, 0.2, -1.8], color: face, inside: blush });
  s.part(6, [0, 0.8, -0.62]).ball(0.13, wool, { at: [0, 0.78, -0.68], ...SMOOTH });
}

// ── Foxes, and who is long ──────────────────────────────────────────────

function fox(s, { fur, white, sock, tip, inside = '#f0c9b4', long = 1, low = 0, ear = 1, bushy = 1 }) {
  const y = 0.62 - low, L = long;
  const body = new Loft([[-0.56 * L, y, 0.02, 0.02], [-0.5 * L, y, 0.18, 0.19], [-0.28 * L, y, 0.26, 0.26], [0.04, y - 0.01, 0.26, 0.25], [0.3 * L, y + 0.05, 0.23, 0.24], [0.42 * L, y + 0.18, 0.17, 0.18], [0.46 * L, y + 0.32, 0.02, 0.02]]);
  skin(s, body, (x, py, z, out) => {
    coat({ belly: white, low: y - 0.15, soft: 0.07 })(x, py, z, out);
    out.lerp(color.set(white), THREE.MathUtils.smoothstep(z - Math.abs(x) * 0.9, 0.3 * L, 0.36 * L)); // the chest
  }, { color: fur });
  legs(s, { x: 0.15, front: 0.27 * L, back: -0.36 * L, hip: 0.4 - low * 0.9, r: 0.085, color: fur, hoof: sock, sock, high: 0.06 });
  const hz = 0.24 * L, hy = y + 0.45;
  const head = new Loft([[hz, hy, 0.02, 0.02], [hz + 0.05, hy, 0.2, 0.19], [hz + 0.2, hy, 0.31, 0.27], [hz + 0.37, hy - 0.04, 0.24, 0.21], [hz + 0.5, hy - 0.09, 0.12, 0.11], [hz + 0.64, hy - 0.11, 0.065, 0.06], [hz + 0.68, hy - 0.11, 0.02, 0.02]]);
  s.part(1);
  skin(s, head, (x, py, z, out) => out.lerp(color.set(white), THREE.MathUtils.smoothstep(hy - 0.02 - py + Math.abs(x) * 0.34, 0, 0.07)), { color: fur });
  nose(s, [0, hy - 0.085, hz + 0.68], [0.045, 0.038, 0.035], '#2c2326');
  eyes(s, head, 0.56, 19, 0.054);
  ears(s, [0.17, hy + 0.17, hz + 0.16], { long: 0.38 * ear, wide: 0.135, thick: 0.055, turn: [-0.05, 0.1, -0.22], color: fur, inside });
  const a = -0.5 * L;
  s.part(6, [0, y + 0.04, a]);
  skin(s, new Loft([[a + 0.02, y + 0.04, 0.05, 0.05], [a - 0.16, y - 0.02, 0.1 * bushy, 0.1 * bushy], [a - 0.4, y - 0.02, 0.17 * bushy, 0.17 * bushy], [a - 0.64, y + 0.08, 0.14 * bushy, 0.14 * bushy], [a - 0.8, y + 0.19, 0.02, 0.02]]),
    (x, py, z, out) => out.lerp(color.set(tip), THREE.MathUtils.smoothstep(-z, -a + 0.52, -a + 0.6)), { color: fur });
}

// ── Who had to do tricks ────────────────────────────────────────────────

function elephant(s, { hide, inside, tusk }) {
  const body = new Loft([[-0.84, 0.92, 0.02, 0.02], [-0.76, 0.92, 0.34, 0.36], [-0.44, 0.94, 0.52, 0.5], [0, 0.94, 0.55, 0.52], [0.4, 0.98, 0.47, 0.48], [0.62, 1.04, 0.3, 0.32], [0.7, 1.06, 0.02, 0.02]]);
  skin(s, body, null, { color: hide, fade: 0.14 });
  legs(s, { x: 0.3, front: 0.38, back: -0.46, hip: 0.56, r: 0.2, foot: 0.195, color: hide, hoof: '#8d93a6' });
  const head = new Loft([[0.42, 1.36, 0.02, 0.02], [0.5, 1.36, 0.3, 0.3], [0.7, 1.37, 0.42, 0.4], [0.9, 1.31, 0.35, 0.34], [1.02, 1.22, 0.22, 0.22], [1.12, 1.06, 0.155, 0.155], [1.17, 0.84, 0.13, 0.13], [1.19, 0.6, 0.11, 0.11], [1.26, 0.4, 0.095, 0.095], [1.38, 0.33, 0.085, 0.085], [1.44, 0.34, 0.02, 0.02]]);
  s.part(1);
  skin(s, head, null, { color: hide });
  both((side) => s.add(new Loft([[0.96, 1.08, 0.05, 0.05], [1.1, 0.99, 0.045, 0.045], [1.24, 0.99, 0.012, 0.012]]).geometry(9), tusk, { at: [side * 0.18, 0, 0], ...SMOOTH }));
  cheeks(s, head, 0.38, -18, 0.09, '#e8a9ac');
  eyes(s, head, 0.34, 20, 0.058);
  both((side) => {
    const at = [side * 0.36, 1.42, 0.62];
    s.group({ at, turn: [0.05, side * 0.5, 0] }, () => {
      s.part(side > 0 ? 7 : 8);
      s.add(round(s, 16, 12), hide, { at: [side * 0.26, -0.06, -0.03], size: [0.34, 0.42, 0.055], ...SMOOTH });
      s.add(round(s, 14, 10), inside, { at: [side * 0.25, -0.07, 0.005], size: [0.25, 0.32, 0.045], ...SMOOTH });
    });
  });
  s.part(6, [0, 1.1, -0.8]);
  s.limb([0, 1.1, -0.8], [0, 0.66, -0.92], 0.035, 0.025, hide, { sides: 7, smooth: true });
  s.ball(0.06, '#6d7288', { at: [0, 0.62, -0.925], size: [0.8, 1.4, 0.8], ...SMOOTH, detail: 2 });
}
function lion(s, { fur, belly, mane, tip }) {
  const body = new Loft([[-0.76, 0.74, 0.02, 0.02], [-0.69, 0.74, 0.24, 0.25], [-0.4, 0.73, 0.34, 0.33], [0.02, 0.72, 0.35, 0.33], [0.36, 0.78, 0.34, 0.35], [0.56, 0.9, 0.24, 0.26], [0.64, 1, 0.02, 0.02]]);
  skin(s, body, coat({ belly, low: 0.5, soft: 0.1 }), { color: fur });
  legs(s, { x: 0.2, front: 0.36, back: -0.48, hip: 0.5, r: 0.13, foot: 0.125, color: fur, hoof: belly, high: 0.09 });
  s.part(1);
  const ring = [];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.3;
    ring.push([Math.cos(a) * 0.36, 1.18 + Math.sin(a) * 0.36, 0.48, 0.19], [Math.cos(a + 0.28) * 0.34, 1.15 + Math.sin(a + 0.28) * 0.35, 0.3, 0.2]);
  }
  for (const [x, y, z, r] of ring) s.ball(r, mane, { at: [x, y, z], ...SMOOTH, detail: 2 });
  const head = new Loft([[0.3, 1.2, 0.02, 0.02], [0.37, 1.2, 0.26, 0.25], [0.56, 1.2, 0.35, 0.32], [0.74, 1.15, 0.29, 0.26], [0.88, 1.08, 0.19, 0.165], [0.97, 1.06, 0.15, 0.13], [1, 1.06, 0.02, 0.02]]);
  skin(s, head, (x, y, z, out) => out.lerp(color.set(belly), THREE.MathUtils.smoothstep(z - (y - 1.1) * 0.8, 0.84, 0.92)), { color: fur });
  nose(s, [0, 1.13, 0.99], [0.065, 0.045, 0.035], '#8a4a44');
  eyes(s, head, 0.6, 22, 0.058);
  ears(s, [0.25, 1.44, 0.5], { long: 0.2, wide: 0.11, thick: 0.05, turn: [0, 0.1, -0.5], color: fur, inside: belly });
  s.part(6, [0, 0.9, -0.72]);
  s.add(new Loft([[-0.7, 0.88, 0.045, 0.045], [-0.9, 0.78, 0.04, 0.04], [-1.08, 0.84, 0.036, 0.036], [-1.16, 1.02, 0.03, 0.03]]).geometry(9), fur, SMOOTH);
  s.ball(0.1, tip, { at: [0, 1.1, -1.17], size: [0.85, 1.3, 0.85], ...SMOOTH });
}
function bear(s, { fur, face, inside, claw }) {
  const body = new Loft([[-0.74, 0.72, 0.02, 0.02], [-0.66, 0.72, 0.32, 0.32], [-0.38, 0.74, 0.46, 0.45], [0, 0.74, 0.47, 0.45], [0.34, 0.8, 0.41, 0.43], [0.55, 0.92, 0.26, 0.28], [0.63, 0.98, 0.02, 0.02]]);
  skin(s, body, null, { color: fur });
  legs(s, { x: 0.25, front: 0.33, back: -0.42, hip: 0.44, r: 0.17, foot: 0.165, color: fur, hoof: claw, high: 0.08 });
  const head = new Loft([[0.34, 1.2, 0.02, 0.02], [0.4, 1.2, 0.27, 0.26], [0.6, 1.2, 0.38, 0.35], [0.79, 1.15, 0.31, 0.29], [0.93, 1.07, 0.18, 0.16], [1.03, 1.05, 0.14, 0.12], [1.07, 1.05, 0.02, 0.02]]);
  s.part(1);
  skin(s, head, (x, y, z, out) => out.lerp(color.set(face), THREE.MathUtils.smoothstep(z, 0.86, 0.94)), { color: fur });
  nose(s, [0, 1.11, 1.055], [0.065, 0.048, 0.04], '#2e2524');
  cheeks(s, head, 0.66, -18, 0.08, '#dd9a80');
  eyes(s, head, 0.63, 24, 0.056);
  ears(s, [0.25, 1.43, 0.56], { long: 0.22, wide: 0.13, thick: 0.07, turn: [0, 0.1, -0.55], color: fur, inside });
  s.part(6, [0, 0.84, -0.7]).ball(0.1, fur, { at: [0, 0.86, -0.74], ...SMOOTH });
}

// ── Who lives in the wild ───────────────────────────────────────────────

function squirrel(s, { fur, belly }) {
  const body = new Loft([[-0.2, 0.2, 0.02, 0.02], [-0.18, 0.22, 0.14, 0.12], [-0.08, 0.34, 0.2, 0.19], [0.03, 0.5, 0.16, 0.16], [0.08, 0.62, 0.02, 0.02]]);
  skin(s, body, (x, y, z, out) => out.lerp(color.set(belly), THREE.MathUtils.smoothstep(z - Math.abs(x) * 0.8, 0.02, 0.09)), { color: fur });
  both((side) => {
    s.part(side > 0 ? 4 : 5, [side * 0.14, 0.2, -0.02]).ball(0.12, fur, { at: [side * 0.15, 0.16, 0], size: [0.6, 1, 1.1], ...SMOOTH });
    s.ball(0.06, fur, { at: [side * 0.15, 0.04, 0.12], size: [0.8, 0.6, 2], ...SMOOTH });
    s.part(side > 0 ? 2 : 3, [side * 0.1, 0.48, 0.08]).limb([side * 0.11, 0.46, 0.06], [side * 0.05, 0.36, 0.2], 0.045, 0.036, fur, { sides: 7, smooth: true });
  });
  s.part(1).ball(0.07, '#a86a34', { at: [0, 0.36, 0.25], size: [1, 1.1, 1], ...SMOOTH }); // its nut
  const head = new Loft([[-0.08, 0.72, 0.02, 0.02], [-0.04, 0.72, 0.14, 0.14], [0.08, 0.73, 0.2, 0.19], [0.22, 0.7, 0.14, 0.13], [0.3, 0.67, 0.06, 0.06], [0.32, 0.67, 0.02, 0.02]]);
  skin(s, head, coat({ belly, low: 0.6, soft: 0.05 }), { color: fur });
  nose(s, [0, 0.69, 0.32], [0.026, 0.022, 0.02], '#4a2c26');
  eyes(s, head, 0.6, 20, 0.046);
  ears(s, [0.1, 0.86, 0.06], { long: 0.2, wide: 0.055, thick: 0.04, turn: [0, 0, -0.16], color: fur, inside: belly });
  s.part(6, [0, 0.2, -0.16]);
  skin(s, new Loft([[-0.16, 0.16, 0.05, 0.05], [-0.34, 0.2, 0.12, 0.1], [-0.44, 0.44, 0.17, 0.15], [-0.36, 0.72, 0.18, 0.15], [-0.34, 0.92, 0.14, 0.12], [-0.46, 1.04, 0.02, 0.02]]), null, { color: fur });
}
function deer(s, { fur, belly, horn }) {
  const spots = [];
  for (let i = 0; i < 9; i++) both((side) => spots.push([side * 0.25, 1.06 + (i % 3) * 0.07 - 0.02, -0.5 + i * 0.1, 0.03]));
  const body = new Loft([[-0.68, 0.98, 0.02, 0.02], [-0.61, 0.98, 0.2, 0.2], [-0.34, 0.96, 0.29, 0.28], [0.02, 0.94, 0.29, 0.28], [0.3, 1.02, 0.24, 0.26], [0.44, 1.24, 0.15, 0.16], [0.5, 1.46, 0.12, 0.12], [0.52, 1.56, 0.02, 0.02]]);
  skin(s, body, coat({ belly, low: 0.78, soft: 0.07, spots, spot: belly }), { color: fur, sides: 22 });
  legs(s, { x: 0.16, front: 0.28, back: -0.44, hip: 0.74, r: 0.08, foot: 0.06, color: fur, hoof: '#5a4238', high: 0.08 });
  const head = new Loft([[0.34, 1.6, 0.02, 0.02], [0.39, 1.6, 0.16, 0.15], [0.53, 1.6, 0.22, 0.21], [0.69, 1.55, 0.17, 0.16], [0.84, 1.49, 0.1, 0.09], [0.92, 1.48, 0.07, 0.065], [0.94, 1.48, 0.02, 0.02]]);
  s.part(1);
  skin(s, head, coat({ belly, low: 1.44, soft: 0.05 }), { color: fur });
  nose(s, [0, 1.51, 0.935], [0.042, 0.034, 0.03], '#3a2a28');
  cheeks(s, head, 0.62, -16, 0.055, '#eab196');
  eyes(s, head, 0.6, 22, 0.05);
  ears(s, [0.17, 1.72, 0.48], { long: 0.34, wide: 0.09, thick: 0.045, turn: [0, 0.2, -1.05], color: fur, inside: belly });
  s.part(1);
  both((side) => {
    s.limb([side * 0.08, 1.77, 0.5], [side * 0.2, 2.08, 0.44], 0.035, 0.026, horn, { sides: 6, smooth: true });
    s.limb([side * 0.2, 2.07, 0.44], [side * 0.15, 2.32, 0.54], 0.027, 0.014, horn, { sides: 6, smooth: true });
    s.limb([side * 0.17, 2, 0.45], [side * 0.34, 2.16, 0.54], 0.024, 0.013, horn, { sides: 6, smooth: true });
  });
  s.part(6, [0, 1.06, -0.64]).ball(0.08, belly, { at: [0, 1.07, -0.7], size: [0.7, 1.2, 0.8], ...SMOOTH, detail: 2 });
}

/** Everybody: how they are drawn, how big, where the head turns [x, y, z], and how high the legs are. */
const PIG = { skin: '#f6aca4', belly: '#fccfc3', snout: '#ee8b88', hoof: '#a8685f', blush: '#f38f8e' };
export const KINDS = {
  pig: { draw: pig, paint: PIG, neck: [0, 0.8, 0.5], hip: 0.3 },
  spotted: {
    draw: pig, neck: [0, 0.8, 0.5], hip: 0.3, paint: {
      skin: '#f7d8be', belly: '#fde9d8', snout: '#eb9a90', hoof: '#6f5048', blush: '#f2a596', spot: '#5b4745',
      spots: [[-0.3, 0.86, -0.3, 0.24], [0.36, 0.76, 0.08, 0.2], [-0.08, 1, 0.2, 0.15], [0.2, 0.72, -0.62, 0.17]], head: [[0.3, 1.13, 0.74, 0.19]],
    },
  },
  rabbit: { draw: rabbit, paint: { fur: '#c79b76', belly: '#fbeedd', inside: '#f0b9a8' }, neck: [0, 0.64, 0.2], hip: 0.16, size: 0.95 },
  hen: { draw: hen, paint: { feather: '#fdf3e2', wing: '#f5e2c6', tail: '#e6c9a2' }, neck: [0, 0.96, 0.34], hip: 0.22, size: 0.95 },
  rooster: { draw: hen, paint: { feather: '#c8743c', wing: '#9a4f34', tail: '#2f6a5c', comb: 1.35 }, neck: [0, 0.96, 0.34], hip: 0.22, size: 1.05 },
  chick: { draw: chick, paint: { feather: '#fbd75e', wing: '#f0bf45' }, neck: [0, 0.56, 0.08], hip: 0.14, size: 0.9 },
  duck: { draw: duck, paint: { feather: '#fbf7ee', wing: '#efe6d4', tail: '#ddd2bd' }, neck: [0, 0.88, 0.34], hip: 0.18 },
  duckling: { draw: chick, paint: { feather: '#f9dc74', wing: '#e6bd4e', bill: '#ec9440', web: true }, neck: [0, 0.56, 0.08], hip: 0.14, size: 0.9 },
  cow: {
    draw: cow, neck: [0, 1.16, 0.56], hip: 0.46, size: 0.95, paint: {
      coat: '#fbf5ea', belly: '#fff9f0', muzzle: '#f0b3a6', horn: '#ead9b8', hoof: '#5a4c4a', spot: '#45393b',
      spots: [[0.36, 1, -0.44, 0.28], [-0.36, 0.96, -0.06, 0.3], [0.3, 1, 0.36, 0.2], [0, 1.1, -0.8, 0.2]], face: [[0.24, 1.42, 0.7, 0.22]],
    },
  },
  brown: {
    draw: cow, neck: [0, 1.16, 0.56], hip: 0.46, size: 0.95,
    paint: { coat: '#b56f42', belly: '#d69a68', muzzle: '#f1cfae', horn: '#f0e2c6', horns: 1.5, hoof: '#4d3a32', fringe: '#8f4f2d' },
  },
  goat: { draw: goat, paint: { coat: '#f4e9d8', belly: '#fffaf0', face: '#cfa983', horn: '#a58e74', hoof: '#5c4a42', beard: '#fffaf0' }, neck: [0, 1.06, 0.44], hip: 0.4 },
  sheep: { draw: sheep, paint: { wool: '#fbf4e6', face: '#e5c6ac', leg: '#d8b69c', blush: '#eea898' }, neck: [0, 0.96, 0.42], hip: 0.34 },
  dark: { draw: sheep, paint: { wool: '#6a5148', face: '#3f3132', leg: '#3f3132', blush: '#9a6a62' }, neck: [0, 0.96, 0.42], hip: 0.34 },
  goose: { draw: duck, paint: { feather: '#f4f1ea', wing: '#b3aca4', tail: '#8b857f', neck: 0.34, bill: '#ee8e3c' }, neck: [0, 1.2, 0.35], hip: 0.18, size: 1.06 },
  gosling: { draw: chick, paint: { feather: '#e9d98a', wing: '#b9ab66', bill: '#8a7468', web: true }, neck: [0, 0.56, 0.08], hip: 0.14, size: 0.98 },
  fox: { draw: fox, paint: { fur: '#e8823a', white: '#fdf1e2', sock: '#5a3a32', tip: '#fdf1e2' }, neck: [0, 0.94, 0.3], hip: 0.32, size: 1.08 },
  arctic: { draw: fox, paint: { fur: '#eef3fa', white: '#ffffff', sock: '#c3cede', tip: '#ffffff', inside: '#e5c3c8', ear: 0.8, bushy: 1.15 }, neck: [0, 0.94, 0.3], hip: 0.32, size: 1.02 },
  mink: { draw: fox, paint: { fur: '#5e4238', white: '#8a6552', sock: '#3f2d28', tip: '#3f2d28', inside: '#a97c6a', long: 1.25, low: 0.2, ear: 0.42, bushy: 0.62 }, neck: [0, 0.74, 0.36], hip: 0.16, size: 0.95 },
  elephant: { draw: elephant, paint: { hide: '#a9b0c4', inside: '#dcaab0', tusk: '#fff6e4' }, neck: [0, 1.24, 0.56], hip: 0.44, size: 1.1 },
  lion: { draw: lion, paint: { fur: '#e9b566', belly: '#fbe7c4', mane: '#b5652f', tip: '#8f4c28' }, neck: [0, 1.04, 0.46], hip: 0.4, size: 1.04 },
  bear: { draw: bear, paint: { fur: '#8c5f42', face: '#d3a77c', inside: '#c48f70', claw: '#5f3f2e' }, neck: [0, 1.04, 0.5], hip: 0.36, size: 1.06 },
  squirrel: { draw: squirrel, paint: { fur: '#c9652f', belly: '#fbe6cc' }, neck: [0, 0.62, 0.06], hip: 0.1 },
  deer: { draw: deer, paint: { fur: '#c08a58', belly: '#f7e6cd', horn: '#8a6a50' }, neck: [0, 1.5, 0.5], hip: 0.6, size: 1.05 },
};
/** How big a young one is, compared with who is grown up. */
export const YOUNG = { pig: 0.62, spotted: 0.62, rabbit: 0.66, cow: 0.62, brown: 0.62, goat: 0.64, sheep: 0.64, dark: 0.64, fox: 0.64, arctic: 0.66, mink: 0.7, elephant: 0.56, lion: 0.6, bear: 0.58 };
/** How big they are drawn. */
export const sizeOf = (kind, young = false) => (KINDS[kind].size ?? 1) * (young ? YOUNG[kind] ?? 1 : 1);

/** How high the head is there, seen from above. What is higher than `most` does not count: that is a horn, or a comb. */
function onHead({ position, part }, x, z, most) {
  let high = -Infinity;
  for (let i = 0; i < part.length; i += 3) {
    if (part[i] !== 1) continue;
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = position.slice(i * 3, i * 3 + 9), flat = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (!flat) continue;
    const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / flat, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / flat;
    const own = u * ay + v * by + (1 - u - v) * cy;
    if (u >= 0 && v >= 0 && u + v <= 1 && own <= most) high = Math.max(high, own);
  }
  return high;
}
/** Between wide horns it is smaller, and on wool it may lie high. */
const WREATH = { brown: { wide: 0.25, most: 1.2 }, sheep: { most: Infinity }, dark: { most: Infinity } };
/**
 * Flowers for who got all of them in the sanctuary. They lie on the head, as far to the front as they can without
 * hanging over the eyes, so you also see them when somebody looks at you.
 */
function wreath(s, { wide, most = 1.35 } = {}) {
  const { data } = s, { position, part } = data;
  const all = (own, k) => part.flatMap((one, i) => (one === own ? [position[i * 3 + k]] : []));
  const r = wide ?? Math.max(...all(1, 0)) * 0.7, big = 0.045 + r * 0.19, eyes = Math.max(...all(9, 1)), [back, front] = [Math.min(...all(1, 2)), Math.max(...all(1, 2))];
  const highAt = (x, z) => onHead(data, x, z, eyes + r * most);
  // From the back of the head to the front, as long as the first flowers are above the eyes.
  let z = back + r, top = highAt(0, z);
  for (let to = z; to < front; to += 0.02) {
    if ([0.25, 0.5, 0.75].every((a) => highAt(Math.cos(a * Math.PI) * r, to + Math.sin(a * Math.PI) * r) > eyes + big * 0.6)) [z, top] = [to, highAt(0, to)];
  }
  s.part(12, [0, top, z]);
  for (let i = 0; i < 9; i++) {
    const on = (angle) => {
      const x = Math.cos(angle) * r, out = z + Math.sin(angle) * r, high = highAt(x, out);
      return [x, high > -Infinity ? high : top - r * 0.6, out];
    };
    const a = ((i + 0.25) / 9) * Math.PI * 2, [x, y, out] = on(a);
    s.ball(big * 0.95, '#78ad4c', { at: on(a + 0.35), size: [1, 0.6, 1], detail: 0 });
    s.ball(big, ['#fffaf0', '#f59ab4', '#ffd35a'][i % 3], { at: [x, y + big * 0.3, out], size: [1.05, 0.8, 1.05], detail: 1, vary: 0.1 });
    s.ball(big * 0.42, i % 3 === 2 ? '#fff6dc' : '#f6c02f', { at: [x * 1.05, y + big * 0.9, out + Math.sin(a) * big * 0.25], detail: 0 });
  }
}

const made = new Map();
/** The model of a kind. Everybody shares it. @param {string} kind @param {boolean} [rough] with fewer faces, for far away */
export function beast(kind, rough = false) {
  const name = rough ? `${kind}, rough` : kind;
  if (!made.has(name)) {
    let tall = 0;
    Loft.rough = rough;
    const geometry = model((s) => {
      KINDS[kind].draw(s, KINDS[kind].paint);
      tall = s.data.position.reduce((high, v, i) => (i % 3 === 1 ? Math.max(high, v) : high), 0);
      wreath(s, WREATH[kind]);
    }, { rough });
    Loft.rough = false;
    geometry.userData.tall = tall; // without the wreath
    made.set(name, geometry);
  }
  return made.get(name);
}

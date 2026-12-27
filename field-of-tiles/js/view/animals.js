/**
 * Every animal in the game, described with a few numbers and colours.
 *
 * A species is one line in SPECIES: a body plan plus what makes it special.
 * To add one, copy a line, change it, and use the same id in config/content.js.
 */
import * as THREE from 'three';
import { Shape } from './shapes.js';

const DARK = '#2c2826';

// ── Body plans ──────────────────────────────────────────────────────────

function head(s, p, [x, y, z]) {
  const h = p.head ?? 0.18;
  const [long, thick] = p.snout ?? [0.12, 0.09];
  const face = p.face ?? p.color;
  s.ball(h, face, { at: [x, y, z], size: [0.95, 0.95, 1.05] });
  if (p.cheeks) for (const k of [-1, 1]) s.ball(h * 0.55, p.cheeks, { at: [x + k * h * 0.55, y - h * 0.28, z + h * 0.42] });
  if (p.eyePatch) for (const k of [-1, 1]) s.ball(h * 0.36, p.eyePatch, { at: [x + k * h * 0.46, y + h * 0.12, z + h * 0.68], size: [0.9, 1.2, 0.7] });
  const tip = [x, y - h * 0.32 - long * (p.snoutDrop ?? 0.25), z + h * 0.6 + long];
  s.limb([x, y - h * 0.18, z + h * 0.4], tip, thick * 1.25, thick, p.snoutColor ?? face);
  s.ball(thick * 0.98, p.snoutColor ?? face, { at: tip });
  s.ball(thick * (p.noseSize ?? 0.5), p.nose ?? DARK, { at: [x, tip[1] + thick * 0.35, tip[2] + thick * 0.75] });
  for (const k of [-1, 1]) {
    s.ball(h * 0.17, p.eye ?? DARK, { at: [x + k * h * 0.5, y + h * 0.18, z + h * 0.86] });
    ear(s, p, k, [x, y, z], h);
    horn(s, p, k, [x, y, z], h, tip);
  }
  if (p.trunk) {
    const c = p.color;
    s.limb([x, y - h * 0.1, z + h * 0.9], [x, y - h * 1.3, z + h * 1.45], h * 0.34, h * 0.24, c).limb([x, y - h * 1.3, z + h * 1.45], [x, 0.16, z + h * 1.35], h * 0.24, h * 0.15, c)
      .limb([x, 0.18, z + h * 1.34], [x, 0.12, z + h * 1.75], h * 0.15, h * 0.13, c);
  }
  return tip;
}

function ear(s, p, k, [x, y, z], h) {
  const [type, size = 0.1, color = p.face ?? p.color, inner] = p.ears ?? ['none'];
  if (type === 'point') {
    s.cone(size * 0.5, size * 1.5, color, { at: [x + k * h * 0.55, y + h * 0.55, z - h * 0.05], turn: [0, 0, k * -0.25], size: [1, 1, 0.55], sides: 5 });
    if (inner) s.cone(size * 0.32, size * 1.05, inner, { at: [x + k * h * 0.55, y + h * 0.62, z + size * 0.1], turn: [0, 0, k * -0.25], size: [1, 1, 0.5], sides: 5 });
  } else if (type === 'round') s.ball(size, color, { at: [x + k * h * 0.72, y + h * 0.72, z], size: [1, 1, 0.5] });
  else if (type === 'leaf') s.cone(size * 0.42, size * 1.5, color, { at: [x + k * h * 0.6, y + h * 0.35, z - h * 0.15], turn: [0, 0, k * -1.25], size: [1, 1, 0.5], sides: 5 });
  else if (type === 'long') s.limb([x + k * h * 0.4, y + h * 0.6, z - h * 0.1], [x + k * h * 0.6, y + h * 0.6 + size * 3, z - h * 0.35], size * 0.45, size * 0.3, color, { sides: 5 });
  else if (type === 'flop') s.ball(size, color, { at: [x + k * h * 0.95, y + h * 0.1, z], size: [0.35, 1.2, 0.8] });
  else if (type === 'big') s.ball(size, color, { at: [x + k * (h * 0.8 + size * 0.55), y + h * 0.1, z - h * 0.35], size: [0.9, 1.1, 0.16], turn: [0, k * 0.45, 0] });
}

function horn(s, p, k, [x, y, z], h, tip) {
  const [type, size = 0.3, color = '#5f5348'] = p.horns ?? ['none'];
  const base = [x + k * h * 0.42, y + h * 0.75, z - h * 0.1];
  const path = (points, r) => points.reduce((from, step, i) => {
    const to = [from[0] + k * step[0] * size, from[1] + step[1] * size, from[2] + step[2] * size];
    s.limb(from, to, r * (1 - i / points.length), r * (1 - (i + 1) / points.length) + 0.006, color, { sides: 5 });
    return to;
  }, base);
  if (type === 'straight') path([[0.12, 1, -0.55]], 0.035);
  else if (type === 'curved') path([[0.1, 0.45, 0.05], [0.12, 0.4, -0.35], [0.05, 0.05, -0.5]], 0.055);
  else if (type === 'side') path([[0.6, 0.15, 0], [0.15, 0.55, 0.05]], 0.05);
  else if (type === 'stub') path([[0.05, 0.4, 0]], 0.03);
  else if (type === 'antler') {
    path([[0.3, 0.5, -0.25], [0.1, 0.5, 0.1]], 0.03);
    path([[0.2, 0.3, -0.12], [0.02, 0.25, 0.35]], 0.024);
    path([[0.3, 0.5, -0.25], [0.35, 0.22, -0.1]], 0.024);
  } else if (type === 'tusk') s.limb([x + k * h * 0.4, tip[1] + h * 0.15, tip[2] - h * 0.1], [x + k * h * 0.5, tip[1] - size * 0.55, tip[2] + size * 0.75], 0.035, 0.012, '#f3ecd9', { sides: 5 });
  else if (type === 'boar') s.limb([x + k * h * 0.4, tip[1], tip[2] - 0.05], [x + k * h * 0.6, tip[1] + size, tip[2] + 0.02], 0.02, 0.008, '#f3ecd9', { sides: 4 });
  else if (type === 'nose' && k === 1) {
    s.cone(0.06, size, '#8b8378', { at: [x, tip[1] + 0.05, tip[2] - 0.02], turn: [0.25, 0, 0] });
    if (p.horns[3]) s.cone(0.05, size * 0.55, '#8b8378', { at: [x, tip[1] + 0.12, tip[2] - 0.16], turn: [0.15, 0, 0] });
  } else if (type === 'walrus') s.limb([x + k * 0.07, tip[1], tip[2]], [x + k * 0.09, tip[1] - size, tip[2] + 0.03], 0.03, 0.012, '#f7f1e2', { sides: 5 });
}

function tail(s, p, [x, y, z]) {
  const [type, size = 0.4, color = p.color, tip = color] = p.tail ?? ['none'];
  if (type === 'long') s.limb([x, y, z], [x, y - size * 0.35, z - size * 0.6], 0.035, 0.032, color).limb([x, y - size * 0.35, z - size * 0.6], [x, y - size * 0.1, z - size], 0.032, 0.03, color).ball(0.045, tip, { at: [x, y - size * 0.08, z - size] });
  else if (type === 'thin') s.limb([x, y, z], [x, y - size, z - 0.12], 0.02, 0.014, color).ball(0.05, tip, { at: [x, y - size, z - 0.12], size: [0.8, 1.5, 0.8] });
  else if (type === 'bushy') s.limb([x, y, z], [x, y - size * 0.15, z - size * 0.5], 0.05, size * 0.2, color).ball(size * 0.23, color, { at: [x, y - size * 0.14, z - size * 0.62], size: [0.9, 0.9, 1.6] }).ball(size * 0.15, tip, { at: [x, y - size * 0.1, z - size * 0.98], size: [0.9, 0.9, 1.5] });
  else if (type === 'ring') for (let i = 0; i < 5; i++) s.ball(0.085, i % 2 ? tip : color, { at: [x, y - 0.03 * i + 0.012 * i * i, z - size * (i + 0.5) * 0.2], size: [1, 1, 1.2] });
  else if (type === 'stub') s.ball(size, color, { at: [x, y, z - size * 0.4], size: [0.8, 1, 0.9] });
  else if (type === 'flat') s.ball(size, color, { at: [x, 0.07, z - size * 0.85], size: [0.55, 0.13, 1] });
  else if (type === 'curl') s.add(new THREE.TorusGeometry(0.05, 0.016, 4, 9, 5), color, { at: [x, y + 0.03, z - 0.05], turn: [0, 0.6, 0] });
  else if (type === 'heavy') s.limb([x, y, z], [x, 0.09, z - size * 0.6], 0.13, 0.07, color).limb([x, 0.09, z - size * 0.6], [x, 0.04, z - size], 0.07, 0.025, color);
}

/** Radius of an egg-shaped body at position z. */
const girth = (z, half) => Math.sqrt(Math.max(0, 1 - (z / half) ** 2));

function markings(s, p, y, r, half) {
  if (p.stripes) {
    for (let i = 0; i < 6; i++) {
      const z = (-0.68 + i * 0.27) * half, g = girth(z, half) * 1.03;
      s.add(new THREE.CylinderGeometry(g, g, 0.045, 12, 1, true), p.stripes, { at: [0, y, z], turn: [Math.PI / 2, 0, 0], size: [r * (p.wide ?? 1), 1, r] });
    }
  }
  if (p.spots) {
    for (let i = 0; i < 22; i++) {
      const z = (-0.75 + ((i * 0.7549) % 1) * 1.45) * half, a = -0.5 + ((i * 0.5698) % 1) * (Math.PI + 1), g = girth(z, half) * r * 0.97;
      s.ball(p.spotSize ?? 0.045, p.spots, { detail: 0, at: [Math.cos(a) * g * (p.wide ?? 1), y + Math.sin(a) * g, z] });
    }
  }
  for (const [x, dy, z, size, color] of p.patches ?? []) s.ball(size, color, { at: [x * r, y + dy * r, z * half], size: [1, 1, 1.15] });
}

/** Four legs: cats, dogs, deer, cattle, bears, elephants, rodents ... */
function quad(s, p) {
  const len = p.len ?? 0.95, r = p.r ?? 0.24, leg = p.leg ?? 0.42, legR = p.legR ?? 0.06, wide = p.wide ?? 0.92;
  const y = leg + r * 0.7, half = len / 2;
  s.ball(1, p.color, { at: [0, y, 0], size: [r * wide, r, half], detail: 2, vary: 0.06 });
  if (p.belly) s.ball(1, p.belly, { at: [0, y - r * 0.17, 0.02], size: [r * wide * 0.93, r * 0.88, half * 0.92], detail: 2 });
  s.ball(r * 0.86, p.color, { at: [0, y + r * 0.05, half * 0.5], size: [wide, 1, 0.9] });
  s.ball(r * 0.84, p.color, { at: [0, y + r * 0.02, -half * 0.55], size: [wide, 1, 0.9] });
  if (p.hump) s.ball(r * p.hump, p.humpColor ?? p.color, { at: [0, y + r * 0.62, p.humpAt ?? half * 0.38], size: [0.75, 1, 1] });
  if (p.saddle) s.ball(1, p.saddle, { at: [0, y + r * 0.03, -half * 0.25], size: [r * wide * 1.04, r * 1.04, half * 0.7], detail: 2 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const top = [x * r * wide * 0.62, y - r * 0.2, z * half * 0.62], foot = [x * r * wide * 0.66, 0.02, z * half * 0.66];
    s.limb(top, foot, legR * 1.45, legR, (z > 0 ? p.frontLegs : null) ?? p.legs ?? p.color, { sides: 6 });
    s.box(legR * 2.1, 0.07, legR * 2.6, p.feet ?? p.legs ?? p.color, { at: [foot[0], 0, foot[2] + legR * 0.3] });
    if (p.legs && p.thigh !== false) s.limb(top, [foot[0], leg * 0.5, foot[2]], legR * 1.6, legR * 1.2, p.color, { sides: 6 });
  }
  markings(s, p, y, r, half);
  const neck = p.neck ?? 0.22, up = p.neckUp ?? 0.8;
  const from = [0, y + r * 0.3, half * 0.62], to = [0, from[1] + Math.sin(up) * neck, from[2] + Math.cos(up) * neck];
  s.limb(from, to, r * (p.neckR ?? 0.62), (p.head ?? 0.18) * 0.75, p.color, { sides: 7 });
  if (p.neckSpots) for (let i = 0; i < 10; i++) s.ball(0.05, p.neckSpots, { detail: 0, at: [(i % 2 ? 1 : -1) * 0.075, from[1] + (to[1] - from[1]) * (i / 10), from[2] + (to[2] - from[2]) * (i / 10) + ((i % 3) - 1) * 0.045] });
  if (p.neckStripes) for (let i = 1; i < 5; i++) s.limb([0, from[1] + (to[1] - from[1]) * (i / 5) - 0.02, from[2] + (to[2] - from[2]) * (i / 5) - 0.02], [0, from[1] + (to[1] - from[1]) * (i / 5) + 0.02, from[2] + (to[2] - from[2]) * (i / 5) + 0.02], r * 0.6 - i * 0.012, r * 0.6 - i * 0.012, p.neckStripes);
  if (p.mane) {
    if (p.maneStyle === 'ruff') s.ball(p.head * 1.55, p.mane, { at: [0, to[1] - 0.02, to[2] - 0.08], size: [1, 1.08, 0.72], vary: 0.12 }).ball(p.head * 1.1, p.mane, { at: [0, to[1] - p.head, to[2] - 0.02], size: [1, 1, 0.8], vary: 0.12 });
    else for (let i = 0; i < 6; i++) s.box(0.045, 0.15, 0.1, p.mane, { at: [0, from[1] + (to[1] - from[1]) * (i / 5) + 0.09, from[2] + (to[2] - from[2]) * (i / 5) - 0.09], turn: [-0.5, 0, 0] });
  }
  if (p.beard) s.cone(0.07, 0.2, p.beard, { at: [0, to[1] - p.head * 0.7, to[2] + p.head * 0.9], turn: [Math.PI, 0, 0] });
  head(s, p, to);
  tail(s, p, [0, y + r * (p.tailUp ?? 0.35), -half * 0.93]);
  if (p.quills) for (let i = 0; i < 64; i++) {
    const z = (-0.85 + ((i * 0.7549) % 1) * 1.45) * half, a = 0.1 + ((i * 0.5698) % 1) * (Math.PI - 0.2), g = girth(z, half) * r * 0.9;
    s.cone(p.quillSize ?? 0.028, p.quillLength ?? 0.15, i % 3 ? p.quills : p.quillTip ?? p.quills, { at: [Math.cos(a) * g * wide, y + Math.sin(a) * g, z], turn: [-0.45, 0, Math.PI / -2 + a], sides: 4 });
  }
  if (p.scales) for (let row = 0; row < 7; row++) for (let k = -2; k <= 2; k++) {
    const z = (0.75 - row * 0.27) * half, a = Math.PI / 2 + k * 0.5, g = girth(z, half) * r;
    s.cone(0.085, 0.16, p.scales, { at: [Math.cos(a) * g, y + Math.sin(a) * g * 0.96, z], turn: [-1.9, 0, 0], size: [1, 1, 0.35], sides: 4, vary: 0.14 });
  }
}

function bird(s, p) {
  const r = p.r ?? 0.22, leg = p.leg ?? 0.2, y = leg + r * 0.85;
  const wing = p.wing ?? p.color, legs = p.legs ?? '#d99a3a';
  s.ball(r, p.color, { at: [0, y, 0], size: [0.85, 0.95, 1.3], turn: [-0.35, 0, 0], detail: 2, vary: 0.05 });
  if (p.belly) s.ball(r * 0.86, p.belly, { at: [0, y - r * 0.06, r * 0.28], size: [0.85, 1, 1.05], detail: 2 });
  for (const k of [-1, 1]) {
    s.ball(r, wing, { at: [k * r * 0.76, y + r * 0.08, -r * 0.18], size: [0.22, 0.66, 1.18], turn: [-0.5, k * 0.12, 0], vary: 0.1 });
    if (p.wingTip) s.ball(r * 0.6, p.wingTip, { at: [k * r * 0.72, y - r * 0.2, -r * 0.95], size: [0.25, 0.5, 1.1], turn: [-0.5, k * 0.12, 0] });
    s.limb([k * r * 0.35, y - r * 0.6, 0.01], [k * r * 0.38, 0.02, 0.02], 0.022, 0.018, legs, { sides: 5 });
    s.box(0.09, 0.025, 0.14, legs, { at: [k * r * 0.38, 0, 0.05] });
  }
  const neck = p.neck ?? 0.06, h = p.head ?? r * 0.6;
  const from = [0, y + r * 0.45, r * 0.72], to = [0, from[1] + neck + h * 0.6, from[2] + neck * 0.3 + h * 0.2];
  s.limb(from, to, p.neckR ?? r * 0.5, h * 0.7, p.neckColor ?? p.color, { sides: 7 });
  const face = p.face ?? p.color;
  s.ball(h, face, { at: to, detail: 2, vary: 0.04 });
  if (p.disc) for (const k of [-1, 1]) s.ball(h * 0.55, p.disc, { at: [k * h * 0.4, to[1] + h * 0.05, to[2] + h * 0.62], size: [1, 1.1, 0.5] });
  const big = p.bigEyes ? 0.3 : 0.17;
  for (const k of [-1, 1]) {
    if (p.eye) s.ball(h * big, p.eye, { at: [k * h * (p.bigEyes ? 0.4 : 0.72), to[1] + h * 0.18, to[2] + h * (p.bigEyes ? 0.88 : 0.58)] });
    s.ball(h * big * 0.72, '#1e1b1a', { at: [k * h * (p.bigEyes ? 0.4 : 0.76), to[1] + h * 0.18, to[2] + h * (p.bigEyes ? 1.02 : 0.66)] });
    if (p.tufts) s.cone(h * 0.2, h * 0.75, p.tufts, { at: [k * h * 0.6, to[1] + h * 0.6, to[2]], turn: [0, 0, k * -0.4], sides: 4 });
  }
  const [type, size = 0.12, color = '#e2a63c', extra = DARK] = p.beak ?? ['small'];
  const b = [0, to[1] - h * 0.05, to[2] + h * 0.85];
  if (type === 'small') s.cone(size * 0.42, size, color, { at: b, turn: [1.7, 0, 0], sides: 5 });
  else if (type === 'long') s.cone(size * 0.12, size, color, { at: b, turn: [1.65, 0, 0], sides: 5 });
  else if (type === 'hook') s.ball(size * 0.5, color, { at: b, size: [0.7, 0.9, 1.2] }).cone(size * 0.3, size * 0.75, color, { at: [0, b[1] - 0.005, b[2] + size * 0.38], turn: [2.5, 0, 0], sides: 5 });
  else if (type === 'huge') s.ball(size * 0.5, color, { at: [0, b[1], b[2] + size * 0.35], size: [0.45, 0.62, 1.35] }).ball(size * 0.22, extra, { at: [0, b[1] - size * 0.08, b[2] + size * 0.95], size: [0.6, 0.8, 0.9] });
  if (p.casque) s.ball(h * 0.55, p.casque, { at: [0, to[1] + h * 0.95, to[2] + h * 0.35], size: [0.4, 0.8, 1.25] });
  if (p.comb) s.box(0.03, h * 0.6, h * 1.1, p.comb, { at: [0, to[1] + h * 0.8, to[2]] }).ball(h * 0.26, p.comb, { at: [0, to[1] - h * 0.65, to[2] + h * 0.8], size: [0.6, 1.2, 0.7] });
  if (p.crest) for (let i = 0; i < 4; i++) s.cone(h * 0.22, h * 1.3, p.crest, { at: [0, to[1] + h * 0.6, to[2] - h * 0.2 - i * 0.02], turn: [-0.15 - i * 0.32, 0, 0], size: [0.6, 1, 1], sides: 4 });
  if (p.cap) s.ball(h * 0.7, p.cap, { at: [0, to[1] + h * 0.45, to[2] + h * 0.05], size: [0.9, 0.55, 0.9] });
  if (p.collar) s.ball(h * 1.0, p.collar, { at: [0, from[1] + neck * 0.35, from[2] + 0.01], size: [1, 0.45, 1] });
  const [shape, long = 0.3, tone = wing, tip = tone] = p.tail ?? ['short', 0.22];
  const t = [0, y - r * 0.05, -r * 1.05];
  if (shape === 'short') s.box(r * 0.8, 0.04, long, tone, { at: [0, t[1] - 0.02, t[2] - long * 0.35], turn: [-0.3, 0, 0] });
  else if (shape === 'long') for (const k of [-1, 0, 1]) s.box(0.055, 0.03, long, k ? tone : tip, { at: [k * 0.05, t[1] - long * 0.28, t[2] - long * 0.38], turn: [-0.62, k * 0.08, 0] });
  else if (shape === 'fan') for (let i = 0; i < 13; i++) {
    const a = -1.25 + (i * 2.5) / 12, x = Math.sin(a), up = Math.cos(a);
    s.limb([0, t[1], t[2] + 0.05], [x * long, t[1] + up * long, t[2] - 0.12], 0.02, 0.05, tone, { sides: 4 }).ball(0.062, tip, { at: [x * long, t[1] + up * long, t[2] - 0.1], size: [1, 1, 0.4] }).ball(0.03, '#1f3f9a', { at: [x * long, t[1] + up * long, t[2] - 0.07], size: [1, 1, 0.5] });
  }
}

/** Sits upright: monkeys, apes, koala, sloth. */
function ape(s, p) {
  const r = p.r ?? 0.24, y = r * 1.05, h = p.head ?? 0.2, arm = p.arm ?? 0.5;
  s.ball(r, p.color, { at: [0, y, 0], size: [0.95, 1.2, 0.85], detail: 2, vary: 0.07 });
  if (p.belly) s.ball(r * 0.8, p.belly, { at: [0, y - 0.01, r * 0.2], size: [0.9, 1.15, 0.85], detail: 2 });
  const n = [0, y + r * 1.15 + h * 0.6, 0.05];
  s.ball(h, p.color, { at: n, detail: 2, vary: 0.05 });
  s.ball(h * 0.76, p.face, { at: [0, n[1] - h * 0.08, n[2] + h * 0.38], size: [0.95, 1, 0.82] });
  if (p.cheeks) for (const k of [-1, 1]) s.ball(h * 0.5, p.cheeks, { at: [k * h * 0.85, n[1] - h * 0.1, n[2] + h * 0.1], size: [0.6, 1.3, 0.8] });
  s.ball(h * 0.42, p.muzzle ?? p.face, { at: [0, n[1] - h * 0.34, n[2] + h * 0.88], size: [1.15, 0.8, 0.8] }).ball(h * (p.noseSize ?? 0.13), p.nose ?? DARK, { at: [0, n[1] - h * 0.18, n[2] + h * 1.18], size: [1, p.noseSize ? 1.4 : 1, 0.8] });
  for (const k of [-1, 1]) {
    if (p.eyePatch) s.ball(h * 0.26, p.eyePatch, { at: [k * h * 0.4, n[1] + h * 0.06, n[2] + h * 0.92], size: [1.4, 0.8, 0.5] });
    s.ball(h * 0.13, DARK, { at: [k * h * 0.36, n[1] + h * 0.08, n[2] + h * 1.02] });
    s.ball(p.ear ?? h * 0.32, p.earColor ?? p.face, { at: [k * h * 0.98, n[1] + h * (p.earUp ?? 0.05), n[2]], size: [0.6, 1, 0.5] });
    const hand = [k * (r * 0.9 + arm * 0.18), 0.06, r * 0.75];
    s.limb([k * r * 0.8, y + r * 0.75, 0.02], [k * (r + arm * 0.3), y * 0.72, r * 0.35], r * 0.32, r * 0.26, p.arms ?? p.color).limb([k * (r + arm * 0.3), y * 0.72, r * 0.35], hand, r * 0.26, r * 0.2, p.arms ?? p.color).ball(r * 0.24, p.hands ?? p.face, { at: hand });
    s.limb([k * r * 0.5, y * 0.5, 0.05], [k * r * 0.95, y * 0.62, r * 1.05], r * 0.36, r * 0.26, p.color).limb([k * r * 0.95, y * 0.62, r * 1.05], [k * r * 0.72, 0.05, r * 1.2], r * 0.24, r * 0.18, p.color).box(r * 0.42, 0.06, r * 0.75, p.hands ?? p.face, { at: [k * r * 0.72, 0, r * 1.4] });
  }
  tail(s, p, [0, y * 0.4, -r * 0.7]);
}

/** Stands on its hind legs: kangaroo and meerkat. */
function upright(s, p) {
  const h = p.tall ?? 0.9, r = p.r ?? 0.2;
  s.ball(r, p.color, { at: [0, h * 0.38, -0.03], size: [0.95, 1.15, 1], detail: 2 }).limb([0, h * 0.4, 0], [0, h * 0.8, 0.09], r * 0.85, r * 0.42, p.color);
  s.ball(r * 0.78, p.belly, { at: [0, h * 0.42, 0.06], size: [0.85, 1.5, 0.85], detail: 2 });
  for (const k of [-1, 1]) {
    s.limb([k * r * 0.62, h * 0.32, 0], [k * r * 0.8, h * 0.13, 0.13], r * 0.46, r * 0.26, p.color).box(r * 0.42, 0.06, r * 1.7, p.feet ?? p.color, { at: [k * r * 0.8, 0, 0.12] }).limb([k * r * 0.8, h * 0.14, 0.12], [k * r * 0.8, 0.04, 0.02], r * 0.24, r * 0.2, p.color);
    s.limb([k * r * 0.55, h * 0.66, 0.08], [k * r * 0.5, h * 0.5, 0.24], r * 0.2, r * 0.14, p.color).ball(r * 0.16, p.hands ?? p.color, { at: [k * r * 0.5, h * 0.48, 0.26] });
  }
  head(s, p, [0, h * 0.9, 0.12]);
  tail(s, p, [0, h * 0.25, -r * 0.8]);
}

function tortoise(s, p) {
  s.ball(0.36, p.shell, { at: [0, 0.2, 0], size: [0.92, 0.72, 1.1], vary: 0.14 }).tube(0.36, 0.33, 0.08, p.rim, { at: [0, 0.13, 0], size: [0.95, 1, 1.12], sides: 10 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.tube(0.08, 0.09, 0.17, p.color, { at: [x * 0.24, 0, z * 0.24], sides: 6 });
  s.limb([0, 0.18, 0.32], [0, 0.3, 0.52], 0.075, 0.065, p.color);
  head(s, { ...p, head: 0.1, snout: [0.04, 0.05] }, [0, 0.33, 0.55]);
  s.cone(0.04, 0.14, p.color, { at: [0, 0.13, -0.38], turn: [-1.8, 0, 0] });
}

function lizard(s, p) {
  s.ball(1, p.color, { at: [0, 0.2, 0], size: [0.17, 0.15, 0.42], detail: 2, vary: 0.1 });
  s.limb([0, 0.2, -0.32], [0, 0.08, -0.78], 0.1, 0.05, p.color).limb([0, 0.08, -0.78], [0.12, 0.04, -1.2], 0.05, 0.012, p.stripes ?? p.color);
  for (const x of [-1, 1]) for (const z of [-0.24, 0.26]) s.limb([x * 0.12, 0.18, z], [x * 0.3, 0.17, z + 0.04], 0.05, 0.04, p.color).limb([x * 0.3, 0.17, z + 0.04], [x * 0.33, 0.02, z + 0.1], 0.04, 0.03, p.color);
  for (let i = 0; i < 10; i++) s.cone(0.03, 0.13 - Math.abs(i - 3) * 0.008, p.spikes, { at: [0, 0.31 - Math.abs(i - 3) * 0.018, 0.3 - i * 0.085], turn: [-0.35, 0, 0], size: [0.5, 1, 1], sides: 4 });
  s.limb([0, 0.22, 0.34], [0, 0.3, 0.5], 0.1, 0.09, p.color);
  head(s, { ...p, head: 0.12, snout: [0.08, 0.075] }, [0, 0.31, 0.53]);
  s.ball(0.07, p.throat, { at: [0, 0.2, 0.55], size: [0.5, 1.2, 0.9] });
}

function walrus(s, p) {
  s.ball(1, p.color, { at: [0, 0.34, -0.1], size: [0.4, 0.36, 0.72], detail: 2, vary: 0.07 }).limb([0, 0.42, 0.3], [0, 0.72, 0.52], 0.3, 0.22, p.color);
  for (const k of [-1, 1]) s.box(0.34, 0.06, 0.24, p.fins, { at: [k * 0.42, 0, 0.26], turn: [0, k * -0.5, 0] }).box(0.2, 0.06, 0.3, p.fins, { at: [k * 0.14, 0, -0.86], turn: [0, k * 0.3, 0] });
  head(s, p, [0, 0.8, 0.56]);
}

// ── Families: shared proportions ────────────────────────────────────────

const plan = (draw, defaults) => (own) => ({ draw, ...defaults, ...own });
const bigCat = plan(quad, { len: 1.15, r: 0.25, leg: 0.42, legR: 0.08, head: 0.21, neck: 0.18, neckUp: 0.55, snout: [0.09, 0.1], ears: ['round', 0.075], tail: ['long', 0.7], nose: '#8f5a50' });
const smallCat = plan(quad, { len: 0.75, r: 0.17, leg: 0.32, legR: 0.045, head: 0.17, neck: 0.12, neckUp: 0.7, snout: [0.04, 0.07], ears: ['point', 0.13], tail: ['long', 0.55], size: 0.8 });
const dog = plan(quad, { len: 0.92, r: 0.2, leg: 0.42, legR: 0.055, head: 0.18, neck: 0.22, neckUp: 0.8, snout: [0.17, 0.075], ears: ['point', 0.16], tail: ['bushy', 0.5] });
const fox = plan(quad, { len: 0.8, r: 0.165, leg: 0.32, legR: 0.04, head: 0.165, neck: 0.16, neckUp: 0.7, snout: [0.15, 0.055], ears: ['point', 0.19], tail: ['bushy', 0.62], size: 0.85 });
const bear = plan(quad, { len: 1.12, r: 0.36, leg: 0.34, legR: 0.12, head: 0.25, neck: 0.14, neckUp: 0.35, neckR: 0.75, snout: [0.13, 0.105], ears: ['round', 0.085], tail: ['stub', 0.07], size: 1.05 });
const deer = plan(quad, { len: 0.9, r: 0.2, leg: 0.58, legR: 0.038, head: 0.14, neck: 0.4, neckUp: 1.05, snout: [0.15, 0.065], ears: ['leaf', 0.15], tail: ['stub', 0.06], feet: '#4a3a30' });
const cattle = plan(quad, { len: 1.2, r: 0.33, leg: 0.42, legR: 0.075, head: 0.2, neck: 0.2, neckUp: 0.6, snout: [0.16, 0.12], ears: ['leaf', 0.14], tail: ['thin', 0.45], feet: '#4a3f38' });
const elephant = plan(quad, { len: 1.3, r: 0.46, leg: 0.52, legR: 0.14, wide: 0.88, head: 0.33, neck: 0.12, neckUp: 0.7, snout: [0.06, 0.12], noseSize: 0.01, trunk: true, tail: ['thin', 0.45], horns: ['tusk', 0.38], size: 1.3 });
const rhino = plan(quad, { len: 1.35, r: 0.38, leg: 0.34, legR: 0.12, head: 0.24, neck: 0.18, neckUp: 0.15, neckR: 0.75, snout: [0.24, 0.13], snoutDrop: 0.4, ears: ['point', 0.13], tail: ['thin', 0.3], noseSize: 0.01, size: 1.15 });
const tapir = plan(quad, { len: 1.05, r: 0.3, leg: 0.34, legR: 0.075, head: 0.19, neck: 0.18, neckUp: 0.5, snout: [0.2, 0.065], snoutDrop: 0.6, ears: ['round', 0.07], tail: ['stub', 0.05] });
const rodent = plan(quad, { len: 0.72, r: 0.23, leg: 0.12, legR: 0.045, head: 0.17, neck: 0.08, neckUp: 0.6, snout: [0.08, 0.075], ears: ['round', 0.05], tail: ['stub', 0.05], size: 0.8 });
const weasel = plan(quad, { len: 0.8, r: 0.135, leg: 0.17, legR: 0.04, head: 0.13, neck: 0.16, neckUp: 0.7, snout: [0.07, 0.05], ears: ['round', 0.055], tail: ['bushy', 0.42], size: 0.8 });
const hare = plan(quad, { len: 0.58, r: 0.18, leg: 0.16, legR: 0.042, head: 0.14, neck: 0.1, neckUp: 0.95, snout: [0.04, 0.06], ears: ['long', 0.11], tail: ['stub', 0.07, '#ffffff'], size: 0.75 });
const eagle = plan(bird, { r: 0.24, leg: 0.17, beak: ['hook', 0.12, '#f0b63c'], legs: '#e8b13c', eye: '#f3d36a', size: 0.95 });
const owl = plan(bird, { r: 0.25, leg: 0.1, head: 0.2, neck: 0.0, beak: ['small', 0.07, '#4c4640'], bigEyes: true, eye: '#f0a02a', tail: ['short', 0.18], size: 0.9 });
const monkey = plan(ape, { r: 0.21, head: 0.17, arm: 0.36, face: '#e2a192', size: 0.8 });
const TIGER = { stripes: '#2b2523', belly: '#fbf1e2', cheeks: '#fbf1e2', tail: ['long', 0.7, '#e88a35', '#2b2523'] };

// ── Species ─────────────────────────────────────────────────────────────

export const SPECIES = {
  // Sub-Saharan Africa
  zebra: cattle({ color: '#f5f1ea', stripes: '#2a2727', neckStripes: '#2a2727', mane: '#2a2727', len: 1.1, r: 0.27, leg: 0.52, neck: 0.36, neckUp: 0.9, head: 0.16, snout: [0.2, 0.08], snoutColor: '#3a3533', ears: ['point', 0.14], tail: ['thin', 0.42, '#f5f1ea', '#2a2727'] }),
  wildebeest: cattle({ color: '#6d6460', mane: '#2f2b2a', horns: ['side', 0.24], leg: 0.5, r: 0.29, neckUp: 0.45, snoutColor: '#3a3432', face: '#4d4643', beard: '#3a3432', tail: ['thin', 0.5, '#4d4643', '#2f2b2a'], hump: 0.5 }),
  meerkat: { draw: upright, color: '#c9a878', belly: '#ecdcbc', tall: 0.72, r: 0.13, head: 0.115, snout: [0.08, 0.04], eyePatch: '#4a3a2e', ears: ['round', 0.035, '#4a3a2e'], tail: ['heavy', 0.42], size: 0.8 },
  elephant: elephant({ color: '#8f8b8c', ears: ['big', 0.36] }),
  giraffe: deer({ color: '#e9bd72', spots: '#a2622e', spotSize: 0.07, neckSpots: '#a2622e', len: 0.95, r: 0.25, leg: 0.85, legR: 0.05, neck: 1.05, neckUp: 1.2, neckR: 0.5, horns: ['stub', 0.32, '#6b4a30'], tail: ['thin', 0.45, '#e9bd72', '#5a3c26'], snoutColor: '#d9aa62', size: 1.15 }),
  hippo: rhino({ color: '#8d7580', belly: '#c39a9c', r: 0.42, leg: 0.24, snout: [0.2, 0.19], snoutDrop: 0.15, snoutColor: '#a78690', ears: ['round', 0.06], noseSize: 0.18, tail: ['stub', 0.05] }),
  lion: bigCat({ color: '#d9a556', belly: '#ecd3a0', mane: '#8f5626', maneStyle: 'ruff', tail: ['thin', 0.5, '#d9a556', '#8f5626'], cheeks: '#f0dcb4' }),
  cheetah: bigCat({ color: '#e8bc6a', belly: '#f7ead0', spots: '#2f2925', spotSize: 0.03, r: 0.2, leg: 0.5, legR: 0.055, head: 0.165, tail: ['long', 0.75, '#e8bc6a', '#2f2925'] }),
  rhino: rhino({ color: '#77716e', horns: ['nose', 0.4, null, true] }),
  // North Africa & Middle East
  fennec: fox({ color: '#eed4a6', belly: '#fbf3e2', ears: ['point', 0.32, '#eed4a6', '#e8b09a'], tail: ['bushy', 0.5, '#eed4a6', '#5a4636'], len: 0.62, size: 0.72, feet: '#fbf3e2' }),
  camel: cattle({ color: '#d3a868', r: 0.3, leg: 0.72, legR: 0.065, neck: 0.6, neckUp: 0.95, neckR: 0.5, head: 0.16, snout: [0.18, 0.09], hump: 0.75, humpAt: -0.03, ears: ['round', 0.05], feet: '#b58c54', tail: ['thin', 0.4], size: 1.15 }),
  oryx: deer({ color: '#f6f1e6', legs: '#5b4334', thigh: true, face: '#f6f1e6', snoutColor: '#5b4334', horns: ['straight', 0.72, '#3b3431'], tail: ['thin', 0.4, '#f6f1e6', '#3b3431'], r: 0.24 }),
  ibex: deer({ color: '#b98f63', belly: '#e6d3b4', horns: ['curved', 0.62, '#6b5a49'], beard: '#5d4735', leg: 0.44, legR: 0.045, r: 0.24, neck: 0.28 }),
  arabianleopard: bigCat({ color: '#ecc27c', belly: '#faf0dc', spots: '#3a2f28', tail: ['long', 0.8, '#ecc27c', '#3a2f28'], len: 1.05 }),
  // Europe
  redfox: fox({ color: '#d9702c', belly: '#fbf3e6', cheeks: '#fbf3e6', legs: '#4a332a', ears: ['point', 0.19, '#4a332a'], tail: ['bushy', 0.66, '#d9702c', '#ffffff'] }),
  hedgehog: rodent({ color: '#b08d68', quills: '#6f553f', quillTip: '#e6d3b3', face: '#d9bb92', len: 0.62, r: 0.22, leg: 0.07, snout: [0.13, 0.04], size: 0.7 }),
  roedeer: deer({ color: '#b5713a', belly: '#e5c79c', horns: ['stub', 0.42, '#6b5340'], tail: ['stub', 0.07, '#ffffff'] }),
  boar: cattle({ color: '#5f4f45', mane: '#3b312b', r: 0.3, leg: 0.28, legR: 0.055, len: 1.05, neckUp: 0.1, neckR: 0.85, head: 0.2, snout: [0.24, 0.075], snoutColor: '#7a675b', nose: '#a5847a', noseSize: 0.8, horns: ['boar', 0.09], ears: ['point', 0.14], tail: ['thin', 0.22] }),
  eagleowl: owl({ color: '#a47a4c', belly: '#d3ac74', wing: '#7d5a38', disc: '#caa06a', tufts: '#5b4029' }),
  lynx: smallCat({ color: '#c9a27a', belly: '#f3e6d2', spots: '#7a5a40', spotSize: 0.025, cheeks: '#f3e6d2', ears: ['point', 0.19, '#3a2f29'], tail: ['stub', 0.07, '#3a2f29'], len: 0.85, r: 0.2, leg: 0.42, legR: 0.065, size: 0.95 }),
  brownbear: bear({ color: '#7d5233', snoutColor: '#a97c55', legs: '#5f3d26' }),
  wolf: dog({ color: '#8d9095', belly: '#dfdedb', cheeks: '#e9e7e2', legs: '#b9b7b2', tail: ['bushy', 0.55, '#8d9095', '#4d4f54'], size: 1.05 }),
  // Siberia & Northern Asia
  sable: weasel({ color: '#5b3f2d', belly: '#c08a4c', tail: ['bushy', 0.45, '#3d2a1f'] }),
  arctichare: hare({ color: '#fbfaf7', ears: ['long', 0.13, '#e9e7e2'] }),
  reindeer: deer({ color: '#8a705b', belly: '#d9cdbf', mane: '#efe6d8', horns: ['antler', 0.62, '#7a624c'], r: 0.26, leg: 0.48, legR: 0.05, neck: 0.32, neckUp: 0.7 }),
  steppeeagle: eagle({ color: '#6b4a32', wing: '#4f3625', face: '#7d5a3e' }),
  siberiantiger: bigCat({ ...TIGER, color: '#eda04e', tail: ['long', 0.75, '#eda04e', '#2b2523'], r: 0.29, size: 1.1 }),
  snowleopard: bigCat({ color: '#dcdad6', belly: '#fbfaf7', spots: '#5a5653', tail: ['bushy', 0.8, '#dcdad6', '#5a5653'] }),
  // East Asia
  macaque: monkey({ color: '#b8a48c', face: '#e58f84', belly: '#d8c9b4', tail: ['stub', 0.05] }),
  tanuki: fox({ color: '#a0866a', belly: '#5b483b', legs: '#43352c', cheeks: '#e8dcc8', eyePatch: '#43352c', r: 0.22, leg: 0.24, ears: ['round', 0.07, '#43352c'], tail: ['bushy', 0.5, '#8a7058', '#43352c'] }),
  moonbear: bear({ color: '#38332f', snoutColor: '#a88a68', patches: [[0, -0.15, 0.86, 0.14, '#f3ead2']], r: 0.33 }),
  crane: { draw: bird, color: '#fbfaf7', r: 0.24, leg: 0.62, neck: 0.42, neckR: 0.05, neckColor: '#2e2b2b', head: 0.09, cap: '#d8322c', beak: ['long', 0.26, '#8a8a72'], legs: '#4a4644', tail: ['short', 0.26, '#2e2b2b'] },
  panda: bear({ color: '#fbf8f2', legs: '#2d2a2a', thigh: false, eyePatch: '#2d2a2a', ears: ['round', 0.095, '#2d2a2a'], patches: [[0, 0.02, 0.52, 0.35, '#2d2a2a']], head: 0.28 }),
  redpanda: fox({ color: '#c0562c', belly: '#3b2a24', legs: '#3b2a24', cheeks: '#fdf3e4', snoutColor: '#fdf3e4', ears: ['round', 0.085, '#fdf3e4'], r: 0.2, leg: 0.22, snout: [0.06, 0.06], tail: ['ring', 0.62, '#c0562c', '#e9a878'] }),
  // South Asia
  peacock: { draw: bird, color: '#1f55b8', belly: '#1c6fc4', wing: '#a88f62', r: 0.21, leg: 0.24, neck: 0.24, neckR: 0.07, head: 0.085, crest: '#2f9a8a', beak: ['small', 0.08, '#cfc3a2'], legs: '#8a7a62', tail: ['fan', 0.78, '#2f8f5e', '#e0b34a'] },
  rhesus: monkey({ color: '#b7986a', face: '#e8aa94', belly: '#e0cda8', tail: ['long', 0.3] }),
  slothbear: bear({ color: '#2f2a27', snoutColor: '#c9bba4', snout: [0.22, 0.09], patches: [[0, -0.12, 0.88, 0.12, '#f0e2bf']], mane: '#24201e', maneStyle: 'ruff', head: 0.21, r: 0.32 }),
  asianelephant: elephant({ color: '#a0979a', ears: ['big', 0.23, '#b59d9e'], horns: ['tusk', 0.24], size: 1.2 }),
  bengaltiger: bigCat({ ...TIGER, color: '#e88a35' }),
  indianrhino: rhino({ color: '#938b88', horns: ['nose', 0.24], hump: 0.4, patches: [[0, 0.06, 0.35, 0.37, '#857d7a'], [0, 0.04, -0.45, 0.36, '#857d7a']] }),
  // Southeast Asia
  pangolin: rodent({ color: '#a98a63', scales: '#8a6a45', len: 0.85, r: 0.2, leg: 0.1, head: 0.11, snout: [0.14, 0.035], tail: ['heavy', 0.62, '#8a6a45'] }),
  gibbon: { draw: ape, color: '#c9a878', face: '#3b322c', muzzle: '#3b322c', cheeks: '#f6efe0', r: 0.19, head: 0.16, arm: 0.72, size: 0.85 },
  malayantapir: tapir({ color: '#2f2c2d', saddle: '#f4f1ea', ears: ['round', 0.07, '#2f2c2d'] }),
  hornbill: { draw: bird, color: '#2b2a2c', belly: '#f4efe2', wing: '#2b2a2c', wingTip: '#f0d67a', r: 0.23, face: '#f0d67a', neckColor: '#f0d67a', beak: ['huge', 0.3, '#f2c14e', '#e8862e'], casque: '#e8862e', tail: ['short', 0.4, '#f4efe2'], legs: '#5a5652' },
  orangutan: { draw: ape, color: '#c4622a', face: '#5b443a', muzzle: '#8a6a58', cheeks: '#4a3730', r: 0.29, head: 0.2, arm: 0.68, hands: '#4a3730', size: 1.0 },
  sumatrantiger: bigCat({ ...TIGER, color: '#dd7728', tail: ['long', 0.7, '#dd7728', '#2b2523'], len: 1.05, head: 0.2 }),
  // Australia & Oceania
  kangaroo: { draw: upright, color: '#bf7a48', belly: '#ecd2ae', tall: 1.2, r: 0.23, head: 0.145, snout: [0.14, 0.06], ears: ['long', 0.09], tail: ['heavy', 0.95], hands: '#5a3c2a', feet: '#5a3c2a' },
  wombat: rodent({ color: '#8d7560', r: 0.28, leg: 0.13, legR: 0.07, len: 0.85, head: 0.21, snout: [0.08, 0.11], ears: ['round', 0.055], size: 0.9 }),
  cockatoo: { draw: bird, color: '#fdfcf8', r: 0.2, leg: 0.12, crest: '#f5d54a', beak: ['hook', 0.11, '#3b3836'], legs: '#5c5856', size: 0.85 },
  koala: { draw: ape, color: '#a3a2a5', belly: '#eceae6', face: '#b3b1b3', muzzle: '#b3b1b3', nose: '#2f2b2c', noseSize: 0.26, ear: 0.115, earColor: '#d8d5d2', earUp: 0.6, r: 0.22, head: 0.2, arm: 0.3, hands: '#5d5a5b', size: 0.85 },
  echidna: rodent({ color: '#5b463a', quills: '#d9b979', quillTip: '#3b2f28', quillLength: 0.2, face: '#5b463a', len: 0.7, r: 0.23, leg: 0.08, head: 0.1, snout: [0.24, 0.025], ears: ['none'], size: 0.78 }),
  platypus: rodent({ color: '#6b4c38', belly: '#b18f6c', len: 0.8, r: 0.17, leg: 0.07, head: 0.13, snout: [0.2, 0.085], snoutColor: '#4a4542', noseSize: 0.01, ears: ['none'], tail: ['flat', 0.3, '#5a3f2e'], feet: '#4a4542', legR: 0.05 }),
  cassowary: { draw: bird, color: '#26242a', wing: '#1c1b1f', r: 0.34, leg: 0.56, neck: 0.42, neckR: 0.075, neckColor: '#2f7fd0', face: '#3a9ad8', head: 0.105, casque: '#a88a5c', beak: ['small', 0.13, '#4b4642'], collar: '#d8322c', legs: '#8a8576', tail: ['short', 0.2], size: 1.0 },
  // North America
  raccoon: fox({ color: '#8c8a88', belly: '#cfcac2', eyePatch: '#2c2a2a', cheeks: '#f2eee6', ears: ['round', 0.06], r: 0.21, leg: 0.24, tail: ['ring', 0.6, '#8c8a88', '#2c2a2a'] }),
  beaver: rodent({ color: '#74492c', belly: '#94673f', len: 0.78, r: 0.25, leg: 0.1, tail: ['flat', 0.36, '#3f3633'], feet: '#3f3633' }),
  whitetail: deer({ color: '#c08950', belly: '#fbf3e4', horns: ['antler', 0.46, '#a58a66'], tail: ['stub', 0.09, '#ffffff'] }),
  coyote: dog({ color: '#b79d79', belly: '#efe4d0', legs: '#c79a66', ears: ['point', 0.2], tail: ['bushy', 0.5, '#a88d6a', '#3b332d'], r: 0.18, size: 0.95 }),
  baldeagle: eagle({ color: '#4a3527', wing: '#3b2a1f', face: '#ffffff', neckColor: '#ffffff', tail: ['short', 0.3, '#ffffff'] }),
  grizzly: bear({ color: '#94683f', hump: 0.5, legs: '#5d3f28', snoutColor: '#c09a6c', size: 1.12 }),
  bison: cattle({ color: '#6b4a34', frontLegs: '#3b2a20', mane: '#3b2a20', maneStyle: 'ruff', hump: 0.95, humpColor: '#4a3426', head: 0.24, neckUp: 0.05, face: '#3b2a20', snoutColor: '#2f2320', beard: '#2f2320', horns: ['side', 0.16, '#d9cfba'], r: 0.36, leg: 0.36, size: 1.2 }),
  // Central America & Caribbean
  iguana: { draw: lizard, color: '#76b043', stripes: '#4a6e30', spikes: '#a9cf5a', throat: '#c5da6c' },
  toucan: { draw: bird, color: '#26252a', belly: '#f5dc4a', neckColor: '#f5dc4a', face: '#26252a', r: 0.2, leg: 0.14, beak: ['huge', 0.32, '#8ed04a', '#d8432c'], eye: '#7fd0e8', legs: '#6f9ac0', tail: ['short', 0.3], size: 0.85 },
  bairdtapir: tapir({ color: '#6b5245', cheeks: '#e6d9c6', ears: ['round', 0.075, '#f4ede0'] }),
  jaguarundi: smallCat({ color: '#6f5f55', len: 0.95, r: 0.155, ears: ['round', 0.055], tail: ['long', 0.75], size: 0.9 }),
  jaguar: bigCat({ color: '#e0a044', belly: '#fbf0d8', spots: '#2f2621', spotSize: 0.055, r: 0.28, head: 0.23, tail: ['long', 0.6, '#e0a044', '#2f2621'] }),
  quetzal: { draw: bird, color: '#16a06a', belly: '#d8302f', wing: '#0f8a5c', r: 0.18, leg: 0.12, head: 0.12, beak: ['small', 0.08, '#f2cf4a'], crest: '#3fc48a', tail: ['long', 1.05, '#16a06a', '#3fd0a0'], legs: '#8a7f6c', size: 0.9 },
  // South America
  capybara: rodent({ color: '#a8784a', len: 0.95, r: 0.27, leg: 0.24, legR: 0.055, head: 0.19, snout: [0.13, 0.12], noseSize: 0.35, neck: 0.14, neckUp: 0.8, tail: ['none'], size: 1.0 }),
  macaw: { draw: bird, color: '#dc2f2b', wing: '#f2c230', wingTip: '#2f6fd0', r: 0.19, leg: 0.12, head: 0.13, disc: '#fbf1e6', beak: ['hook', 0.13, '#efe6d2'], tail: ['long', 0.75, '#dc2f2b', '#2f6fd0'], legs: '#5a5450', size: 0.92 },
  sloth: { draw: ape, color: '#9a8a70', belly: '#b9aa8c', face: '#efe3c6', muzzle: '#efe3c6', eyePatch: '#4f4032', r: 0.24, head: 0.17, arm: 0.62, ear: 0.01, hands: '#e4d6b4', size: 0.88 },
  anteater: dog({ color: '#6d635b', len: 1.1, r: 0.24, leg: 0.32, legR: 0.075, head: 0.11, neck: 0.22, neckUp: 0.1, snout: [0.42, 0.04], snoutDrop: 0.2, frontLegs: '#e9e2d4', ears: ['round', 0.04], patches: [[0, -0.1, 0.72, 0.17, '#2c2826']], tail: ['bushy', 0.95, '#4f4740'], mane: '#4f4740' }),
  amazonjaguar: bigCat({ color: '#d58f33', belly: '#f7e6c4', spots: '#2a211c', spotSize: 0.058, r: 0.29, head: 0.24, tail: ['long', 0.6, '#d58f33', '#2a211c'] }),
  condor: eagle({ color: '#29272a', wing: '#1f1d20', wingTip: '#f3f0ea', collar: '#fbfaf6', face: '#b5605a', neckColor: '#b5605a', head: 0.115, beak: ['hook', 0.12, '#efe6d2'], comb: '#8f3f3c', r: 0.28, legs: '#8f8a84', size: 1.05 }),
  // Polar Regions
  arcticfox: fox({ color: '#fdfcfa', ears: ['point', 0.13], tail: ['bushy', 0.66], snout: [0.09, 0.055], r: 0.19 }),
  walrus: { draw: walrus, color: '#a8765a', fins: '#7d5442', head: 0.22, snout: [0.07, 0.17], snoutColor: '#d2a98a', noseSize: 0.3, horns: ['walrus', 0.42], size: 1.1 },
  caribou: deer({ color: '#75604f', belly: '#cbbdae', mane: '#f6f0e6', horns: ['antler', 0.7, '#8a7058'], r: 0.27, leg: 0.5, legR: 0.05, neck: 0.32, neckUp: 0.7 }),
  polarbear: bear({ color: '#fbf8ef', snoutColor: '#f1ebdc', neck: 0.24, len: 1.25, head: 0.23, size: 1.15 }),
  snowyowl: owl({ color: '#fdfcf9', belly: '#ffffff', wing: '#efece6', disc: '#ffffff', eye: '#f5cf3a' }),
  // Everywhere
  cat: smallCat({ color: '#e0954a', belly: '#fdf3e2', stripes: '#c0702c', ears: ['point', 0.15, '#e0954a', '#f0b8a8'] }),
  dog: dog({ color: '#d2a066', belly: '#fbf3e4', patches: [[0.35, 0.5, -0.2, 0.17, '#8a5a34']], ears: ['flop', 0.12, '#8a5a34'], tail: ['thin', -0.3, '#d2a066', '#fbf3e4'], size: 0.92 }),
  rabbit: hare({ color: '#b39372', belly: '#efe3d0', ears: ['long', 0.115, '#b39372'] }),
  sparrow: { draw: bird, color: '#b08a62', belly: '#ece2d0', wing: '#7f5a3a', face: '#94673f', r: 0.15, leg: 0.1, head: 0.11, beak: ['small', 0.07, '#5b5148'], size: 0.75 },
  mouse: rodent({ color: '#a59c96', belly: '#ede7e0', len: 0.5, r: 0.16, leg: 0.06, legR: 0.028, head: 0.13, snout: [0.08, 0.04], nose: '#e0918a', ears: ['round', 0.095, '#e2b8ae'], tail: ['long', 0.55, '#d8a79e'], size: 0.65 }),
  pigeon: { draw: bird, color: '#8f98a6', wing: '#a9b1bd', wingTip: '#4d5462', neckColor: '#4f8a78', face: '#6f7a8c', r: 0.18, leg: 0.12, head: 0.1, beak: ['small', 0.08, '#4b4844'], legs: '#d8665c', size: 0.78 },
  tortoise: { draw: tortoise, color: '#93a05c', shell: '#8a6b3a', rim: '#c2a35e', size: 0.95 },
  // Farmed animals
  chicken: { draw: bird, color: '#fdfaf3', wing: '#efe8da', r: 0.21, leg: 0.15, head: 0.115, neck: 0.1, comb: '#e0352f', beak: ['small', 0.09, '#f0b03a'], legs: '#f0b03a', tail: ['short', 0.2], size: 0.85 },
  pig: rodent({ color: '#f2b3ae', len: 0.95, r: 0.29, leg: 0.2, legR: 0.065, head: 0.21, neck: 0.1, neckUp: 0.4, snout: [0.12, 0.09], snoutColor: '#e8958f', nose: '#d97a76', noseSize: 0.8, ears: ['point', 0.14, '#e8958f'], tail: ['curl', 0.05, '#e8958f'], feet: '#b5746e', size: 1.0 }),
  cow: cattle({ color: '#fbf8f2', patches: [[0.55, 0.35, 0.3, 0.2, '#37302d'], [-0.6, 0.2, -0.35, 0.23, '#37302d'], [0.3, 0.55, -0.55, 0.17, '#37302d'], [-0.5, 0.4, 0.45, 0.14, '#37302d']], snoutColor: '#eab6ac', nose: '#d59288', horns: ['side', 0.12, '#e6dcc4'], ears: ['leaf', 0.14, '#37302d'], tail: ['thin', 0.45, '#fbf8f2', '#37302d'] }),
};

/** Add an animal to a shape that is being built. */
export function addAnimal(shape, id, { x = 0, y = 0, z = 0, spin = 0, size = 1 } = {}) {
  const p = SPECIES[id];
  if (!p) throw new Error(`No model for animal "${id}"`);
  const k = size * (p.size ?? 1);
  shape.frame = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spin), new THREE.Vector3(k, k, k));
  p.draw(shape, p);
  shape.frame = null;
  return shape;
}

const cache = new Map();
/** Geometry of one animal, facing +z. */
export function animalGeometry(id) {
  if (!cache.has(id)) cache.set(id, addAnimal(new Shape(), id).build());
  return cache.get(id);
}

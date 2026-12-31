/** Things that only show in menus: stars, and what you get for a trade. The keys are in config/content.js. */
import * as THREE from 'three';
import { Shape } from './shapes.js';

const GOLD = '#ffc62e', PLANK = '#c98d52', BEAM = '#a56b3a', PAPER = '#f7f4e9';

/** Something flat made thick, with round edges. */
function thick(s, outline, color) {
  const edge = { depth: 0.24, bevelThickness: 0.16, bevelSize: 0.13, bevelSegments: 2, curveSegments: 6 };
  s.add(new THREE.ExtrudeGeometry(outline, edge).translate(0, 1, -0.12), color, { vary: 0.03 });
}
/** Standing on its two feet. */
function star(s, color) {
  const outline = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.52 : 1;
    outline[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  thick(s, outline, color);
}

/** A box of planks with beams along its edges. */
function crate(s, w, h, d, at = [0, 0, 0]) {
  const [x, y, z] = at;
  s.box(w, h, d, PLANK, { at });
  for (const side of [-1, 1]) {
    for (const up of [0, h - 0.14]) {
      s.box(w + 0.1, 0.16, 0.1, BEAM, { at: [x, y + up, z + (side * d) / 2] })
        .box(0.1, 0.16, d + 0.1, BEAM, { at: [x + (side * w) / 2, y + up, z] });
    }
    for (const front of [-1, 1]) s.box(0.16, h, 0.16, BEAM, { at: [x + (side * w) / 2, y, z + (front * d) / 2] });
  }
  return s;
}

const THINGS = {
  SAMPLE(s) {
    s.box(1.5, 1, 1.5, '#7fd93b').box(1.66, 0.32, 1.66, '#93e750', { at: [0, 1, 0] });
    for (const turn of [0, Math.PI / 2]) s.box(0.3, 1.34, 1.7, GOLD, { turn: [0, turn, 0] });
    for (const side of [-1, 1]) {
      s.ball(0.34, GOLD, { at: [side * 0.36, 1.58, 0], size: [1.1, 0.72, 0.5], turn: [0, 0, side * 0.5] });
    }
    s.ball(0.17, '#ffe07a', { at: [0, 1.46, 0] });
  },
  CONVERT(s) {
    s.box(1.7, 1.15, 1.2, '#ff9a5c').box(1.84, 0.18, 1.34, '#ffb27f', { at: [0, 1.15, 0] })
      .box(0.95, 0.03, 0.16, '#7a3d18', { at: [0, 1.32, 0] })
      .box(0.74, 0.7, 0.05, PAPER, { at: [0, 1.18, 0], turn: [0.12, 0, 0.06] });
    for (const [long, turn] of [[0.36, 0.8], [0.7, -0.6]]) { // a tick
      s.box(0.14, long, 0.05, PAPER, { at: [-0.1, 0.28, 0.61], turn: [0, 0, turn] });
    }
  },
  /** The same as its icon: four points with hollow sides. */
  CREDIT(s) {
    const outline = new THREE.Shape().moveTo(0, 1);
    for (let i = 1; i <= 4; i++) {
      const a = (i / 2) * Math.PI, between = a - Math.PI / 4;
      outline.quadraticCurveTo(Math.sin(between) * 0.24, Math.cos(between) * 0.24, Math.sin(a), Math.cos(a));
    }
    thick(s, outline, '#b088ee');
  },
  BOX(s) {
    crate(s, 1.5, 1, 1.1);
    s.ball(0.3, '#6db3ff', { at: [-0.36, 1.08, 0.1] }).ball(0.26, '#ff9a5c', { at: [0.32, 1.06, 0.18] })
      .ball(0.3, '#6db3ff', { at: [0.06, 1.12, -0.18] });
  },
  CRATE(s) {
    crate(s, 1.3, 0.9, 1);
    crate(s, 1.3, 0.9, 1, [1.55, 0, 0.1]);
    crate(s, 1.3, 0.9, 1, [0.72, 0.96, 0]);
    for (const [x, y, z, color] of [
      [0.4, 1.96, 0.1, '#6db3ff'], [0.98, 1.98, 0.16, '#ff9a5c'], [0.74, 2.02, -0.16, '#6db3ff'],
    ]) s.ball(0.3, color, { at: [x, y, z] });
  },
  STAR(s) {
    star(s, GOLD);
  },
  NO_STAR(s) {
    star(s, '#59604c');
  },
};

export function thing(id) {
  const s = new Shape();
  THINGS[id](s);
  return s.build();
}

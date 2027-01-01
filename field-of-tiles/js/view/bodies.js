/**
 * Body plans for animals.js. Each draws `p`, the sizes and colours of a species, into the shape `s`. `p` also says
 * what it does: its head is `down` at the ground, it `lies` asleep, its eyes are `shut`, or it `yawns`.
 */
import * as THREE from 'three';

const DARK = '#2c2826', MOUTH = '#7d2f38', TONGUE = '#f09a94';
const SIDES = [-1, 1];

/** Evenly spread numbers from 0 to 1, for spots and quills. */
const spread = (i, step) => (i * step) % 1;
/** Radius of an egg-shaped body at z. */
const girth = (z, half) => Math.sqrt(Math.max(0, 1 - (z / half) ** 2));

// ── Parts of a head: on side k of a head at [x, y, z] with radius h ─────

const EARS = {
  point(s, [x, y, z], h, k, size, color, inner) {
    const turn = [0, 0, k * -0.25];
    const at = [x + k * h * 0.55, y + h * 0.55, z - h * 0.05];
    s.cone(size * 0.5, size * 1.5, color, { at, turn, size: [1, 1, 0.55], sides: 5 });
    if (!inner) return;
    const inside = [at[0], y + h * 0.62, z + size * 0.1];
    s.cone(size * 0.32, size * 1.05, inner, { at: inside, turn, size: [1, 1, 0.5], sides: 5 });
  },
  round(s, [x, y, z], h, k, size, color) {
    s.ball(size, color, { at: [x + k * h * 0.72, y + h * 0.72, z], size: [1, 1, 0.5] });
  },
  leaf(s, [x, y, z], h, k, size, color) {
    const at = [x + k * h * 0.6, y + h * 0.35, z - h * 0.15];
    s.cone(size * 0.42, size * 1.5, color, { at, turn: [0, 0, k * -1.25], size: [1, 1, 0.5], sides: 5 });
  },
  long(s, [x, y, z], h, k, size, color) {
    const from = [x + k * h * 0.4, y + h * 0.6, z - h * 0.1];
    const to = [x + k * h * 0.6, y + h * 0.6 + size * 3, z - h * 0.35];
    s.limb(from, to, size * 0.45, size * 0.3, color, { sides: 5 });
  },
  flop(s, [x, y, z], h, k, size, color) {
    s.ball(size, color, { at: [x + k * h * 0.95, y + h * 0.1, z], size: [0.35, 1.2, 0.8] });
  },
  big(s, [x, y, z], h, k, size, color) {
    const at = [x + k * (h * 0.8 + size * 0.55), y + h * 0.1, z - h * 0.35];
    s.ball(size, color, { at, size: [0.9, 1.1, 0.16], turn: [0, k * 0.45, 0] });
  },
};

/** Horns grow in steps [sideways, up, forward]. The first number is how thick they start. */
const HORNS = {
  straight: [[0.035, [0.12, 1, -0.55]]],
  curved: [[0.055, [0.1, 0.45, 0.05], [0.12, 0.4, -0.35], [0.05, 0.05, -0.5]]],
  side: [[0.05, [0.6, 0.15, 0], [0.15, 0.55, 0.05]]],
  stub: [[0.03, [0.05, 0.4, 0]]],
  antler: [
    [0.03, [0.3, 0.5, -0.25], [0.1, 0.5, 0.1]],
    [0.024, [0.2, 0.3, -0.12], [0.02, 0.25, 0.35]],
    [0.024, [0.3, 0.5, -0.25], [0.35, 0.22, -0.1]],
  ],
};

/** Horns and teeth at the tip of the snout. */
const TEETH = {
  tusk(s, x, tip, h, k, size) {
    const from = [x + k * h * 0.4, tip[1] + h * 0.15, tip[2] - h * 0.1];
    const to = [x + k * h * 0.5, tip[1] - size * 0.55, tip[2] + size * 0.75];
    s.limb(from, to, 0.035, 0.012, '#f3ecd9', { sides: 5 });
  },
  boar(s, x, tip, h, k, size) {
    const from = [x + k * h * 0.4, tip[1], tip[2] - 0.05];
    const to = [x + k * h * 0.6, tip[1] + size, tip[2] + 0.02];
    s.limb(from, to, 0.02, 0.008, '#f3ecd9', { sides: 4 });
  },
  walrus(s, x, tip, h, k, size) {
    s.limb([x + k * 0.07, ...tip.slice(1)], [x + k * 0.09, tip[1] - size, tip[2] + 0.03], 0.03, 0.012, '#f7f1e2', {
      sides: 5,
    });
  },
  /** One or two in the middle. */
  nose(s, x, tip, h, k, size, color, second) {
    if (k < 0) return;
    s.cone(0.06, size, '#8b8378', { at: [x, tip[1] + 0.05, tip[2] - 0.02], turn: [0.25, 0, 0] });
    if (second) s.cone(0.05, size * 0.55, '#8b8378', { at: [x, tip[1] + 0.12, tip[2] - 0.16], turn: [0.15, 0, 0] });
  },
};

function horns(s, p, [x, y, z], h, k, tip) {
  if (!p.horns) return;
  const [type, size = 0.3, color = '#5f5348', second] = p.horns;
  if (type in TEETH) TEETH[type](s, x, tip, h, k, size, color, second);
  for (const [thick, ...steps] of HORNS[type] ?? []) {
    let from = [x + k * h * 0.42, y + h * 0.75, z - h * 0.1];
    steps.forEach(([aside, up, front], i) => {
      const to = [from[0] + k * aside * size, from[1] + up * size, from[2] + front * size];
      const width = (n) => thick * (1 - n / steps.length);
      s.limb(from, to, width(i), width(i + 1) + 0.006, color, { sides: 5 });
      from = to;
    });
  }
}

function trunk(s, p, [x, y, z], h) {
  const bend = [x, p.lies ? 0.1 : y - h * 1.3, z + h * 1.45];
  s.limb([x, y - h * 0.1, z + h * 0.9], bend, h * 0.34, h * 0.24, p.color);
  if (p.lies) return s.limb(bend, [x, 0.07, z + h * 2.1], h * 0.24, h * 0.14, p.color);
  return s.limb(bend, [x, 0.16, z + h * 1.35], h * 0.24, h * 0.15, p.color)
    .limb([x, 0.18, z + h * 1.34], [x, 0.12, z + h * 1.75], h * 0.15, h * 0.13, p.color);
}

/** An eye, or only its line. */
const eye = (s, p, r, color, at) => s.ball(r, color, { at, size: p.shut ? [1.35, 0.3, 0.9] : 1 });

/** A wide open mouth. @param {number[]} from where the jaw begins @param {number[]} tip of the snout */
function yawn(s, [x, y, z], tip, thick, color) {
  const low = tip[1] - thick * 2.3, front = z + (tip[2] - z) * 0.72;
  s.limb([x, y, z], [x, low, front], thick, thick * 0.62, color)
    .ball(thick * 0.95, MOUTH, { at: [x, (tip[1] + low) / 2, front - thick * 0.25], size: [0.85, 1.15, 0.8] })
    .ball(thick * 0.6, TONGUE, { at: [x, low + thick * 0.55, front], size: [0.85, 0.45, 1.2] });
}

/** Down to the water, or back for a yawn. */
function head(s, p, at) {
  s.group({ turn: [p.down ? 0.55 : p.yawns ? -0.45 : 0, 0, 0], around: at }, () => face(s, p, at));
}

function face(s, p, [x, y, z]) {
  const h = p.head ?? 0.18;
  const [long, thick] = p.snout ?? [0.12, 0.09];
  const color = p.face ?? p.color, snout = p.snoutColor ?? color;
  s.ball(h, color, { at: [x, y, z], size: [0.95, 0.95, 1.05] });
  if (p.cheeks) {
    for (const k of SIDES) s.ball(h * 0.55, p.cheeks, { at: [x + k * h * 0.55, y - h * 0.28, z + h * 0.42] });
  }
  if (p.eyePatch) {
    for (const k of SIDES) {
      s.ball(h * 0.36, p.eyePatch, { at: [x + k * h * 0.46, y + h * 0.12, z + h * 0.68], size: [0.9, 1.2, 0.7] });
    }
  }
  const tip = [x, y - h * 0.32 - long * (p.snoutDrop ?? 0.25), z + h * 0.6 + long];
  s.limb([x, y - h * 0.18, z + h * 0.4], tip, thick * 1.25, thick, snout);
  s.ball(thick * 0.98, snout, { at: tip });
  s.ball(thick * (p.noseSize ?? 0.5), p.nose ?? DARK, { at: [x, tip[1] + thick * 0.35, tip[2] + thick * 0.75] });
  if (p.yawns) yawn(s, [x, y - h * 0.5, z + h * 0.35], tip, thick, snout);
  const [ears, size = 0.1, ear = color, inner] = p.ears ?? [];
  for (const k of SIDES) {
    eye(s, p, h * 0.17, p.eye ?? DARK, [x + k * h * 0.5, y + h * 0.18, z + h * 0.86]);
    EARS[ears]?.(s, [x, y, z], h, k, size, ear, inner);
    horns(s, p, [x, y, z], h, k, tip);
  }
  if (p.trunk) trunk(s, p, [x, y, z], h);
}

// ── Tails ───────────────────────────────────────────────────────────────

const TAILS = {
  long(s, [x, y, z], size, color, tip) {
    s.limb([x, y, z], [x, y - size * 0.35, z - size * 0.6], 0.035, 0.032, color)
      .limb([x, y - size * 0.35, z - size * 0.6], [x, y - size * 0.1, z - size], 0.032, 0.03, color)
      .ball(0.045, tip, { at: [x, y - size * 0.08, z - size] });
  },
  thin(s, [x, y, z], size, color, tip) {
    s.limb([x, y, z], [x, y - size, z - 0.12], 0.02, 0.014, color)
      .ball(0.05, tip, { at: [x, y - size, z - 0.12], size: [0.8, 1.5, 0.8] });
  },
  bushy(s, [x, y, z], size, color, tip) {
    s.limb([x, y, z], [x, y - size * 0.15, z - size * 0.5], 0.05, size * 0.2, color)
      .ball(size * 0.23, color, { at: [x, y - size * 0.14, z - size * 0.62], size: [0.9, 0.9, 1.6] })
      .ball(size * 0.15, tip, { at: [x, y - size * 0.1, z - size * 0.98], size: [0.9, 0.9, 1.5] });
  },
  ring(s, [x, y, z], size, color, tip) {
    for (let i = 0; i < 5; i++) {
      const at = [x, y - 0.03 * i + 0.012 * i * i, z - size * (i + 0.5) * 0.2];
      s.ball(0.085, i % 2 ? tip : color, { at, size: [1, 1, 1.2] });
    }
  },
  stub(s, [x, y, z], size, color) {
    s.ball(size, color, { at: [x, y, z - size * 0.4], size: [0.8, 1, 0.9] });
  },
  flat(s, [x, , z], size, color) {
    s.ball(size, color, { at: [x, 0.07, z - size * 0.85], size: [0.55, 0.13, 1] });
  },
  curl(s, [x, y, z], size, color) {
    s.add(new THREE.TorusGeometry(0.05, 0.016, 4, 9, 5), color, { at: [x, y + 0.03, z - 0.05], turn: [0, 0.6, 0] });
  },
  heavy(s, [x, y, z], size, color) {
    s.limb([x, y, z], [x, 0.09, z - size * 0.6], 0.13, 0.07, color)
      .limb([x, 0.09, z - size * 0.6], [x, 0.04, z - size], 0.07, 0.025, color);
  },
};

function tail(s, p, at) {
  const [type, size = 0.4, color = p.color, tip = color] = p.tail ?? [];
  TAILS[type]?.(s, at, size, color, tip);
}

// ── Four legs: cats, dogs, deer, cattle, bears, elephants, rodents ──────

function markings(s, p, y, r, half) {
  const wide = p.wide ?? 1;
  if (p.stripes) {
    for (let i = 0; i < 6; i++) {
      const z = (-0.68 + i * 0.27) * half, g = girth(z, half) * 1.03;
      const band = new THREE.CylinderGeometry(g, g, 0.045, 12, 1, true);
      s.add(band, p.stripes, { at: [0, y, z], turn: [Math.PI / 2, 0, 0], size: [r * wide, 1, r] });
    }
  }
  if (p.spots) {
    for (let i = 0; i < 22; i++) {
      const z = (-0.75 + spread(i, 0.7549) * 1.45) * half, g = girth(z, half) * r * 0.97;
      const a = -0.5 + spread(i, 0.5698) * (Math.PI + 1);
      s.ball(p.spotSize ?? 0.045, p.spots, { detail: 0, at: [Math.cos(a) * g * wide, y + Math.sin(a) * g, z] });
    }
  }
  for (const [x, dy, z, size, color] of p.patches ?? []) {
    s.ball(size, color, { at: [x * r, y + dy * r, z * half], size: [1, 1, 1.15] });
  }
}

/** `from` and `to` are the ends of the neck. */
function neckMarkings(s, p, from, to, r) {
  const along = (part) => from.map((v, i) => v + (to[i] - v) * part);
  if (p.neckSpots) {
    for (let i = 0; i < 10; i++) {
      const [, y, z] = along(i / 10);
      s.ball(0.05, p.neckSpots, { detail: 0, at: [(i % 2 ? 1 : -1) * 0.075, y, z + ((i % 3) - 1) * 0.045] });
    }
  }
  if (p.neckStripes) {
    for (let i = 1; i < 5; i++) {
      const [, y, z] = along(i / 5), wide = r * 0.6 - i * 0.012;
      s.limb([0, y - 0.02, z - 0.02], [0, y + 0.02, z + 0.02], wide, wide, p.neckStripes);
    }
  }
  if (p.mane && p.maneStyle === 'ruff') {
    s.ball(p.head * 1.55, p.mane, { at: [0, to[1] - 0.02, to[2] - 0.08], size: [1, 1.08, 0.72], vary: 0.12 })
      .ball(p.head * 1.1, p.mane, { at: [0, to[1] - p.head, to[2] - 0.02], size: [1, 1, 0.8], vary: 0.12 });
  } else if (p.mane) {
    for (let i = 0; i < 6; i++) {
      const [, y, z] = along(i / 5);
      s.box(0.045, 0.15, 0.1, p.mane, { at: [0, y + 0.09, z - 0.09], turn: [-0.5, 0, 0] });
    }
  }
  if (p.beard) {
    s.cone(0.07, 0.2, p.beard, { at: [0, to[1] - p.head * 0.7, to[2] + p.head * 0.9], turn: [Math.PI, 0, 0] });
  }
}

function quills(s, p, y, r, half, wide) {
  const { quillSize = 0.028, quillLength = 0.15, quillTip = p.quills } = p;
  for (let i = 0; i < 64; i++) {
    const z = (-0.85 + spread(i, 0.7549) * 1.45) * half, g = girth(z, half) * r * 0.9;
    const a = 0.1 + spread(i, 0.5698) * (Math.PI - 0.2);
    s.cone(quillSize, quillLength, i % 3 ? p.quills : quillTip, {
      at: [Math.cos(a) * g * wide, y + Math.sin(a) * g, z], turn: [-0.45, 0, Math.PI / -2 + a], sides: 4,
    });
  }
}

function scales(s, p, y, r, half) {
  for (let row = 0; row < 7; row++) {
    for (let k = -2; k <= 2; k++) {
      const z = (0.75 - row * 0.27) * half, a = Math.PI / 2 + k * 0.5, g = girth(z, half) * r;
      s.cone(0.085, 0.16, p.scales, {
        at: [Math.cos(a) * g, y + Math.sin(a) * g * 0.96, z], turn: [-1.9, 0, 0], size: [1, 1, 0.35], sides: 4,
        vary: 0.14,
      });
    }
  }
}

function legs(s, p, y, r, leg, half, wide) {
  const { legR = 0.06, legs: color = p.color, frontLegs = color, feet = color } = p;
  for (const x of SIDES) {
    for (const z of SIDES) {
      const top = [x * r * wide * 0.62, y - r * 0.2, z * half * 0.62];
      const foot = [x * r * wide * 0.66, 0.02, z * half * 0.66];
      s.limb(top, foot, legR * 1.45, legR, z > 0 ? frontLegs : color, { sides: 6 });
      s.box(legR * 2.1, 0.07, legR * 2.6, feet, { at: [foot[0], 0, foot[2] + legR * 0.3] });
      if (p.legs && p.thigh !== false) {
        s.limb(top, [foot[0], leg * 0.5, foot[2]], legR * 1.6, legR * 1.2, p.color, { sides: 6 });
      }
    }
  }
}

/** Where the head is when it goes down: the neck stretches as far as it has to. */
function lowered(p, from, neck, h) {
  const y = h * (p.lies ? 0.85 : 1.25), far = Math.sqrt(Math.max(0, neck ** 2 - (from[1] - y) ** 2));
  return [0, y, from[2] + Math.max(far, h * 1.1)];
}

export function quad(s, own) {
  const p = own.trunk && own.down ? { ...own, down: false } : own; // an elephant drinks with its trunk
  const { len = 0.95, r = 0.24, wide = 0.92, neck = 0.22, neckUp = 0.8 } = p, leg = p.lies ? 0.06 : p.leg ?? 0.42;
  const y = leg + r * 0.7, half = len / 2;
  s.ball(1, p.color, { at: [0, y, 0], size: [r * wide, r, half], detail: 2, vary: 0.06 });
  if (p.belly) {
    s.ball(1, p.belly, { at: [0, y - r * 0.17, 0.02], size: [r * wide * 0.93, r * 0.88, half * 0.92], detail: 2 });
  }
  s.ball(r * 0.86, p.color, { at: [0, y + r * 0.05, half * 0.5], size: [wide, 1, 0.9] });
  s.ball(r * 0.84, p.color, { at: [0, y + r * 0.02, -half * 0.55], size: [wide, 1, 0.9] });
  if (p.hump) {
    s.ball(r * p.hump, p.humpColor ?? p.color, { at: [0, y + r * 0.62, p.humpAt ?? half * 0.38], size: [0.75, 1, 1] });
  }
  if (p.saddle) {
    const size = [r * wide * 1.04, r * 1.04, half * 0.7];
    s.ball(1, p.saddle, { at: [0, y + r * 0.03, -half * 0.25], size, detail: 2 });
  }
  legs(s, p, y, r, leg, half, wide);
  markings(s, p, y, r, half);
  const from = [0, y + r * 0.3, half * 0.62], h = p.head ?? 0.18;
  const to = p.down || p.lies ? lowered(p, from, neck, h)
    : [0, from[1] + Math.sin(neckUp) * neck, from[2] + Math.cos(neckUp) * neck];
  s.limb(from, to, r * (p.neckR ?? 0.62), h * 0.75, p.color, { sides: 7 });
  neckMarkings(s, p, from, to, r);
  head(s, p, to);
  tail(s, p, [0, y + r * (p.tailUp ?? 0.35), -half * 0.93]);
  if (p.quills) quills(s, p, y, r, half, wide);
  if (p.scales) scales(s, p, y, r, half);
}

// ── Birds ───────────────────────────────────────────────────────────────

const BEAKS = {
  small: (s, at, size, color) => s.cone(size * 0.42, size, color, { at, turn: [1.7, 0, 0], sides: 5 }),
  long: (s, at, size, color) => s.cone(size * 0.12, size, color, { at, turn: [1.65, 0, 0], sides: 5 }),
  hook(s, at, size, color) {
    const [x, y, z] = at;
    s.ball(size * 0.5, color, { at, size: [0.7, 0.9, 1.2] })
      .cone(size * 0.3, size * 0.75, color, { at: [x, y - 0.005, z + size * 0.38], turn: [2.5, 0, 0], sides: 5 });
  },
  huge(s, [x, y, z], size, color, tip) {
    s.ball(size * 0.5, color, { at: [x, y, z + size * 0.35], size: [0.45, 0.62, 1.35] })
      .ball(size * 0.22, tip, { at: [x, y - size * 0.08, z + size * 0.95], size: [0.6, 0.8, 0.9] });
  },
};

const FEATHERS = {
  short: (s, [, y, z], r, long, color) =>
    s.box(r * 0.8, 0.04, long, color, { at: [0, y - 0.02, z - long * 0.35], turn: [-0.3, 0, 0] }),
  long(s, [, y, z], r, long, color, tip) {
    for (const k of [-1, 0, 1]) {
      const at = [k * 0.05, y - long * 0.28, z - long * 0.38];
      s.box(0.055, 0.03, long, k ? color : tip, { at, turn: [-0.62, k * 0.08, 0] });
    }
  },
  fan(s, [, y, z], r, long, color, tip) {
    for (let i = 0; i < 13; i++) {
      const a = -1.25 + (i * 2.5) / 12, x = Math.sin(a) * long, top = y + Math.cos(a) * long;
      s.limb([0, y, z + 0.05], [x, top, z - 0.12], 0.02, 0.05, color, { sides: 4 })
        .ball(0.062, tip, { at: [x, top, z - 0.1], size: [1, 1, 0.4] })
        .ball(0.03, '#1f3f9a', { at: [x, top, z - 0.07], size: [1, 1, 0.5] });
    }
  },
};

function birdHead(s, p, h, [x, y, z]) {
  s.ball(h, p.face ?? p.color, { at: [x, y, z], detail: 2, vary: 0.04 });
  if (p.disc) {
    for (const k of SIDES) {
      s.ball(h * 0.55, p.disc, { at: [k * h * 0.4, y + h * 0.05, z + h * 0.62], size: [1, 1.1, 0.5] });
    }
  }
  const size = h * (p.bigEyes ? 0.3 : 0.17);
  const [aside, front, pupilAside, pupilFront] = p.bigEyes ? [0.4, 0.88, 0.4, 1.02] : [0.72, 0.58, 0.76, 0.66];
  for (const k of SIDES) {
    if (p.eye && !p.shut) s.ball(size, p.eye, { at: [k * h * aside, y + h * 0.18, z + h * front] });
    eye(s, p, size * 0.72, '#1e1b1a', [k * h * pupilAside, y + h * 0.18, z + h * pupilFront]);
    if (p.tufts) {
      s.cone(h * 0.2, h * 0.75, p.tufts, { at: [k * h * 0.6, y + h * 0.6, z], turn: [0, 0, k * -0.4], sides: 4 });
    }
  }
  const [type, long = 0.12, color = '#e2a63c', extra = DARK] = p.beak ?? ['small'];
  const beak = [0, y - h * 0.05, z + h * 0.85];
  BEAKS[type](s, beak, long, color, extra);
  if (p.yawns) {
    s.group({ turn: [0.75, 0, 0], size: 0.85, around: beak }, () => BEAKS[type](s, beak, long, color, extra))
      .ball(long * 0.3, MOUTH, { at: [0, beak[1] - long * 0.18, beak[2] + long * 0.1] });
  }
  if (p.casque) s.ball(h * 0.55, p.casque, { at: [0, y + h * 0.95, z + h * 0.35], size: [0.4, 0.8, 1.25] });
  if (p.comb) {
    s.box(0.03, h * 0.6, h * 1.1, p.comb, { at: [0, y + h * 0.8, z] })
      .ball(h * 0.26, p.comb, { at: [0, y - h * 0.65, z + h * 0.8], size: [0.6, 1.2, 0.7] });
  }
  if (p.crest) {
    for (let i = 0; i < 4; i++) {
      s.cone(h * 0.22, h * 1.3, p.crest, {
        at: [0, y + h * 0.6, z - h * 0.2 - i * 0.02], turn: [-0.15 - i * 0.32, 0, 0], size: [0.6, 1, 1], sides: 4,
      });
    }
  }
  if (p.cap) s.ball(h * 0.7, p.cap, { at: [0, y + h * 0.45, z + h * 0.05], size: [0.9, 0.55, 0.9] });
}

function wing(s, p, k, y, r) {
  const turn = [-0.5, k * 0.12, 0];
  s.ball(r, p.wing ?? p.color, {
    at: [k * r * 0.76, y + r * 0.08, -r * 0.18], size: [0.22, 0.66, 1.18], turn, vary: 0.1,
  });
  if (p.wingTip) {
    s.ball(r * 0.6, p.wingTip, { at: [k * r * 0.72, y - r * 0.2, -r * 0.95], size: [0.25, 0.5, 1.1], turn });
  }
}

export function bird(s, p) {
  const { r = 0.22, legs: feet = '#d99a3a', head: h = r * 0.6 } = p;
  const leg = p.lies ? 0.02 : p.leg ?? 0.2, neck = (p.neck ?? 0.06) * (p.lies ? 0.2 : 1);
  const y = leg + r * 0.85;
  s.ball(r, p.color, { at: [0, y, 0], size: [0.85, 0.95, 1.3], turn: [-0.35, 0, 0], detail: 2, vary: 0.05 });
  if (p.belly) s.ball(r * 0.86, p.belly, { at: [0, y - r * 0.06, r * 0.28], size: [0.85, 1, 1.05], detail: 2 });
  for (const k of SIDES) {
    wing(s, p, k, y, r);
    s.limb([k * r * 0.35, y - r * 0.6, 0.01], [k * r * 0.38, 0.02, 0.02], 0.022, 0.018, feet, { sides: 5 });
    s.box(0.09, 0.025, 0.14, feet, { at: [k * r * 0.38, 0, 0.05] });
  }
  const from = [0, y + r * 0.45, r * 0.72];
  const to = p.down ? lowered(p, from, neck, h) : [0, from[1] + neck + h * 0.6, from[2] + neck * 0.3 + h * 0.2];
  s.limb(from, to, p.neckR ?? r * 0.5, h * 0.7, p.neckColor ?? p.color, { sides: 7 });
  const nod = p.down ? 0.7 : p.lies ? 0.35 : p.yawns ? -0.35 : 0;
  s.group({ turn: [nod, 0, 0], around: to }, () => birdHead(s, p, h, to));
  if (p.collar) s.ball(h, p.collar, { at: [0, from[1] + neck * 0.35, from[2] + 0.01], size: [1, 0.45, 1] });
  const [type, long = 0.3, color = p.wing ?? p.color, tip = color] = p.tail ?? ['short', 0.22];
  FEATHERS[type](s, [0, y - r * 0.05, -r * 1.05], r, long, color, tip);
}

// ── Others ──────────────────────────────────────────────────────────────

function apeHead(s, p, h, [, up, front]) {
  s.ball(h, p.color, { at: [0, up, front], detail: 2, vary: 0.05 });
  s.ball(h * 0.76, p.face, { at: [0, up - h * 0.08, front + h * 0.38], size: [0.95, 1, 0.82] });
  if (p.cheeks) {
    for (const k of SIDES) {
      s.ball(h * 0.5, p.cheeks, { at: [k * h * 0.85, up - h * 0.1, front + h * 0.1], size: [0.6, 1.3, 0.8] });
    }
  }
  s.ball(h * 0.42, p.muzzle ?? p.face, { at: [0, up - h * 0.34, front + h * 0.88], size: [1.15, 0.8, 0.8] });
  s.ball(h * (p.noseSize ?? 0.13), p.nose ?? DARK, {
    at: [0, up - h * 0.18, front + h * 1.18], size: [1, p.noseSize ? 1.4 : 1, 0.8],
  });
  if (p.yawns) {
    s.ball(h * 0.4, MOUTH, { at: [0, up - h * 0.62, front + h * 0.92], size: [0.95, 1, 0.75] })
      .ball(h * 0.24, TONGUE, { at: [0, up - h * 0.8, front + h * 1.1], size: [0.95, 0.5, 0.8] });
  }
  for (const k of SIDES) {
    if (p.eyePatch) {
      s.ball(h * 0.26, p.eyePatch, { at: [k * h * 0.4, up + h * 0.06, front + h * 0.92], size: [1.4, 0.8, 0.5] });
    }
    eye(s, p, h * 0.13, DARK, [k * h * 0.36, up + h * 0.08, front + h * 1.02]);
    s.ball(p.ear ?? h * 0.32, p.earColor ?? p.face, {
      at: [k * h * 0.98, up + h * (p.earUp ?? 0.05), front], size: [0.6, 1, 0.5],
    });
  }
}

/** Sits upright: monkeys, apes, koala, sloth. It also sleeps like that. */
export function ape(s, p) {
  const { r = 0.24, head: h = 0.2, arm = 0.5, arms = p.color, hands = p.face } = p;
  const y = r * 1.05;
  s.ball(r, p.color, { at: [0, y, 0], size: [0.95, 1.2, 0.85], detail: 2, vary: 0.07 });
  if (p.belly) s.ball(r * 0.8, p.belly, { at: [0, y - 0.01, r * 0.2], size: [0.9, 1.15, 0.85], detail: 2 });
  const at = p.down ? [0, y + h * 0.35, r * 1.2] : [0, y + r * 1.15 + h * (p.lies ? 0.35 : 0.6), p.lies ? 0.12 : 0.05];
  const turn = [p.down ? 0.8 : p.lies ? 0.4 : p.yawns ? -0.3 : 0, 0, p.lies ? 0.2 : 0];
  s.group({ turn, around: at }, () => apeHead(s, p, h, at));
  for (const k of SIDES) {
    const elbow = [k * (r + arm * 0.3), y * 0.72, r * 0.35], hand = [k * (r * 0.9 + arm * 0.18), 0.06, r * 0.75];
    s.limb([k * r * 0.8, y + r * 0.75, 0.02], elbow, r * 0.32, r * 0.26, arms)
      .limb(elbow, hand, r * 0.26, r * 0.2, arms)
      .ball(r * 0.24, hands, { at: hand });
    const knee = [k * r * 0.95, y * 0.62, r * 1.05];
    s.limb([k * r * 0.5, y * 0.5, 0.05], knee, r * 0.36, r * 0.26, p.color)
      .limb(knee, [k * r * 0.72, 0.05, r * 1.2], r * 0.24, r * 0.18, p.color)
      .box(r * 0.42, 0.06, r * 0.75, hands, { at: [k * r * 0.72, 0, r * 1.4] });
  }
  tail(s, p, [0, y * 0.4, -r * 0.7]);
}

/** Stands on its hind legs: kangaroo and meerkat. */
export function upright(s, p) {
  const { tall: h = 0.9, r = 0.2 } = p;
  if (p.lies) s.group({ at: [h * 0.4, r, 0], turn: [0, 0.3, 1.45] }, () => standing(s, p, h, r)); // on its side
  else standing(s, p, h, r);
}
function standing(s, p, h, r) {
  const { feet = p.color, hands = p.color, down } = p;
  const chest = down ? [0, h * 0.44, h * 0.34] : [0, h * 0.8, 0.09];
  s.ball(r, p.color, { at: [0, h * 0.38, -0.03], size: [0.95, 1.15, 1], detail: 2 })
    .limb([0, h * 0.4, 0], chest, r * 0.85, r * 0.42, p.color);
  if (!down) s.ball(r * 0.78, p.belly, { at: [0, h * 0.42, 0.06], size: [0.85, 1.5, 0.85], detail: 2 });
  const [shoulder, hand] = down ? [[h * 0.4, h * 0.3], [0.05, h * 0.36]] : [[h * 0.66, 0.08], [h * 0.48, 0.26]];
  for (const k of SIDES) {
    s.limb([k * r * 0.62, h * 0.32, 0], [k * r * 0.8, h * 0.13, 0.13], r * 0.46, r * 0.26, p.color)
      .box(r * 0.42, 0.06, r * 1.7, feet, { at: [k * r * 0.8, 0, 0.12] })
      .limb([k * r * 0.8, h * 0.14, 0.12], [k * r * 0.8, 0.04, 0.02], r * 0.24, r * 0.2, p.color)
      .limb([k * r * 0.55, ...shoulder], [k * r * 0.5, ...hand], r * 0.2, r * 0.14, p.color)
      .ball(r * 0.16, hands, { at: [k * r * 0.5, ...hand] });
  }
  const top = down ? lowered(p, chest, 0, p.head) : [0, h * 0.9, 0.12];
  if (down) s.limb(chest, top, r * 0.42, p.head * 0.7, p.color);
  head(s, p, top);
  tail(s, p, [0, h * 0.25, -r * 0.8]);
}

export function tortoise(s, p) {
  s.ball(0.36, p.shell, { at: [0, 0.2, 0], size: [0.92, 0.72, 1.1], vary: 0.14 })
    .tube(0.36, 0.33, 0.08, p.rim, { at: [0, 0.13, 0], size: [0.95, 1, 1.12], sides: 10 });
  for (const x of SIDES) for (const z of SIDES) {
    s.tube(0.08, 0.09, 0.17, p.color, { at: [x * 0.24, 0, z * 0.24], sides: 6 });
  }
  s.limb([0, 0.18, 0.32], [0, 0.3, 0.52], 0.075, 0.065, p.color);
  head(s, { ...p, head: 0.1, snout: [0.04, 0.05] }, [0, 0.33, 0.55]);
  s.cone(0.04, 0.14, p.color, { at: [0, 0.13, -0.38], turn: [-1.8, 0, 0] });
}

export function lizard(s, p) {
  s.ball(1, p.color, { at: [0, 0.2, 0], size: [0.17, 0.15, 0.42], detail: 2, vary: 0.1 });
  s.limb([0, 0.2, -0.32], [0, 0.08, -0.78], 0.1, 0.05, p.color)
    .limb([0, 0.08, -0.78], [0.12, 0.04, -1.2], 0.05, 0.012, p.stripes ?? p.color);
  for (const x of SIDES) {
    for (const z of [-0.24, 0.26]) {
      const knee = [x * 0.3, 0.17, z + 0.04];
      s.limb([x * 0.12, 0.18, z], knee, 0.05, 0.04, p.color)
        .limb(knee, [x * 0.33, 0.02, z + 0.1], 0.04, 0.03, p.color);
    }
  }
  for (let i = 0; i < 10; i++) {
    const down = Math.abs(i - 3);
    s.cone(0.03, 0.13 - down * 0.008, p.spikes, {
      at: [0, 0.31 - down * 0.018, 0.3 - i * 0.085], turn: [-0.35, 0, 0], size: [0.5, 1, 1], sides: 4,
    });
  }
  const up = p.down ? 0.16 : 0.31;
  s.limb([0, 0.22, 0.34], [0, up - 0.01, 0.5], 0.1, 0.09, p.color);
  head(s, { ...p, head: 0.12, snout: [0.08, 0.075] }, [0, up, 0.53]);
  s.ball(0.07, p.throat, { at: [0, up - 0.11, 0.55], size: [0.5, 1.2, 0.9] });
}

export function walrus(s, p) {
  s.ball(1, p.color, { at: [0, 0.34, -0.1], size: [0.4, 0.36, 0.72], detail: 2, vary: 0.07 })
    .limb([0, 0.42, 0.3], [0, 0.72, 0.52], 0.3, 0.22, p.color);
  for (const k of SIDES) {
    s.box(0.34, 0.06, 0.24, p.fins, { at: [k * 0.42, 0, 0.26], turn: [0, k * -0.5, 0] })
      .box(0.2, 0.06, 0.3, p.fins, { at: [k * 0.14, 0, -0.86], turn: [0, k * 0.3, 0] });
  }
  head(s, p, [0, 0.8, 0.56]);
}

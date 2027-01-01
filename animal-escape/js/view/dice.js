/**
 * Two wooden dice. They are thrown in an arc from beside the animal and bounce twice, and the last turn brings up
 * what the rules already know. So nothing has to be simulated, and a throw always takes the same time.
 */
import * as THREE from 'three';
import { material, mesh } from './materials.js';
import { lane } from './route.js';
import { model } from './shapes.js';
import { TOP } from './tiles.js';

const SIZE = 1.46, HALF = SIZE / 2;
/** Where the pips are on a face, from -1 to 1. */
const PIPS = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
/** What is on each side: opposite sides make seven. [number, the turn that lays this side on top] */
const SIDES = [
  [1, new THREE.Euler(0, 0, 0)], [6, new THREE.Euler(Math.PI, 0, 0)],
  [2, new THREE.Euler(-Math.PI / 2, 0, 0)], [5, new THREE.Euler(Math.PI / 2, 0, 0)],
  [3, new THREE.Euler(0, 0, Math.PI / 2)], [4, new THREE.Euler(0, 0, -Math.PI / 2)],
];
const onTop = Object.fromEntries(SIDES.map(([n, turn]) => [n, new THREE.Quaternion().setFromEuler(turn)]));

const die = (wood, dark) => model((s) => {
  s.box(SIZE, SIZE, SIZE, wood, { at: [0, -HALF, 0], edge: 0.17, vary: 0.02 });
  for (const [n, turn] of SIDES) {
    const back = new THREE.Quaternion().setFromEuler(turn).invert(), e = new THREE.Euler().setFromQuaternion(back, 'YXZ');
    s.group({ turn: [e.x, e.y, e.z] }, () => {
      for (const [x, z] of PIPS[n]) {
        const r = n === 1 ? 0.2 : 0.125;
        s.add(new THREE.CylinderGeometry(r, r, 0.02, 14), n === 1 ? '#dd4f48' : dark, { at: [x * 0.31, HALF + 0.004, z * 0.31], vary: 0 });
      }
    });
  }
});

const spin = new THREE.Quaternion(), axis = new THREE.Vector3(), flat = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const hop = (t) => 4 * t * (1 - t);
/** Three arcs, each lower and shorter: [until, how high]. */
const ARCS = [[0.5, 1], [0.78, 0.26], [0.95, 0.05]];

export class Dice {
  /** @param {import('./motions.js').Motions} motions */
  constructor(motions) {
    this.motions = motions;
    this.group = new THREE.Group();
    this.glow = { value: 0 };
    const own = material(['RIM']);
    this.both = [die('#fbf0d8', '#5a4334'), die('#f6dfb4', '#5a4334')].map((geometry) => {
      const object = mesh(geometry, own);
      object.visible = false;
      this.group.add(object);
      return object;
    });
  }

  /**
   * @param {number[]} faces what comes up
   * @param {{along:number, x:number}} from where the animal is
   * @param {{seconds?:number, ahead?:number, aside?:number, touch?:(hard:number, i:number) => void}} [o]
   *   `ahead`: how far they go, `aside`: how far beside the animal they start, `touch`: a die touches the ground
   */
  async throw(faces, { along, x }, { seconds = 0.95, touch, ahead = 6.2, aside = 2.6 } = {}) {
    this.stays = false;
    const way = Math.random() < 0.5 ? -1 : 1;
    await Promise.all(this.both.map(async (die, i) => {
      const side = i ? 1 : -1, end = along + ahead + (Math.random() - 0.5) * 1.1 + i * 0.5;
      const from = { x: x + way * aside + side * 0.5, h: 2.2, along: along - 1.5 };
      const to = { x: lane(end) + side * (0.95 + Math.random() * 0.25), h: TOP + HALF + 0.02, along: end };
      const end4 = onTop[faces[i]], twist = (Math.random() - 0.5) * 0.9;
      axis.set(Math.random() - 0.5, (Math.random() - 0.5) * 0.5, Math.random() - 0.5).normalize();
      const around = axis.clone(), turns = (2.5 + Math.random()) * Math.PI * 2;
      let arc = 0;
      die.visible = true;
      die.scale.setScalar(1);
      await this.motions.run(seconds + i * 0.09, (t) => {
        const far = 1 - (1 - Math.min(1, t / 0.95)) ** 1.7;
        const n = ARCS.findIndex(([until]) => t < until), [until, high] = ARCS[n] ?? [1, 0], start = n > 0 ? ARCS[n - 1][0] : 0;
        if (n !== arc && arc >= 0) {
          touch?.([0.9, 0.5, 0.25][arc] ?? 0.2, i);
          arc = n;
        }
        const low = THREE.MathUtils.lerp(n === 0 ? THREE.MathUtils.lerp(from.h, to.h, t / until) : to.h, to.h, 0);
        die.position.set(
          THREE.MathUtils.lerp(from.x, to.x, far),
          low + (n < 0 ? 0 : hop((t - start) / (until - start)) * high * 2.6),
          -THREE.MathUtils.lerp(from.along, to.along, far),
        );
        // It turns fast, then slower, and lands on its side with what was thrown.
        spin.setFromAxisAngle(around, turns * (1 - Math.min(1, t / 0.9)) ** 1.6);
        flat.setFromAxisAngle(UP, twist);
        die.quaternion.copy(spin).multiply(flat).multiply(end4);
      });
    }));
  }

  /** They hop when both are the same. */
  async cheer() {
    await Promise.all(this.both.map(async (die, i) => {
      const from = die.position.y;
      await this.motions.wait(i * 0.07);
      await this.motions.run(0.42, (t) => {
        die.position.y = from + hop(t) * 0.9;
        die.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.16);
      });
    }));
  }

  /** And away. */
  async leave(seconds = 0.26) {
    const these = this.both.filter((die) => die.visible);
    await this.motions.run(seconds, (t) => these.forEach((die) => die.scale.setScalar(Math.max(0.001, 1 - t * t))));
    these.forEach((die) => (die.visible = false));
  }
}

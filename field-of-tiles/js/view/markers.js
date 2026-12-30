/** Signs on the ground: current tile, goal, edge of your reach, and the compass arrow. */
import * as THREE from 'three';
import { SIGNS } from '../config/look.js';

const LIFT = 0.035; // above the ground
const GLOW = 1.7; // seconds
const EDGE = 20; // steps around the player where the edge of your reach shows
const flat = (color, opacity) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

const BEAM = {
  vertexShader: /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`,
  fragmentShader: /* glsl */ `
uniform float time;
varying vec2 vUv;
void main() {
  float a = pow( 1.0 - vUv.y, 2.2 ) * ( 0.34 + 0.1 * sin( time * 4.0 ) );
  gl_FragColor = vec4( vec3( 1.0, 0.86, 0.25 ) * a, a );
}
`,
};

/** A flat arrow that points at -z. @param {number} rim how much wider than the arrow itself */
const arrow = (rim) => new THREE.ShapeGeometry(new THREE.Shape([
  [0, 0.6 + rim * 1.7], [0.4 + rim * 1.3, -0.44 - rim], [0, -0.22 - rim * 0.9], [-0.4 - rim * 1.3, -0.44 - rim],
].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2);

/** All sides of a tile, as [tile, side]. */
const around = (sphere, tile) => Array.from({ length: sphere.sides(tile) }, (_, side) => [tile, side]);

/** Strips along the sides of tiles, between two distances from the middle. */
function strips(sphere, sides, inner, outer) {
  const { centers: c, vertices: v, radius } = sphere;
  const position = [];
  const point = (tile, corner, k) => [0, 1, 2].map((i) =>
    (c[tile * 3 + i] + (v[tile * 18 + corner * 3 + i] - c[tile * 3 + i]) * k) * (radius + LIFT));
  for (const [tile, side] of sides) {
    // Side k faces neighbour k and lies between corners k - 1 and k.
    const n = sphere.sides(tile), a = (side + n - 1) % n;
    const [a0, a1, b0, b1] = [
      point(tile, a, inner), point(tile, a, outer), point(tile, side, inner), point(tile, side, outer),
    ];
    position.push(...a0, ...a1, ...b1, ...a0, ...b1, ...b0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  return g;
}

export class Markers {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.edge = this.#sign(flat(SIGNS.goal, 0.95), 1);
    this.glow = this.#sign(flat(SIGNS.goal, 0), 1);
    this.planned = this.#sign(flat(SIGNS.goal, 1), 2);
    this.here = this.#sign(flat(SIGNS.here, 1), 2);
    this.goal = this.#sign(flat(SIGNS.goal, 1), 2);
    this.glowUntil = 0;
    this.beam = this.#pointer(
      new THREE.CylinderGeometry(1.5, 1.5, 9, 24, 1, true).translate(0, 4.5, 0),
      new THREE.ShaderMaterial({
        ...BEAM,
        uniforms: { time: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.compass = this.#pointer(arrow(0), flat(SIGNS.goal, 1));
    const rim = new THREE.Mesh(arrow(0.1), flat(SIGNS.rim, 0.85));
    this.compass.add(rim);
    [rim.renderOrder, this.compass.renderOrder] = [3, 4];
  }

  #sign(material, order) {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    this.group.add(mesh);
    return mesh;
  }
  #pointer(geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.matrixAutoUpdate = false;
    this.group.add(mesh);
    return mesh;
  }

  attach(game, place) {
    this.game = game;
    this.place = place;
    this.here.tile = this.goal.tile = null;
    this.plan(-1);
    this.centre = null;
  }

  #draw(sign, sides, inner, outer) {
    sign.geometry.dispose();
    sign.geometry = strips(this.game.sphere, sides, inner, outer);
  }

  /** A ring around one tile, or none with -1. */
  #ring(sign, tile, inner, outer) {
    if (sign.tile === tile) return;
    sign.tile = tile;
    this.#draw(sign, tile < 0 ? [] : around(this.game.sphere, tile), inner, outer);
  }

  /** The line around these tiles. @param {(tile:number) => boolean} inside */
  #border(sign, tiles, inside, inner) {
    const { sphere } = this.game;
    const outer = ([t, side]) => !inside(sphere.neighbours[t * 6 + side]);
    this.#draw(sign, tiles.filter(inside).flatMap((t) => around(sphere, t).filter(outer)), inner, 0.985);
  }
  /** Around your reach, near the player. */
  #reachEdge(centre) {
    const { sphere, reach } = this.game;
    this.centre = centre;
    this.#border(this.edge, [centre, ...sphere.within(centre, EDGE)], (t) => reach[t] > 0, 0.92);
  }
  /** Around what a new Partner on this tile would reach, or nothing with -1. */
  plan(tile) {
    const { econ, sphere } = this.game;
    const tiles = tile < 0 ? [] : [tile, ...sphere.within(tile, econ.partner.startReach)];
    this.#border(this.planned, tiles, (t) => tiles.includes(t), 0.86);
  }

  /** A Partner reaches further. */
  reachChanged() {
    this.centre = null;
  }
  /** Newly reached tiles light up for a moment. */
  light(tiles, time) {
    const { sphere } = this.game;
    this.#draw(this.glow, tiles.flatMap((t) => around(sphere, t)), 0, 0.97);
    this.glowUntil = time + GLOW;
  }

  hide() {
    this.group.visible = false;
  }

  /**
   * @param {{here:number, goal:number, target:number, player:THREE.Vector3, time:number}} o
   *   tiles: the current one, for the beacon, and for the compass. -1 for none.
   */
  update({ here, goal, target, player, time }) {
    this.group.visible = true;
    if (here !== this.lastHere) Object.assign(this, { lastHere: here, since: time });
    this.#ring(this.here, here, 0.93, 0.985);
    this.here.material.opacity = 0.65 + 0.35 * Math.exp(-6 * (time - this.since));
    this.#ring(this.goal, goal, 0.84, 0.98);
    this.goal.material.opacity = 0.8 + Math.sin(time * 5) * 0.2;
    this.planned.material.opacity = this.goal.material.opacity;
    const left = this.glowUntil - time;
    this.glow.visible = left > 0;
    this.glow.material.opacity = 0.7 * Math.min(1, (GLOW - left) / 0.2, left / 1.1);
    this.beam.visible = goal >= 0;
    if (goal >= 0) {
      this.place.matrix(goal, {}, this.beam.matrix);
      this.beam.matrixWorldNeedsUpdate = true;
      this.beam.material.uniforms.time.value = time;
    }
    if (here >= 0 && (this.centre === null || this.game.sphere.steps(here, this.centre) > 6)) this.#reachEdge(here);
    this.#point(player, target, time);
  }

  #point(player, target, time) {
    this.compass.visible = false;
    if (target < 0) return;
    const up = player.clone().normalize();
    const to = this.place.position(target).sub(player);
    to.addScaledVector(up, -to.dot(up));
    if (to.length() < 1.7) return;
    to.normalize();
    this.compass.visible = true;
    this.compass.matrix.makeBasis(new THREE.Vector3().crossVectors(to, up), up, to.clone().negate())
      .setPosition(player.clone().addScaledVector(to, 1.5 + Math.sin(time * 6) * 0.08).addScaledVector(up, 0.12));
    this.compass.matrixWorldNeedsUpdate = true;
  }
}

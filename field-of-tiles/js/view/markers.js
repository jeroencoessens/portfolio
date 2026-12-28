/** Signs drawn on the ground: current tile, goal beacon, edge of your reach, and the red compass arrow. */
import * as THREE from 'three';

const LIFT = 0.035; // just above the ground, so it never flickers
const GLOW = 1.7; // seconds
const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

/** Strips along tile sides. `parts` is a list of [tile, side]. */
function strips(sphere, parts, inner, outer) {
  const { centers: c, vertices: v, radius } = sphere;
  const position = [];
  const point = (tile, corner, k) => [0, 1, 2].map((i) => (c[tile * 3 + i] + (v[tile * 18 + corner * 3 + i] - c[tile * 3 + i]) * k) * (radius + LIFT));
  for (const [tile, side] of parts) {
    // Side k faces neighbour k and lies between corners k - 1 and k.
    const n = sphere.sides(tile);
    const a = (side + n - 1) % n, b = side;
    const a0 = point(tile, a, inner), a1 = point(tile, a, outer), b0 = point(tile, b, inner), b1 = point(tile, b, outer);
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
    this.here = this.#mesh(flat('#ffffff', 0.35));
    this.goal = this.#mesh(flat('#ffe14a', 0.9));
    this.edge = this.#mesh(flat('#ffd23a', 0.75));
    this.edge.renderOrder = 1;
    this.glow = this.#mesh(flat('#ffd23a', 0));
    this.glow.renderOrder = 1;
    this.glowUntil = 0;
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 9, 24, 1, true).translate(0, 4.5, 0),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
        fragmentShader: 'uniform float time; varying vec2 vUv; void main() { float a = pow( 1.0 - vUv.y, 2.2 ) * ( 0.34 + 0.1 * sin( time * 4.0 ) ); gl_FragColor = vec4( vec3( 1.0, 0.86, 0.25 ) * a, a ); }',
      }),
    );
    this.beam.matrixAutoUpdate = false;
    this.group.add(this.beam);

    // The red arrow from the Unity game.
    const arrow = new THREE.Shape([new THREE.Vector2(0, 0.42), new THREE.Vector2(0.27, -0.3), new THREE.Vector2(0, -0.14), new THREE.Vector2(-0.27, -0.3)]);
    this.compass = new THREE.Mesh(new THREE.ShapeGeometry(arrow).rotateX(-Math.PI / 2), flat('#ff1212', 0.95));
    this.compass.renderOrder = 3;
    this.compass.matrixAutoUpdate = false;
    this.group.add(this.compass);
    this.tiles = {};
  }

  #mesh(material) {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), material);
    m.frustumCulled = false;
    m.renderOrder = 2;
    this.group.add(m);
    return m;
  }

  attach(game, place) {
    this.game = game;
    this.place = place;
    this.tiles = {};
    this.edgeDirty = true;
  }

  #ring(mesh, key, tile, inner, outer) {
    if (this.tiles[key] === tile) return;
    this.tiles[key] = tile;
    mesh.geometry.dispose();
    const { sphere } = this.game;
    mesh.geometry = tile < 0 ? new THREE.BufferGeometry() : strips(sphere, Array.from({ length: sphere.sides(tile) }, (_, k) => [tile, k]), inner, outer);
  }

  /** Line around everything your partners reach, near the player. */
  #reachEdge(centre) {
    const { sphere, reach } = this.game;
    const parts = [];
    for (const t of [centre, ...sphere.within(centre, 20)]) {
      if (!reach[t]) continue;
      for (let k = 0; k < sphere.sides(t); k++) {
        const m = sphere.neighbours[t * 6 + k];
        if (!reach[m]) parts.push([t, k]);
      }
    }
    this.edge.geometry.dispose();
    this.edge.geometry = strips(sphere, parts, 0.93, 0.985);
  }

  /** Newly reached tiles light up for a moment. */
  light(tiles, time) {
    const { sphere } = this.game;
    this.glow.geometry.dispose();
    this.glow.geometry = strips(sphere, tiles.flatMap((t) => Array.from({ length: sphere.sides(t) }, (_, k) => [t, k])), 0, 0.97);
    this.glowUntil = time + GLOW;
  }

  /** Call when a partner reaches further. */
  reachChanged() {
    this.edgeDirty = true;
  }

  /**
   * @param {{here:number, goal:number, target:number, player:THREE.Vector3, time:number, visible:boolean}} o
   *   goal = tile with the beacon, target = tile the compass points at, -1 for none
   */
  update({ here, goal, target, player, time, visible }) {
    this.group.visible = visible;
    if (!visible) return;
    this.#ring(this.here, 'here', here, 0.94, 0.985);
    this.#ring(this.goal, 'goal', goal, 0.86, 0.98);
    this.goal.material.opacity = 0.65 + Math.sin(time * 5) * 0.3;
    const left = this.glowUntil - time;
    this.glow.visible = left > 0;
    this.glow.material.opacity = 0.7 * Math.min(1, (GLOW - left) / 0.2, left / 1.1);
    this.beam.visible = goal >= 0;
    if (goal >= 0) {
      this.place.matrix(goal, {}, this.beam.matrix);
      this.beam.matrixWorldNeedsUpdate = true;
      this.beam.material.uniforms.time.value = time;
    }
    const centre = here;
    if (this.edgeDirty || this.edgeCentre === undefined || this.game.sphere.angleBetween(centre, this.edgeCentre) > this.game.sphere.spacing * 6) {
      this.edgeDirty = false;
      this.edgeCentre = centre;
      this.#reachEdge(centre);
    }

    this.compass.visible = false;
    if (target < 0) return;
    const up = player.clone().normalize();
    const to = this.place.position(target).sub(player);
    to.addScaledVector(up, -to.dot(up));
    const distance = to.length();
    if (distance < 1.7) return;
    to.divideScalar(distance);
    const bounce = 1.35 + Math.sin(time * 6) * 0.08;
    this.compass.visible = true;
    // The arrow is drawn pointing at -z.
    this.compass.matrix.makeBasis(new THREE.Vector3().crossVectors(to, up), up, to.clone().negate()).setPosition(player.clone().addScaledVector(to, bounce).addScaledVector(up, 0.12));
    this.compass.matrixWorldNeedsUpdate = true;
  }
}

/**
 * What shines at night: a glow around every lamp, the light it throws on everything around it, and the lights of towns
 * on the globe.
 *
 * The light on the surroundings is a small picture of the land around the player, seen from straight above. The
 * materials look up in it how much light there is, see `lamplight` in materials.js. So it does not matter how many
 * lamps there are.
 */
import * as THREE from 'three';
import { LAMP } from '../config/look.js';
import { hash01 } from '../sim/rng.js';
import { KIND } from '../sim/worldgen.js';
import { ADD, AXES, Copies, ROUND, SQUARE } from './copies.js';
import { uniforms } from './materials.js';

const MOST = 500; // lamps around the player
const SIDE = 90, PIXELS = 512; // of the picture: how far it reaches in units, and its size
const HALO = 8; // how much larger the glow is than its lamp
const BRIGHT = 0.5; // how much light a lamp throws on the ground right below it
/** On the globe: the radius in pixels, and how bright. */
const TOWNS = { city: [11, 1], partner: [10, 1], building: [6, 0.9], village: [5, 0.8] };
const VILLAGES = 0.12, SUBURBS = 0.6; // part of the land with a light: of all fields, and right next to a city
const SUBURB = 3; // steps from the city where they thin out

const PARTS = { home: 3, tint: 3, nature: 2 }; // nature: size, and when it goes on
const HEAD = /* glsl */ `
attribute vec3 home;
attribute vec3 tint;
attribute vec2 nature;
varying vec2 vAt;
varying vec3 vTint;
`;
const ON = /* glsl */ `
uniform float lamps;
float on() { return smoothstep( nature.y * 0.8, nature.y * 0.8 + 0.2, lamps ); }
`;
const GLOW = /* glsl */ `
${HEAD}${ON}
void main() {
  vAt = position.xy;
  vTint = tint * on();
  vec4 view = modelViewMatrix * vec4( home, 1.0 );
  view.xy += position.xy * nature.x;
  gl_Position = projectionMatrix * view;
}
`;
const POOL = /* glsl */ `
${HEAD}${ON}${AXES}
void main() {
  vAt = position.xy;
  vTint = tint * on();
  gl_Position = projectionMatrix * viewMatrix * vec4( home + axesAt( home ) * position * nature.x, 1.0 );
}
`;
const SOFT = /* glsl */ `
varying vec2 vAt;
varying vec3 vTint;
void main() {
  float edge = smoothstep( 1.0, 0.0, length( vAt ) );
  gl_FragColor = vec4( vTint * ${BRIGHT} * edge * edge, 1.0 );
}
`;
const TOWN = /* glsl */ `
${HEAD}
uniform vec3 sun;
uniform float strength;
uniform vec2 pixel;
void main() {
  float dark = smoothstep( 0.1, -0.14, dot( normalize( home ), sun ) );
  vAt = position.xy;
  vTint = tint * nature.y * dark * strength;
  gl_Position = projectionMatrix * viewMatrix * vec4( home, 1.0 );
  gl_Position.xy += position.xy * pixel * nature.x * sign( dark ) * gl_Position.w;
}
`;

const tint = new THREE.Color(), at = new THREE.Vector3(), up = new THREE.Vector3();

function glows(most) {
  const copies = new Copies(SQUARE, most, PARTS, {
    ...ADD, vertexShader: GLOW, fragmentShader: ROUND, uniforms: { lamps: uniforms.lamps },
  });
  copies.mesh.renderOrder = 4;
  return copies;
}
/** The glow of one lamp that somebody carries around. @param {number} size of the lamp @returns {THREE.Mesh} */
export function halo(size, color = LAMP) {
  const one = glows(1);
  one.add([0, 0, 0], tint.set(color).toArray(), [size * HALO, 0]);
  return one.mesh;
}

export class Lamps {
  constructor(scene) {
    this.scene = scene;
    this.glows = glows(MOST);
    scene.add(this.glows.mesh);

    this.pools = new Copies(SQUARE, MOST, PARTS, {
      ...ADD, vertexShader: POOL, fragmentShader: SOFT, uniforms: { lamps: uniforms.lamps },
      side: THREE.DoubleSide, depthTest: false,
    });
    this.picture = new THREE.WebGLRenderTarget(PIXELS, PIXELS, { depthBuffer: false });
    this.above = new THREE.OrthographicCamera(-SIDE, SIDE, SIDE, -SIDE, 1, SIDE * 3);
    this.dark = new THREE.Scene().add(this.pools.mesh);
    uniforms.pools.value = this.picture.texture;
    this.drawn = null; // the last picture was made with so many lamps on
    this.towns = null;
    /** Other towns than the last time you saw the globe. */
    this.changed = true;
  }

  /** @param {import('./scene.js').WorldView} view @param {boolean} near is the land around the player in sight? */
  update(view, near) {
    const { renderer, props, rig, width, height } = view;
    this.glows.mesh.visible = near && uniforms.lamps.value > 0;
    if (near) {
      if (props.changed) this.#place(view.at, props.lit());
      props.changed = false;
      this.#draw(renderer);
    }
    if (rig.overview > 0) {
      if (this.changed) this.#settle(view);
      this.changed = false;
      const { strength, pixel } = this.towns.mesh.material.uniforms;
      strength.value = rig.overview * uniforms.night.value;
      pixel.value.set(2 / width, 2 / height).multiplyScalar(Math.sqrt(rig.closerNow));
    } else this.changed = true;
    if (this.towns) this.towns.mesh.visible = rig.overview > 0;
  }

  // ── Around the player ─────────────────────────────────────────────────

  /**
   * @param {THREE.Vector3} middle where the player is
   * @param {Iterable<{matrix:THREE.Matrix4, lamps:object[]}>} things with lamps, see Shape.lamp()
   */
  #place(middle, things) {
    this.glows.clear();
    this.pools.clear();
    for (const { matrix, lamps } of things) {
      lamps.forEach(({ at: [x, y, z], color, size, pool }, i) => {
        const rgb = tint.set(color).toArray(), home = at.set(x, y, z).applyMatrix4(matrix).toArray();
        const moment = hash01(Math.round(home[0] * 50 + home[2] * 70), i);
        this.glows.add(home, rgb, [size * HALO, moment]);
        if (pool) this.pools.add(at.set(x, 0, z).applyMatrix4(matrix).toArray(), rgb, [pool, moment]);
      });
    }
    this.glows.send();
    this.pools.send();
    this.above.position.copy(middle).addScaledVector(up.copy(middle).normalize(), SIDE);
    this.above.lookAt(middle);
    this.above.updateMatrixWorld();
    uniforms.poolsAt.value.multiplyMatrices(this.above.projectionMatrix, this.above.matrixWorldInverse);
    this.drawn = null;
  }

  /** Make the picture again when something changed. */
  #draw(renderer) {
    const { value: lamps } = uniforms.lamps;
    if (this.drawn === lamps) return;
    this.drawn = lamps;
    const target = renderer.getRenderTarget(), color = renderer.getClearColor(tint), alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(this.picture);
    renderer.setClearColor(0x000000, 1);
    renderer.render(this.dark, this.above);
    renderer.setRenderTarget(target);
    renderer.setClearColor(color, alpha);
  }

  // ── On the globe ──────────────────────────────────────────────────────

  /** Everybody who has a light on. */
  #settle({ sphere, world: { kind }, game, place }) {
    const lit = new Map();
    const settle = (t, share) => hash01(t, 31) < share && lit.set(t, TOWNS.village);
    kind.forEach((k, t) => (k === KIND.CROPS || k === KIND.FARM) && settle(t, VILLAGES));
    if (game) {
      for (const { tile } of game.atlas.cities) {
        for (const t of sphere.within(tile, SUBURB)) {
          if (kind[t] !== KIND.WATER) settle(t, SUBURBS / sphere.steps(tile, t));
        }
        lit.set(tile, TOWNS.city);
      }
      for (const t of game.buildings.keys()) lit.set(t, TOWNS.building);
      for (const t of game.partners.keys()) lit.set(t, TOWNS.partner);
    }
    if (!this.towns || this.towns.most < lit.size) {
      if (this.towns) this.#forget(this.towns);
      this.towns = new Copies(SQUARE, Math.ceil(lit.size * 1.5), PARTS, {
        ...ADD, vertexShader: TOWN, fragmentShader: ROUND,
        uniforms: { sun: uniforms.sun, strength: { value: 0 }, pixel: { value: new THREE.Vector2() } },
      });
      this.scene.add(this.towns.mesh);
    }
    this.towns.clear();
    const rgb = tint.set(LAMP).toArray();
    for (const [t, nature] of lit) this.towns.add(place.position(t, 0.5).toArray(), rgb, nature);
    this.towns.send();
  }
  #forget({ mesh }) {
    this.scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
}

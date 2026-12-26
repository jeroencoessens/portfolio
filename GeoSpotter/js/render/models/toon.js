// The cel-shaded look every model shares: light in three flat steps, cheap on phones.
//   toon(color)          one colour per material (the avatar, the photo scene's scenery)
//   paintMaterial()      a whole model in one mesh: every vertex carries its own paint (render/models/model-kit.js),
//                        mixed with the material's colour where the model takes on its owner's colour
//   manyMaterial         the same for many copies in one draw call: the colour comes with each copy, and
//                        the copies move a little on the GPU, so far models cost no work per frame

import * as THREE from 'three';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';

const gradientMap = (() => {
  const tex = new THREE.DataTexture(new Uint8Array(ATMOSPHERE.LIGHT.STEPS), 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
})();

export const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap, ...extra });

/** paint = the vertex's own colour, and in a how much of the material's colour goes in; glow = light it gives off. `after`: GLSL that follows. */
function painted(shader, after = '') {
  shader.vertexShader = `attribute vec4 paint;\nattribute vec3 glow;\nvarying vec4 vPaint;\nvarying vec3 vGlow;\n${shader.vertexShader}`.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\n\tvPaint = paint;\n\tvGlow = glow;'
  );
  shader.fragmentShader = `varying vec4 vPaint;\nvarying vec3 vGlow;\n${shader.fragmentShader}`.replace(
    '#include <color_fragment>',
    `#include <color_fragment>\n\tdiffuseColor.rgb = mix(vPaint.rgb, diffuseColor.rgb, vPaint.a);\n\ttotalEmissiveRadiance = totalEmissiveRadiance * vPaint.a + vGlow;\n${after}`
  );
}

/** For one model: `color` is its own colour, `emissive` lights up the parts that take it, `shade` hides all that (a colour, and in w how much). */
export function paintMaterial() {
  const m = toon('#ffffff');
  m.shade = { value: new THREE.Vector4() };
  m.onBeforeCompile = (shader) => {
    painted(shader, 'diffuseColor.rgb = mix(diffuseColor.rgb, uShade.rgb, uShade.a);\ntotalEmissiveRadiance *= 1.0 - uShade.a;');
    shader.fragmentShader = `uniform vec4 uShade;\n${shader.fragmentShader}`;
    shader.uniforms.uShade = m.shade;
  };
  return m;
}

/** Seconds, for everything drawn with manyMaterial. */
export const manyTime = { value: 0 };

/** How a vertex of a far model moves (attribute `move`): the same idle movements as render/models/model.js. */
export const MOVES = { still: 0, hop: 1, bob: 2, idle: 3, float: 4, jump: 5, sway: 6, crawl: 7, floats: 8, spins: 9, floatspins: 10 };

const MOVE_GLSL = /* glsl */ `
attribute float move;
attribute float phase;
uniform float uTime;
void moveIt(inout vec3 p, inout vec3 n) {
  int m = int(move + 0.5);
  if (m == 0) return;
  float t = uTime;
  float turn = 0.0;
  if (m == 1) {
    float u = fract(t * 0.45 + phase);
    if (u < 0.18) p.y += sin(u / 0.18 * PI) * 0.6;
  } else if (m == 2) {
    float a = sin(t * 1.1 + phase) * 0.05;
    p.xy = vec2(p.x - p.y * a, p.y + p.x * a + sin(t * 1.6 + phase) * 0.1);
  } else if (m == 3) {
    turn = sin(t * 0.35 + phase) * 0.45;
  } else if (m == 4) {
    turn = sin(t * 0.35 + phase) * 1.6;
  } else if (m == 5) {
    float k = fract(t * 0.33 + phase) / 0.32;
    float a = (k - 0.5) * 2.2;
    p = k > 1.0 ? vec3(0.0) : vec3(p.x, p.y * cos(a) - p.z * sin(a) + sin(k * PI) * 2.2, p.y * sin(a) + p.z * cos(a) + a);
  } else if (m == 6) {
    p.x -= p.y * sin(t * 1.2 + phase) * 0.05;
    p.z += p.y * cos(t * 0.9 + phase) * 0.035;
  } else if (m == 7) {
    p.z += sin(t * 0.5 + phase) * 0.25;
  } else {
    if (m != 9) p.y += sin(t * 2.0 + phase) * 0.4;
    if (m != 8) turn = t * 0.6 + phase;
  }
  if (turn != 0.0) {
    float c = cos(turn);
    float s = sin(turn);
    p.xz = vec2(c * p.x + s * p.z, c * p.z - s * p.x);
    n.xz = vec2(c * n.x + s * n.z, c * n.z - s * n.x);
  }
  if (m == 4) p += vec3(sin(t * 0.7 + phase) * 1.1, 2.6 + sin(t * 1.9 + phase) * 0.45, cos(t * 0.9 + phase) * 0.9);
}
`;

export const manyMaterial = (() => {
  const m = toon('#ffffff');
  m.onBeforeCompile = (shader) => {
    painted(shader);
    shader.uniforms.uTime = manyTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${MOVE_GLSL}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tvec3 moved = position;\n\tmoveIt(moved, objectNormal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = moved;');
  };
  return m;
})();

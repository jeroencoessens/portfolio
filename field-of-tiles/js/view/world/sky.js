/** Sun and moon, sky, stars, the glow around the globe, clouds and specks in the air. */
import * as THREE from 'three';
import { NOON, SPACE } from '../../config/look.js';
import { mulberry32 } from '../../sim/planet/rng.js';
import { ADD } from '../copies.js';
import { uniforms } from '../materials.js';
import { Shadows } from './shadows.js';
import { Shape } from '../models/shapes.js';

const SPECKS = 70, STARS = 1400;
const UP = new THREE.Vector3(0, 1, 0);
/** Light for the whole globe, as the camera sees it. */
export const OVER_THE_SHOULDER = new THREE.Vector3(-0.55, 0.5, 0.67).normalize();

/** What faces the sky gets more of the light that comes from everywhere, what faces the ground less, and warmer. */
const FROM_ABOVE = 1.16, FROM_BELOW = new THREE.Color(0.9, 0.82, 0.68);

const { damp, smoothstep } = THREE.MathUtils;
const up = new THREE.Vector3(), side = new THREE.Vector3(), ahead = new THREE.Vector3(), axes = new THREE.Matrix4();
const toLight = new THREE.Vector3(), onGlobe = new THREE.Vector3();
const POLE = 0.999; // so close to it there is no east

/** For things that are infinitely far away. */
const AT_INFINITY = /* glsl */ `
vec4 atInfinity( vec3 direction ) {
  return ( projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( direction * 100.0, 1.0 ) ).xyww;
}
`;
const DOME = {
  vertexShader: /* glsl */ `
varying vec3 vDirection;
${AT_INFINITY}
void main() {
  vDirection = position;
  gl_Position = atInfinity( position );
}
`,
  fragmentShader: /* glsl */ `
uniform vec3 up;
uniform float space;
uniform vec3 horizon;
uniform vec3 top;
uniform vec3 dark;
uniform vec3 light;
uniform vec3 shine;
uniform vec3 sun;    // where it really is
uniform float lamps;
varying vec3 vDirection;

/** How high the clouds along the horizon reach, in round heaps. */
float heaps( vec3 d ) {
  return 0.10 * abs( sin( dot( d, vec3( 3.1, 2.3, -2.9 ) ) ) )
    + 0.05 * abs( sin( dot( d, vec3( -7.7, 8.3, 6.1 ) ) ) )
    + 0.02 * abs( sin( dot( d, vec3( 19.0, -13.0, 17.0 ) ) ) );
}

void main() {
  vec3 d = normalize( vDirection );
  float rise = dot( d, up ), sunny = dot( d, sun );
  vec3 air = mix( horizon, top, smoothstep( -0.25, 0.55, rise ) );
  air += shine * 0.35 * pow( max( sunny, 0.0 ), 6.0 ) * smoothstep( 0.5, 0.0, rise ) * ( 1.0 - space );
  vec3 color = mix( air, dark * ( 0.75 + 0.5 * smoothstep( -1.0, 1.0, d.y ) ), space );
  color += vec3( 1.0, 0.86, 0.6 ) * ( smoothstep( 0.9988, 0.9994, sunny ) + 0.35 * pow( max( sunny, 0.0 ), 180.0 ) );
  float moon = smoothstep( 0.9990, 0.9994, - sunny );
  color += vec3( 0.86, 0.9, 1.0 ) * ( moon + 0.16 * pow( max( - sunny, 0.0 ), 220.0 ) ) * max( space, lamps );
  // Clouds have the colour of the light.
  float height = rise + 0.33, clouds = 1.0 - space;
  color = mix( color, light, 0.22 * clouds * smoothstep( 0.012, 0.0, height - heaps( d * 1.3 ) * 1.3 ) );
  color = mix( color, light, 0.4 * clouds * smoothstep( 0.01, 0.0, height - heaps( d ) ) );
  gl_FragColor = vec4( color, 1.0 );
}
`,
};
const STAR = {
  vertexShader: /* glsl */ `
attribute vec3 color;
attribute float size;
uniform float ratio;
varying vec3 vColor;
${AT_INFINITY}
void main() {
  vColor = color;
  gl_Position = atInfinity( position );
  gl_PointSize = size * ratio;
}
`,
  fragmentShader: /* glsl */ `
uniform float alpha;
varying vec3 vColor;
void main() {
  gl_FragColor = vec4( vColor * smoothstep( 0.5, 0.1, length( gl_PointCoord - 0.5 ) ) * alpha, 1.0 );
}
`,
};
const GLOW = {
  vertexShader: /* glsl */ `
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vNormal = normalize( mat3( modelMatrix ) * normal );
  vec4 world = modelMatrix * vec4( position, 1.0 );
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,
  fragmentShader: /* glsl */ `
uniform float strength;
uniform float night; // how much darker it is there
uniform vec3 color;
uniform vec3 sun;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  float inside = - dot( normalize( vNormal ), normalize( cameraPosition - vWorld ) );
  float height = dot( normalize( vWorld ), sun ), low = height * 5.0;
  vec3 air = mix( color, vec3( 1.0, 0.55, 0.32 ), 0.6 * night * exp( - low * low ) );
  air *= mix( 1.0, smoothstep( -0.35, 0.25, height ), 0.75 * night );
  gl_FragColor = vec4( air * pow( clamp( inside * 1.97, 0.0, 1.0 ), 3.6 ) * strength, 1.0 );
}
`,
};
const SPECK = {
  vertexShader: /* glsl */ `
uniform float time;
uniform float scale;
varying float vAlpha;
void main() {
  vec3 drift = vec3( time * 0.012 + sin( time * 0.3 + position.y * 20.0 ) * 0.02, time * 0.02, time * -0.009 );
  vec3 p = fract( position + drift );
  vAlpha = smoothstep( 0.0, 0.2, p.y ) * smoothstep( 1.0, 0.7, p.y );
  vec4 view = modelViewMatrix * vec4( ( p - vec3( 0.5, 0.0, 0.5 ) ) * vec3( 34.0, 7.0, 34.0 ), 1.0 );
  gl_Position = projectionMatrix * view;
  gl_PointSize = scale * ( 0.05 + position.x * 0.05 ) / - view.z;
}
`,
  fragmentShader: /* glsl */ `
uniform vec3 light;
varying float vAlpha;
void main() {
  float a = smoothstep( 0.5, 0.2, length( gl_PointCoord - 0.5 ) );
  gl_FragColor = vec4( vec3( 1.0, 1.0, 0.92 ) * light, a * vAlpha * 0.6 );
}
`,
};

/** Points from arrays of numbers, by the name of the attribute. */
function points(arrays, material) {
  const g = new THREE.BufferGeometry();
  for (const [name, [values, size]] of Object.entries(arrays)) {
    g.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
  }
  const object = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...material }));
  object.frustumCulled = false;
  return object;
}

export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.#addLights();
    this.#addDome();
    this.#addStars();
    this.#addSpecks();
    /** Where the light on the globe comes from. */
    this.from = OVER_THE_SHOULDER.clone();
    this.glow = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.ShaderMaterial({
      ...GLOW,
      ...ADD,
      uniforms: {
        strength: { value: 0 }, color: { value: new THREE.Color(NOON.haze) }, sun: uniforms.sun, night: uniforms.night,
      },
      side: THREE.BackSide,
    }));
    scene.add(this.dome, this.stars, this.specks, this.glow);
  }

  #addLights() {
    this.sun = new THREE.DirectionalLight();
    this.sun.castShadow = true;
    this.shadows = new Shadows(this.sun);
    this.shade = new THREE.HemisphereLight();
    this.scene.add(this.sun, this.shade);
  }

  #addDome() {
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({
      ...DOME,
      uniforms: {
        ...uniforms,
        up: { value: new THREE.Vector3(0, 1, 0) },
        space: { value: 0 },
        dark: { value: new THREE.Color(SPACE) },
        sun: { value: new THREE.Vector3() },
      },
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
    }));
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
  }

  #addStars() {
    const random = mulberry32(12), direction = new THREE.Vector3();
    const position = [], color = [], size = [];
    for (let i = 0; i < STARS; i++) {
      position.push(...direction.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize());
      const warm = random(), light = 0.45 + random() ** 3 * 0.55;
      color.push(light, light * (0.9 + warm * 0.08), light * (1 - warm * 0.2));
      size.push(1.2 + random() ** 6 * 3.2);
    }
    this.stars = points({ position: [position, 3], color: [color, 3], size: [size, 1] }, {
      ...STAR,
      uniforms: { alpha: { value: 0 }, ratio: { value: 1 } },
      blending: THREE.AdditiveBlending,
    });
    this.stars.renderOrder = -9;
  }

  #addSpecks() {
    const random = mulberry32(3);
    const position = Array.from({ length: SPECKS * 3 }, random);
    this.specks = points({ position: [position, 3] }, {
      ...SPECK,
      uniforms: { time: uniforms.time, light: uniforms.light, scale: { value: 1 } },
    });
  }

  /** Everything that depends on the size of the planet. */
  setPlanet(radius) {
    this.radius = radius;
    this.glow.scale.setScalar(radius * 1.16);
    if (this.clouds) {
      this.clouds.geometry.dispose();
      this.scene.remove(this.clouds);
    }
    const cloud = new Shape()
      .ball(1.6, '#ffffff', { size: [1.4, 0.6, 1], vary: 0.03 })
      .ball(1.2, '#ffffff', { at: [1.8, -0.1, 0.3], size: [1.2, 0.55, 1], vary: 0.03 })
      .ball(1.1, '#ffffff', { at: [-1.8, -0.1, -0.2], size: [1.2, 0.55, 1], vary: 0.03 })
      .ball(0.9, '#ffffff', { at: [0.4, 0.5, 0.1], size: [1.2, 0.7, 1], vary: 0.03 });
    const random = mulberry32(8), count = Math.round(90 * (radius / 300) ** 2);
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true });
    this.clouds = new THREE.InstancedMesh(cloud.build(), material, count);
    this.clouds.frustumCulled = false;
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      o.position.set(random() - 0.5, (random() - 0.5) * 1.6, random() - 0.5)
        .normalize()
        .multiplyScalar(radius + 24 + random() * 6);
      o.lookAt(0, 0, 0);
      o.rotateX(-Math.PI / 2);
      o.rotateY(random() * 6);
      o.scale.setScalar(1.2 + random() * 1.8);
      o.updateMatrix();
      this.clouds.setMatrixAt(i, o.matrix);
    }
    this.scene.add(this.clouds);
  }

  /**
   * @param {{camera:THREE.PerspectiveCamera, player:THREE.Vector3, forward:THREE.Vector3}} o
   * @param {{overview:number, dt:number, time:number, ratio:number}} o `ratio`: pixels of the screen per CSS pixel
   * @param {{daytime:import('../daytime.js').Daytime, real:boolean, night:boolean}} o for the globe: `real` if the sun
   *   stands where it is, not behind the camera, and whether there is a night side
   */
  update({ camera, player, forward, overview, dt, time, ratio, daytime, real, night }) {
    const height = camera.position.length() - this.radius, space = smoothstep(height, 70, 420);
    const dome = this.dome.material.uniforms, stars = this.stars.material.uniforms;
    dome.up.value.copy(camera.position).normalize();
    dome.space.value = space;
    dome.sun.value.copy(this.from);
    stars.alpha.value = Math.max(space, smoothstep(daytime.light.lamps, 0.7, 1) * 0.9);
    stars.ratio.value = ratio;
    this.glow.material.uniforms.strength.value = space * 0.75;
    this.glow.visible = space > 0;
    this.stars.visible = stars.alpha.value > 0;

    this.clouds.rotation.y = time * 0.0025;
    this.clouds.material.opacity = smoothstep(height, 30, 48) * 0.92 * (1 - overview);
    this.clouds.visible = this.clouds.material.opacity > 0.01;

    up.copy(player).normalize();
    this.specks.visible = overview < 0.5 && height < 60;
    this.specks.position.copy(player);
    this.specks.quaternion.setFromUnitVectors(UP, up);
    this.specks.material.uniforms.scale.value = camera.projectionMatrix.elements[5] * ratio * 500;

    this.#light(daytime, player, forward);
    this.sun.shadow.intensity = daytime.light.shadow * (1 - smoothstep(height, 40, 75));
    if (real) onGlobe.copy(daytime.sun);
    else onGlobe.copy(OVER_THE_SHOULDER).transformDirection(camera.matrixWorld);
    this.from.lerp(onGlobe, damp(0, 1, 4, dt)).normalize();
    uniforms.night.value = damp(uniforms.night.value, night ? 1 : 0, 4, dt);
    uniforms.sun.value.copy(this.from).lerp(toLight, 1 - overview).normalize();
  }

  #light({ light, from }, player, forward) {
    this.sun.color.copy(light.sun);
    this.sun.intensity = light.sunPower * Math.PI; // three.js divides by PI
    this.shade.color.copy(light.shade).multiplyScalar(FROM_ABOVE);
    this.shade.groundColor.copy(light.shade).multiply(FROM_BELOW);
    this.shade.intensity = light.shadePower * Math.PI;
    this.shade.position.copy(up);
    if (Math.abs(up.y) < POLE) ahead.copy(UP).addScaledVector(up, -up.y).normalize();
    else ahead.copy(forward);
    toLight.copy(from).transformDirection(axes.makeBasis(side.crossVectors(ahead, up), ahead, up));
    this.sun.position.copy(toLight);
    this.shadows.update(player, up, ahead, toLight);
  }
}

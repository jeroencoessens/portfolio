/** Sun, sky, stars, the glow around the globe, clouds and the specks drifting in the air. */
import * as THREE from 'three';
import { LIGHT, SKY } from '../config/look.js';
import { mulberry32 } from '../sim/rng.js';
import { Shape } from './shapes.js';

const SHADOW_SIZE = 34;

export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.#lights(scene);
    this.#dome(scene);
    this.#stars(scene);
    this.#specks(scene);
    this.glow = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 48),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { strength: { value: 0 }, color: { value: new THREE.Color(SKY.haze) } },
        vertexShader: 'varying vec3 vN; varying vec3 vP; void main() { vN = normalize( mat3( modelMatrix ) * normal ); vec4 w = modelMatrix * vec4( position, 1.0 ); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'uniform float strength; uniform vec3 color; varying vec3 vN; varying vec3 vP; void main() { float d = - dot( normalize( vN ), normalize( cameraPosition - vP ) ); gl_FragColor = vec4( color * pow( clamp( d * 1.97, 0.0, 1.0 ), 3.6 ) * strength, 1.0 ); }',
      }),
    );
    scene.add(this.glow);
    this.anchor = new THREE.Vector3(1e9, 0, 0); // where the shadow camera was last centred
  }

  #lights(scene) {
    // three.js divides by PI in its diffuse shading, so 1 in Unity is PI here.
    this.sun = new THREE.DirectionalLight(LIGHT.sun, LIGHT.sunPower * Math.PI);
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.mapSize.set(2048, 2048);
    s.intensity = LIGHT.shadow;
    s.bias = -0.0004;
    s.normalBias = 0.03;
    s.radius = 2;
    Object.assign(s.camera, { left: -SHADOW_SIZE, right: SHADOW_SIZE, top: SHADOW_SIZE, bottom: -SHADOW_SIZE, near: 1, far: 140 });
    this.shade = new THREE.AmbientLight(LIGHT.shade, LIGHT.shadePower * Math.PI);
    scene.add(this.sun, this.sun.target, this.shade);
  }

  #dome(scene) {
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, depthTest: false,
        uniforms: {
          up: { value: new THREE.Vector3(0, 1, 0) }, space: { value: 0 },
          horizon: { value: new THREE.Color(SKY.horizon) }, top: { value: new THREE.Color(SKY.top) }, dark: { value: new THREE.Color(SKY.space) },
        },
        vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position * 100.0, 1.0 ); gl_Position = p.xyww; }',
        fragmentShader: /* glsl */ `
          uniform vec3 up; uniform float space; uniform vec3 horizon; uniform vec3 top; uniform vec3 dark; varying vec3 vDir;
          void main() {
            vec3 d = normalize( vDir );
            float h = dot( d, up );
            vec3 sky = mix( horizon, top, smoothstep( -0.25, 0.55, h ) );
            vec3 night = dark * ( 0.75 + 0.5 * smoothstep( -1.0, 1.0, d.y ) );
            gl_FragColor = vec4( mix( sky, night, space ), 1.0 );
          }`,
      }),
    );
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
    scene.add(this.dome);
  }

  #stars(scene) {
    const random = mulberry32(12);
    const count = 1400;
    const position = new Float32Array(count * 3), color = new Float32Array(count * 3), size = new Float32Array(count);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      v.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize().toArray(position, i * 3);
      const warm = random();
      const light = 0.45 + random() ** 3 * 0.55;
      color.set([light, light * (0.9 + warm * 0.08), light * (1 - warm * 0.2)], i * 3);
      size[i] = 1.2 + random() ** 6 * 3.2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    this.stars = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { alpha: { value: 0 }, ratio: { value: 1 } },
      vertexShader: 'attribute vec3 color; attribute float size; uniform float ratio; varying vec3 vC; void main() { vC = color; vec4 p = projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( position * 100.0, 1.0 ); gl_Position = p.xyww; gl_PointSize = size * ratio; }',
      fragmentShader: 'uniform float alpha; varying vec3 vC; void main() { float d = length( gl_PointCoord - 0.5 ); gl_FragColor = vec4( vC * smoothstep( 0.5, 0.1, d ) * alpha, 1.0 ); }',
    }));
    this.stars.frustumCulled = false;
    this.stars.renderOrder = -9;
    scene.add(this.stars);
  }

  #specks(scene) {
    const random = mulberry32(3);
    const count = 70;
    const seed = new Float32Array(count * 3);
    for (let i = 0; i < seed.length; i++) seed[i] = random();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(seed, 3));
    this.specks = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { time: { value: 0 }, scale: { value: 1 }, alpha: { value: 0.6 } },
      vertexShader: /* glsl */ `
        uniform float time; uniform float scale; varying float vA;
        void main() {
          vec3 p = fract( position + vec3( time * 0.012, time * 0.02, - time * 0.009 ) + vec3( sin( time * 0.3 + position.y * 20.0 ) * 0.02, 0.0, 0.0 ) );
          vA = smoothstep( 0.0, 0.2, p.y ) * smoothstep( 1.0, 0.7, p.y );
          vec4 view = modelViewMatrix * vec4( ( p - vec3( 0.5, 0.0, 0.5 ) ) * vec3( 34.0, 7.0, 34.0 ), 1.0 );
          gl_Position = projectionMatrix * view;
          gl_PointSize = scale * ( 0.05 + position.x * 0.05 ) / - view.z;
        }`,
      fragmentShader: 'uniform float alpha; varying float vA; void main() { float d = length( gl_PointCoord - 0.5 ); gl_FragColor = vec4( 1.0, 1.0, 0.92, smoothstep( 0.5, 0.2, d ) * vA * alpha ); }',
    }));
    this.specks.frustumCulled = false;
    scene.add(this.specks);
  }

  /** Clouds and glow depend on the size of the planet. */
  setPlanet(radius) {
    this.radius = radius;
    this.glow.scale.setScalar(radius * 1.16);
    if (this.clouds) {
      this.clouds.geometry.dispose();
      this.scene.remove(this.clouds);
    }
    const s = new Shape();
    s.ball(1.6, '#ffffff', { detail: 1, size: [1.4, 0.6, 1], vary: 0.03 });
    s.ball(1.2, '#ffffff', { at: [1.8, -0.1, 0.3], size: [1.2, 0.55, 1], vary: 0.03 });
    s.ball(1.1, '#ffffff', { at: [-1.8, -0.1, -0.2], size: [1.2, 0.55, 1], vary: 0.03 });
    s.ball(0.9, '#ffffff', { at: [0.4, 0.5, 0.1], size: [1.2, 0.7, 1], vary: 0.03 });
    const random = mulberry32(8);
    const count = Math.round(90 * (radius / 300) ** 2);
    this.clouds = new THREE.InstancedMesh(s.build(), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0 }), count);
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      o.position.set(random() - 0.5, (random() - 0.5) * 1.6, random() - 0.5).normalize().multiplyScalar(radius + 24 + random() * 6);
      o.up.set(0, 1, 0);
      o.lookAt(0, 0, 0);
      o.rotateX(-Math.PI / 2);
      o.rotateY(random() * 6);
      o.scale.setScalar(1.2 + random() * 1.8);
      o.updateMatrix();
      this.clouds.setMatrixAt(i, o.matrix);
    }
    this.clouds.frustumCulled = false;
    this.scene.add(this.clouds);
  }

  /**
   * @param {number} dt
   * @param {{camera:THREE.PerspectiveCamera, player:THREE.Vector3, north:THREE.Vector3, overview:number, time:number, pixels:number}} o
   */
  update(dt, { camera, player, north, overview, time, pixels }) {
    const up = player.clone().normalize();
    const height = camera.position.length() - this.radius;
    const space = THREE.MathUtils.smoothstep(height, 70, 420);
    this.dome.material.uniforms.up.value.copy(camera.position).normalize();
    this.dome.material.uniforms.space.value = space;
    this.stars.material.uniforms.alpha.value = space;
    this.stars.material.uniforms.ratio.value = pixels;
    this.stars.visible = space > 0;
    this.glow.material.uniforms.strength.value = space * 0.75;
    this.glow.visible = space > 0;

    this.clouds.rotation.y = time * 0.0025;
    const cloudAlpha = THREE.MathUtils.smoothstep(height, 30, 48) * 0.92 * (1 - overview);
    this.clouds.material.opacity = cloudAlpha;
    this.clouds.visible = cloudAlpha > 0.01;

    this.specks.visible = overview < 0.5 && height < 60;
    this.specks.position.copy(player);
    this.specks.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    this.specks.material.uniforms.time.value = time;
    this.specks.material.uniforms.scale.value = camera.projectionMatrix.elements[5] * pixels * 500;

    // Re-centre the shadows only after some distance. Moving them every frame makes edges crawl.
    if (this.anchor.distanceTo(player) > 5) {
      this.anchor.copy(player);
      const right = new THREE.Vector3().crossVectors(north, up);
      const direction = up.clone().multiplyScalar(0.74).addScaledVector(right, -0.62).addScaledVector(north, 0.3).normalize();
      this.sun.target.position.copy(player);
      this.sun.position.copy(player).addScaledVector(direction, 70);
      this.sun.target.updateMatrixWorld();
    }
    this.sun.shadow.intensity = LIGHT.shadow * (1 - THREE.MathUtils.smoothstep(height, 40, 75));
  }
}

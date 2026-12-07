// The photo scene: the animal's own 3D model (render/creatures.js) in a small diorama of its
// biome, full screen, lit by the real sun. ui/photo-game.js owns the game; this file only draws:
//   • an eye-level camera (like a wildlife photographer) that orbits the animal (yaw = the compass
//     direction you look in) and zooms; the distance fits the animal's size, so a robin and a deer
//     fill the frame alike
//   • a sky dome with the real sun in it (azimuth and altitude from core/world.js): face the sun
//     and you see its glare, put it behind you and the animal's face is lit ("Good light")
//   • clouds by the weather, stars at night, a soft shadow under the animal, a dappled ground and
//     scenery that fits the biome (trees in a forest, reeds by water, rocks on a mountain)
//   • the animal idles and wanders a little, turns to look at you in a "moment", fidgets and looks
//     away when nervous, and dashes off when it escapes
// Its own WebGL renderer on its own canvas; created on first use and kept for the session. Every
// geometry, material and texture is made once and reused, so opening it a thousand times costs
// nothing extra (only the creature's per-tint materials are disposed on close).

import * as THREE from 'three';
import { animateCreature, createCreatureVisual } from './creatures.js';
import { toon } from './toon.js';

const RAD = Math.PI / 180;
const FOV = 38; // vertical, degrees
const SKY_R = 160; // the sky dome, sun and clouds sit this far from the camera
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const lerp = THREE.MathUtils.lerp;
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const UP = new THREE.Vector3(0, 1, 0);
const TMP = { off: new THREE.Vector3(), target: new THREE.Vector3(), subject: new THREE.Vector3(), obj: new THREE.Object3D(), reedTint: new THREE.Color('#c9b46a') }; // no garbage per frame

/** A small canvas drawn once, as a texture. */
function canvasTexture(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A soft radial blob: the shadow, the sun's glow. */
const radial = (stops) =>
  canvasTexture(128, 128, (g, w, h) => {
    const grad = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    for (const [at, color] of stops) grad.addColorStop(at, color);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });

/** Seeded random (the same scene for the same spawn). */
function seeded(seed) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Scenery mix per biome: shares of [tree, pine, bush, rock, reed]. Unknown biomes use park.
const SCENERY = {
  forest: [0.42, 0.33, 0.15, 0.1, 0],
  park: [0.4, 0.05, 0.4, 0.15, 0],
  meadow: [0.18, 0.02, 0.45, 0.15, 0.2],
  wetland: [0.15, 0, 0.25, 0.1, 0.5],
  water: [0.15, 0, 0.25, 0.15, 0.45],
  beach: [0, 0, 0.2, 0.45, 0.35],
  farmland: [0.2, 0, 0.45, 0.15, 0.2],
  mountain: [0, 0.3, 0.15, 0.55, 0],
  urban: [0.35, 0.05, 0.45, 0.15, 0],
};
const CLOUDS = { clear: 5, cloudy: 13, rain: 15, storm: 15, snow: 13, fog: 0 };
const PROPS = 150; // scenery pieces around the animal

export class Viewfinder {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#dfe6ea', 20, 80);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 400);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#55704f', 1.1);
    this.sun = new THREE.DirectionalLight('#ffffff', 2.6);
    this.scene.add(this.hemi, this.sun, this.sun.target);

    // The sky travels with the camera, so it's always "infinitely" far away.
    this.sky = new THREE.Group();
    this.skyCanvas = document.createElement('canvas');
    this.skyCanvas.width = 4;
    this.skyCanvas.height = 256;
    this.skyTex = new THREE.CanvasTexture(this.skyCanvas);
    this.skyTex.colorSpace = THREE.SRGBColorSpace;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(SKY_R + 20, 32, 16),
      new THREE.MeshBasicMaterial({ map: this.skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    dome.renderOrder = -10;
    this.glow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: radial([[0, 'rgba(255,255,255,1)'], [0.08, 'rgba(255,255,240,1)'], [0.2, 'rgba(255,240,200,0.45)'], [0.55, 'rgba(255,220,170,0.12)'], [1, 'rgba(255,220,170,0)']]),
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      })
    );
    this.glow.renderOrder = -9;
    this.clouds = new THREE.Group();
    this.cloudMat = new THREE.MeshBasicMaterial({
      map: canvasTexture(256, 128, (g, w, h) => {
        for (const [x, y, r] of [[0.3, 0.62, 0.26], [0.5, 0.5, 0.32], [0.7, 0.6, 0.24], [0.42, 0.68, 0.22], [0.6, 0.7, 0.22]]) {
          const grad = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w);
          grad.addColorStop(0, 'rgba(255,255,255,0.95)');
          grad.addColorStop(0.55, 'rgba(255,255,255,0.6)');
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = grad;
          g.fillRect(0, 0, w, h);
        }
      }),
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    this.cloudGeo = new THREE.PlaneGeometry(1, 1);
    this.stars = this.#makeStars();
    this.sky.add(dome, this.glow, this.clouds, this.stars);
    this.scene.add(this.sky);

    // A dappled ground, so it reads as grass (or snow) instead of a flat colour.
    const groundTex = canvasTexture(256, 256, (g, w, h) => {
      g.fillStyle = '#ececec';
      g.fillRect(0, 0, w, h);
      const rnd = seeded(7);
      for (let i = 0; i < 140; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 6 + rnd() * 26;
        const light = rnd() < 0.5;
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, light ? 'rgba(255,255,255,0.5)' : 'rgba(150,150,150,0.35)');
        grad.addColorStop(1, 'rgba(236,236,236,0)');
        g.fillStyle = grad;
        // Draw wrapped copies so the texture tiles without seams.
        for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    });
    groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(26, 26);
    groundTex.anisotropy = 4;
    this.groundMat = toon('#7fbf6a', { map: groundTex });
    this.ground = new THREE.Mesh(new THREE.CircleGeometry(140, 64).rotateX(-Math.PI / 2), this.groundMat);
    this.scene.add(this.ground);

    // A soft shadow under the animal (the map's shadow decal needs the map's two-pass render).
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: radial([[0, 'rgba(0,0,0,0.5)'], [0.5, 'rgba(0,0,0,0.28)'], [1, 'rgba(0,0,0,0)']]),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    this.shadow.position.y = 0.01;
    this.scene.add(this.shadow);

    // Scenery: shared shapes and materials, re-tinted for each biome.
    const up = (geo) => geo.translate(0, 0.5, 0); // base at y = 0
    this.geo = {
      crown: new THREE.IcosahedronGeometry(1, 0),
      cone: up(new THREE.ConeGeometry(1, 1, 7)),
      trunk: up(new THREE.CylinderGeometry(0.1, 0.15, 1, 6)),
      rock: new THREE.DodecahedronGeometry(1, 0),
      blade: up(new THREE.ConeGeometry(0.05, 1, 4)),
    };
    this.mat = { bush: toon('#5f9f50'), crown: toon('#4f8f45'), pine: toon('#2f6b45'), trunk: toon('#7a5a3c'), rock: toon('#a39e93'), reed: toon('#8fae5a') };
    // One instanced mesh per shape and material: a dense ring of scenery in a handful of draw calls.
    this.props = {};
    for (const [name, geo, mat, max] of [
      ['trunk', this.geo.trunk, this.mat.trunk, PROPS],
      ['crown', this.geo.crown, this.mat.crown, PROPS],
      ['pine', this.geo.cone, this.mat.pine, PROPS],
      ['bush', this.geo.crown, this.mat.bush, PROPS],
      ['rock', this.geo.rock, this.mat.rock, PROPS],
      ['reed', this.geo.blade, this.mat.reed, PROPS * 7],
    ]) {
      const m = new THREE.InstancedMesh(geo, mat, max);
      m.count = 0;
      m.frustumCulled = false; // the instances surround the camera
      this.props[name] = m;
      this.scene.add(m);
    }

    this.v = { yaw: 0, zoom: 0.35 };
    this.look = new THREE.Vector3();
    this.dist = 6;
  }

  /** A few hundred stars on the upper half of the dome (shown at night). */
  #makeStars() {
    const rnd = seeded(42);
    const pos = [];
    for (let i = 0; i < 700; i++) {
      const az = rnd() * Math.PI * 2;
      const el = Math.asin(0.08 + rnd() * 0.92);
      pos.push(Math.sin(az) * Math.cos(el) * SKY_R, Math.sin(el) * SKY_R, -Math.cos(az) * Math.cos(el) * SKY_R);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0.9, fog: false, depthWrite: false }));
    pts.renderOrder = -9;
    return pts;
  }

  /**
   * @param {{entry:object, ground:string, sky:string, horizon:string, snowy:boolean, night:boolean, weather?:string,
   *          biome?:string, sun:{azimuth:number, altitude:number}, yawDeg:number, seed:number, still?:boolean}} o
   *   still: a plant, tree or fungus: it stays where it is and doesn't turn (only sways)
   */
  open(o) {
    this.clear();
    this.still = !!o.still;
    this.night = o.night;
    this.#paintSky(o);
    this.scene.fog.color.set(o.horizon);
    this.groundMat.color.set(o.snowy ? '#f4f8fb' : o.ground).multiplyScalar(o.night ? 0.6 : o.snowy ? 1 : 1.08);

    // Light from the real sun (or a dim blue moon-ish light when the sun is down).
    this.sunUp = o.sun.altitude > -4;
    const alt = Math.max(8, o.sun.altitude) * RAD;
    const az = o.sun.azimuth * RAD;
    this.sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
    this.sun.color.set(this.sunUp ? (o.sun.altitude < 10 ? '#ffd2a0' : '#fff6e8') : '#9db4ff');
    this.sun.intensity = this.sunUp ? 2.8 : 0.8;
    this.hemi.intensity = this.sunUp ? 1.1 : 0.55;
    this.hemi.color.set(o.night ? '#9fb3e0' : '#ffffff'); // moonlit blue at night
    this.hemi.groundColor.set(o.night ? '#1d2a24' : '#55704f');
    // The sun you can see: its real altitude (just above the horizon at the lowest).
    const seen = Math.max(1.5, o.sun.altitude) * RAD;
    this.glowDir = new THREE.Vector3(Math.sin(az) * Math.cos(seen), Math.sin(seen), -Math.cos(az) * Math.cos(seen));
    this.glow.visible = o.sun.altitude > -3;
    this.glow.material.color.set(o.sun.altitude < 10 ? '#ffc58a' : '#fff4d6');
    this.glow.scale.setScalar(o.sun.altitude < 10 ? 58 : 44);
    this.stars.visible = !!o.night;
    this.#paintClouds(o);

    this.entry = o.entry;
    this.visual = createCreatureVisual(o.entry, { known: true, worldScale: 1, seed: o.seed, showRing: false });
    const c = this.visual.creature;
    const box = new THREE.Box3().setFromObject(c.body); // the animal itself, not its ground decals
    const size = box.getSize(new THREE.Vector3());
    this.h = Math.max(0.3, box.max.y);
    this.w = Math.max(0.3, size.x, size.z);
    this.hover = c.motion === 'float' ? 2.6 : 0; // bats and butterflies fly
    this.visual.root.rotation.y = Math.PI + (o.yawDeg + 30 * (Math.random() - 0.5)) * -RAD; // roughly facing you
    this.scene.add(this.visual.root);
    this.shadow.scale.set(this.w * 1.25, 1, this.w * 1.25);

    this.pos = new THREE.Vector2(0, 0); // where it wanders (x, z)
    this.wander = { to: new THREE.Vector2(0, 0), at: 0 };
    this.dash = 0; // > 0 while escaping and coming back
    this.t = 0;
    this.v = { yaw: o.yawDeg * RAD, zoom: 0.35 };
    this.resize();
    this.dist = this.#fitDistance(0.35);
    this.look.set(0, this.hover + this.h * 0.5, 0);
    this.#scenery(o);
  }

  /** The sky: the zenith colour, fading to the horizon colour (the fog matches it, so the ground's edge melts in). */
  #paintSky(o) {
    const g = this.skyCanvas.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, o.sky);
    grad.addColorStop(0.36, o.sky);
    grad.addColorStop(0.5, o.horizon);
    grad.addColorStop(1, o.horizon);
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 256);
    this.skyTex.needsUpdate = true;
  }

  /** Clouds low around the horizon: more and greyer in bad weather, none at night or in fog. */
  #paintClouds(o) {
    this.clouds.clear();
    const n = o.night ? 0 : CLOUDS[o.weather] ?? 6;
    const grey = o.weather === 'rain' || o.weather === 'storm';
    this.cloudMat.color.set(grey ? '#aeb8c0' : o.weather === 'cloudy' || o.weather === 'snow' ? '#eef2f5' : '#ffffff');
    this.cloudMat.opacity = grey ? 0.95 : 0.85;
    const rnd = seeded(o.seed + 17);
    for (let i = 0; i < n; i++) {
      const az = rnd() * Math.PI * 2;
      const el = (2 + rnd() * 16) * RAD;
      const m = new THREE.Mesh(this.cloudGeo, this.cloudMat);
      m.position.set(Math.sin(az) * Math.cos(el) * SKY_R, Math.sin(el) * SKY_R, -Math.cos(az) * Math.cos(el) * SKY_R);
      const w = 40 + rnd() * 50;
      m.scale.set(w, w * (0.38 + rnd() * 0.18), 1);
      m.lookAt(0, m.position.y, 0);
      m.renderOrder = -8;
      this.clouds.add(m);
    }
  }

  /** Trees, bushes, rocks and reeds in a ring beyond where the camera can go, tinted like the biome. */
  #scenery(o) {
    let mix = SCENERY[o.biome] || SCENERY.park;
    // Studying a tree: mostly bushes around it, so the subject isn't lost among look-alikes.
    if (o.entry?.group === 'tree') mix = [mix[0] * 0.25, mix[1] * 0.25, mix[2] + (mix[0] + mix[1]) * 0.75, mix[3], mix[4]];
    const green = new THREE.Color(o.snowy ? '#e9f0f5' : o.ground);
    this.mat.bush.color.copy(green).multiplyScalar(o.snowy ? 0.96 : 0.72);
    this.mat.crown.color.copy(green).multiplyScalar(o.snowy ? 0.92 : 0.62);
    this.mat.pine.color.set(o.snowy ? '#dfe8ee' : '#2f6b45');
    this.mat.reed.color.copy(green).lerp(TMP.reedTint, 0.45);
    const near = this.#fitDistance(0) + 4; // never between the camera and the animal
    const rnd = seeded(o.seed);
    for (const m of Object.values(this.props)) m.count = 0;
    const obj = TMP.obj;
    const put = (name, x, z, sx, sy, sz = sx, y = 0) => {
      const m = this.props[name];
      if (m.count >= m.instanceMatrix.count) return;
      obj.position.set(x, y, z);
      obj.rotation.set(0, rnd() * Math.PI * 2, 0);
      obj.scale.set(sx, sy, sz);
      obj.updateMatrix();
      m.setMatrixAt(m.count++, obj.matrix);
    };
    for (let i = 0; i < PROPS; i++) {
      const a = rnd() * Math.PI * 2;
      const r = near + rnd() ** 1.4 * 40; // denser close in, thinning out toward the horizon
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      let pick = rnd();
      let kind = 0;
      while (kind < mix.length - 1 && pick >= mix[kind]) pick -= mix[kind++];
      const s = 0.7 + rnd() * 0.8;
      if (kind === 0) {
        put('trunk', x, z, s, 2.2 * s);
        put('crown', x, z, 1.6 * s, 1.5 * s, 1.6 * s, 2.6 * s);
      } else if (kind === 1) {
        put('trunk', x, z, s * 0.8, 1.2 * s);
        put('pine', x, z, 1.4 * s, 4.2 * s, 1.4 * s, 0.8 * s);
      } else if (kind === 2) put('bush', x, z, 1.1 * s, 0.7 * s, 1.1 * s, 0.3 * s);
      else if (kind === 3) put('rock', x, z, 0.7 * s, 0.5 * s, 0.8 * s, 0.15);
      else for (let k = 0; k < 7; k++) put('reed', x + (rnd() - 0.5) * 1.6, z + (rnd() - 0.5) * 1.6, 1, 0.8 + rnd() * 0.9);
    }
    for (const m of Object.values(this.props)) m.instanceMatrix.needsUpdate = true;
  }

  /** How far the camera stands: the animal fills 24 % (wide) to 66 % (close) of the screen's narrow side. */
  #fitDistance(zoom) {
    const fill = lerp(0.24, 0.66, zoom);
    const tanV = Math.tan((FOV / 2) * RAD);
    const tanH = tanV * this.camera.aspect;
    return Math.max(1.2, this.h / 2 / (tanV * fill), this.w / 2 / (tanH * fill));
  }

  /** yaw: compass direction the camera looks (degrees); zoom: 0 wide … 1 close. */
  setView(yawDeg, zoom) {
    this.v.yaw = yawDeg * RAD;
    this.v.zoom = Math.min(1, Math.max(0, zoom));
  }

  /** Degrees between "straight behind the camera" and the sun's azimuth (0 = sun right behind you). */
  sunBehindDeg() {
    const sunAz = Math.atan2(this.sunDir.x, -this.sunDir.z);
    return Math.abs(wrapPi(sunAz - (this.v.yaw + Math.PI))) / RAD;
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth;
    const h = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /**
   * @param {number} dt
   * @param {{moment:boolean, nervous:number, escaping:boolean}} s
   */
  update(dt, s) {
    if (!this.visual) return;
    this.t += dt;
    const t = this.t;
    const c = this.visual.creature;
    const root = this.visual.root;

    // Wander a little around the middle; dash off when escaping; come back after. Plants stay put.
    if (this.still) {
      // nothing: it grows where it grows
    } else if (s.escaping) {
      this.dash += dt;
      this.pos.x += Math.sin(this.v.yaw) * dt * 9; // away from the camera (x, z)
      this.pos.y -= Math.cos(this.v.yaw) * dt * 9;
    } else {
      if (this.dash > 0) {
        this.pos.multiplyScalar(Math.exp(-dt * 2.4)); // walk back in
        if (this.pos.length() < 0.3) this.dash = 0;
      } else if (t > this.wander.at) {
        const r = 0.6 + 0.6 * s.nervous;
        this.wander.to.set((Math.random() - 0.5) * 2 * r, (Math.random() - 0.5) * 2 * r);
        this.wander.at = t + 2 + Math.random() * 3;
      }
      if (!this.dash) this.pos.lerp(this.wander.to, damp(0.8, dt));
    }
    root.position.set(this.pos.x, 0, this.pos.y);

    // Facing: toward you in a moment, away when nervous or escaping, otherwise a calm look around.
    const toCamera = Math.PI - this.v.yaw; // rotation.y that faces the camera
    let want = toCamera + Math.sin(t * 0.3) * 0.9;
    if (s.moment) want = toCamera;
    else if (s.escaping) want = -this.v.yaw;
    else if (s.nervous > 0.75) want = toCamera + Math.PI * 0.7;
    if (!this.still) root.rotation.y += wrapPi(want - root.rotation.y) * damp(s.moment || s.escaping ? 8 : 2, dt);

    c.body.position.set(0, 0, 0);
    c.body.rotation.set(0, 0, 0);
    c.body.scale.set(1, 1, 1);
    c.body.visible = true;
    animateCreature(c, t, s.escaping || this.dash > 0);
    if (c.motion === 'jump') {
      // Fish leap now and then (lower than on the map, so the ring doesn't jump about); between
      // leaps they stay at the surface, where the photo can see them.
      if (c.body.visible) {
        c.body.position.y *= 0.4;
        c.body.position.z *= 0.5;
      } else {
        c.body.visible = true;
        c.body.position.set(0, 0.04 + Math.sin(t * 2.2) * 0.04, 0);
        c.body.rotation.z = Math.sin(t * 1.4) * 0.08;
      }
    }
    if (c.motion === 'float') {
      c.body.position.x *= 0.5; // flutter around less than on the map, so it stays in frame
      c.body.position.z *= 0.5;
    }
    if (s.moment) c.body.scale.set(1.04, 1.1, 1.04); // stands tall, looks at you
    if (s.nervous > 0.75 && !s.escaping) c.body.position.x += Math.sin(t * 40) * 0.025; // fidgets

    // The shadow follows the animal, smaller and fainter the higher it hops (fliers get a faint one).
    const lift = Math.max(0, c.body.position.y - this.hover);
    const off = TMP.off.set(c.body.position.x, 0, c.body.position.z).applyAxisAngle(UP, root.rotation.y);
    this.shadow.position.set(this.pos.x + off.x, 0.01, this.pos.y + off.z);
    const k = this.hover ? 0.45 : Math.max(0.35, 1 - lift / (this.h * 2 + 0.5));
    this.shadow.scale.set(this.w * 1.25 * k, 1, this.w * 1.25 * k);
    this.shadow.material.opacity = this.hover ? 0.35 : k;

    // Camera: at eye level, a little above the animal, at the distance that fits it in frame.
    this.dist += (this.#fitDistance(this.v.zoom) - this.dist) * damp(7, dt);
    const target = TMP.target.set(this.pos.x * 0.7, this.hover + this.h * 0.5, this.pos.y * 0.7);
    this.look.lerp(target, damp(this.dash > 0 ? 1.5 : 4, dt));
    const camY = Math.max(0.22, this.look.y + this.dist * 0.11);
    this.camera.position.set(this.look.x - Math.sin(this.v.yaw) * this.dist, camY, this.look.z + Math.cos(this.v.yaw) * this.dist);
    this.camera.lookAt(this.look);
    this.scene.fog.near = this.dist + 6;
    this.scene.fog.far = this.dist + 70;

    // The sky stays with the camera; the sun's glow faces it; clouds drift.
    this.sky.position.copy(this.camera.position);
    this.glow.position.copy(this.glowDir).multiplyScalar(SKY_R);
    this.glow.quaternion.copy(this.camera.quaternion);
    this.clouds.rotation.y += dt * 0.004;
    this.renderer.render(this.scene, this.camera);
  }

  /** Where the animal is on screen and how big (CSS px), for the focus ring. */
  subjectOnScreen() {
    if (!this.visual) return null;
    const p = this.visual.creature.body.getWorldPosition(TMP.subject);
    p.y += this.h * 0.5;
    const d = p.distanceTo(this.camera.position);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const a = p.project(this.camera);
    const radius = (0.5 * Math.max(this.h, this.w * 0.8)) / (d * Math.tan((FOV / 2) * RAD)); // in half-screens
    return { x: ((a.x + 1) / 2) * w, y: ((1 - a.y) / 2) * h, r: (radius * h) / 2 };
  }

  /** The photo you just took: a square around the animal, as a small JPEG data URL (renders a frame first). */
  capture() {
    this.renderer.render(this.scene, this.camera);
    try {
      const src = this.canvas;
      const W = src.width;
      const H = src.height;
      const side = Math.round(Math.min(W, H) * 0.82); // a little tighter than the screen: the animal reads bigger on the polaroid
      const sub = this.subjectOnScreen();
      const k = W / (src.clientWidth || W);
      const cx = sub ? sub.x * k : W / 2;
      const cy = sub ? sub.y * k : H / 2;
      const sx = Math.min(W - side, Math.max(0, cx - side / 2));
      const sy = Math.min(H - side, Math.max(0, cy - side / 2));
      this.print ??= document.createElement('canvas');
      this.print.width = this.print.height = 560;
      this.print.getContext('2d').drawImage(src, sx, sy, side, side, 0, 0, 560, 560);
      return this.print.toDataURL('image/jpeg', 0.86);
    } catch {
      return null;
    }
  }

  /** Remove the animal (its shared geometry stays cached in creatures.js). */
  clear() {
    if (!this.visual) return;
    this.scene.remove(this.visual.root);
    for (const m of this.visual.extraMaterials || []) m.dispose();
    this.visual = null;
  }

  /** For tests: what the GPU holds (should stay flat however often the scene opens). */
  get memory() {
    return { ...this.renderer.info.memory, programs: this.renderer.info.programs?.length ?? 0 };
  }
}

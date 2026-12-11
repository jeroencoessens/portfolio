// The photo scene: the animal's own 3D model (render/creatures.js) in a small diorama of its
// biome, full screen, lit by the real sun. ui/photo-game.js owns the game; this file only draws:
//   • an eye-level camera (like a wildlife photographer) that orbits the animal (yaw = the compass
//     direction you look in) and zooms; the distance fits the animal's size, so a robin and a deer
//     fill the frame alike. Orbiting moves the scenery and the sun, not the animal
//   • a sky dome with the real sun in it (azimuth and altitude from core/world.js): face the sun
//     and you see its glare, put it behind you and the animal's face is lit ("Good light")
//   • clouds by the weather, stars and a moon at night, a soft shadow under the animal, and the
//     layered seasonal backdrop (render/photo-backdrop.js, ported from the Unity app): ground, hills,
//     mountains or a town edge, water, tree lines, flowers, rain and snow, by biome, season, weather
//     and time of day, with a haze toward the horizon
//   • the animal stays put (build 13): it keeps the heading it opened with and idles in place; a
//     "moment" is a pose (it stands tall), a nervous one fidgets. No turning, wandering or dashing:
//     a startle is shown by the photo game (a blurred shot), not here
//   • its look: the skin's tint (core/skins.js), and twinkling stars around a shiny
// Its own WebGL renderer on its own canvas; created on first use and kept for the session. Every
// geometry, material and texture is made once and reused, so opening it a thousand times costs
// nothing extra (only the creature's per-tint materials are disposed on close).

import * as THREE from 'three';
import { animateCreature, createCreatureVisual } from './creatures.js';
import { PhotoBackdrop } from './photo-backdrop.js';
import { smoothingFactor as damp, wrapPi } from '../core/geo.js';

const RAD = Math.PI / 180;
const FOV = 38; // vertical, degrees
const SKY_R = 160; // the sky dome, sun and clouds sit this far from the camera
const lerp = THREE.MathUtils.lerp;
const UP = new THREE.Vector3(0, 1, 0);
const REF_DIST = 12; // the backdrop's reference metres: the camera stands this far away at the opening zoom
const FOG_START = 10; // the haze starts this far (reference metres) past the camera's distance
const TMP = { off: new THREE.Vector3(), target: new THREE.Vector3(), subject: new THREE.Vector3(), moon: new THREE.Vector3(), z: new THREE.Vector3(0, 0, 1) }; // no garbage per frame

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

const CLOUDS = { clear: 5, cloudy: 13, rain: 15, storm: 15, snow: 13, fog: 0 };
const SPARKLES = 7; // a shiny's twinkling stars
const MOUNTAIN_FAR = 520; // reference metres: the far mountains (render/photo-backdrop.js) stand inside this

export class Viewfinder {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.autoClear = false; // two passes: the sky, then the scene over it (#render)
    this.scene = new THREE.Scene();
    this.skyScene = new THREE.Scene(); // drawn first, so the landscape covers it however far out that stands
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
    this.dome = dome;
    this.stars = this.#makeStars();
    // A pale moon at night, high across the sky from where the sun went down.
    this.moon = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(255,250,232,1)'], [0.45, 'rgba(255,250,232,1)'], [0.62, 'rgba(255,250,232,0.25)'], [1, 'rgba(255,250,232,0)']]), transparent: true, depthWrite: false, fog: false })
    );
    this.moon.renderOrder = -9;
    this.sky.add(dome, this.glow, this.clouds, this.stars, this.moon);
    this.skyScene.add(this.sky);

    // The ground, landscape, water, scenery and weather around the animal (built once).
    this.backdrop = new PhotoBackdrop(this.scene);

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

    // A shiny's sparkle: a few twinkling stars around the animal (made once; shown for shinies).
    this.sparkles = new THREE.Group();
    const star = new THREE.OctahedronGeometry(1, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: '#fff3b0', fog: false });
    for (let i = 0; i < SPARKLES; i++) this.sparkles.add(new THREE.Mesh(star, starMat));
    this.sparkles.visible = false;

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
   *          biome?:string, season?:string, daylight?:string, zone?:string, frosty?:boolean, water?:string,
   *          sun:{azimuth:number, altitude:number}, yawDeg:number, seed:number, still?:boolean,
   *          tint?:string, shiny?:boolean}} o
   *   season, daylight, zone, frosty, water: the world now, for the backdrop (render/photo-backdrop.js);
   *   still: a plant, tree or fungus (it only sways; animals stay put too now, so nothing differs here);
   *   tint: its skin's colour; shiny: stars around it
   */
  open(o) {
    this.clear();
    this.night = o.night;

    // The animal first (its size sets the scale of everything else).
    this.entry = o.entry;
    this.visual = createCreatureVisual(o.entry, { known: true, worldScale: 1, seed: o.seed, showRing: false, tint: o.tint });
    const c = this.visual.creature;
    const box = new THREE.Box3().setFromObject(c.body); // the animal itself, not its ground decals
    const size = box.getSize(new THREE.Vector3());
    this.h = Math.max(0.3, box.max.y);
    this.w = Math.max(0.3, size.x, size.z);
    this.hover = c.motion === 'float' ? 2.6 : 0; // bats and butterflies fly
    // Its heading for the whole encounter: a three-quarter view of you as you open (seeded per spawn).
    const rnd = seeded(o.seed + 5);
    const side = rnd() < 0.5 ? -1 : 1;
    this.visual.root.rotation.y = Math.PI - o.yawDeg * RAD + side * (15 + 30 * rnd()) * RAD;
    this.scene.add(this.visual.root);
    this.shadow.scale.set(this.w * 1.25, 1, this.w * 1.25);
    this.shadow.position.set(0, 0.01, 0);

    // A shiny: stars around it, in the body's own space (they follow a hop or a flutter).
    this.sparkles.visible = !!o.shiny;
    if (o.shiny) {
      c.body.add(this.sparkles);
      this.sparkR = Math.max(this.w, this.h) * 0.62;
      this.sparkS = Math.max(this.w, this.h) * 0.045;
    }
    this.t = 0;
    this.v = { yaw: o.yawDeg * RAD, zoom: 0.35 };
    this.resize();
    this.dist = this.#fitDistance(0.35);
    this.look.set(0, this.hover + this.h * 0.5, 0);

    // The backdrop, laid out in reference metres and scaled so the camera's opening distance is
    // REF_DIST: the same picture round a beetle and a deer. Fish and waterbirds stand in the water.
    this.k = this.dist / REF_DIST;
    const swimmer = c.motion === 'jump' || o.entry.art === 'fish';
    const style = this.backdrop.paint(o, {
      seed: o.seed,
      scale: this.k,
      subjectRadius: this.w * 0.5,
      clearRadius: this.#fitDistance(0) / this.k + 3,
      aquatic: swimmer || o.entry.art === 'waterbird',
      swimmer,
      group: o.entry.group,
    });
    this.style = style;
    this.shadowY = 0.01 + this.backdrop.waterUnderSubject; // on the water for a swimmer
    this.camera.far = Math.max(400, MOUNTAIN_FAR * this.k + this.dist * 2);
    this.camera.near = Math.max(0.05, this.dist * 0.008);
    this.camera.updateProjectionMatrix();
    this.#paintSky(style);
    this.scene.fog.color.set(style.horizon);

    // Light from the real sun (or a dim blue moon-ish light when the sun is down), softer under cloud.
    this.sunUp = o.sun.altitude > -4;
    const alt = Math.max(8, o.sun.altitude) * RAD;
    const az = o.sun.azimuth * RAD;
    this.sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
    this.sun.color.set(this.sunUp ? (o.sun.altitude < 10 ? '#ffd2a0' : '#fff6e8') : '#9db4ff');
    this.sunIntensity = (this.sunUp ? 2.8 : 0.8) * style.sunStrength;
    this.sun.intensity = this.sunIntensity;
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
    // The moon: high, across the sky from where the sun went down (hidden by cloud, rain and fog).
    this.moon.visible = !!o.night && !['fog', 'rain', 'storm'].includes(o.weather);
    if (this.moon.visible) {
      const ax = -Math.sin(az);
      const az2 = Math.cos(az);
      const e = 38 * RAD;
      TMP.moon.set(ax * Math.cos(e), Math.sin(e), az2 * Math.cos(e)).multiplyScalar(SKY_R);
      this.moon.position.copy(TMP.moon);
      this.moon.quaternion.setFromUnitVectors(TMP.z, TMP.moon.normalize().negate());
      this.moon.scale.setScalar(9);
    }
    this.dome.material.color.setScalar(1);
    this.#paintClouds(o);
  }

  /** The sky: the zenith colour down to `skyFromDeg` above the horizon, fading to the horizon colour there
   *  (the haze matches it, so the far hills melt in). */
  #paintSky(style) {
    const g = this.skyCanvas.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    const top = (90 - style.skyFromDeg) / 180; // canvas row ↔ elevation: 0 = zenith, 0.5 = the horizon
    grad.addColorStop(0, style.sky);
    grad.addColorStop(top, style.sky);
    grad.addColorStop(0.5, style.horizon);
    grad.addColorStop(1, style.horizon);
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
   * @param {{moment:boolean, nervous:number}} s
   */
  update(dt, s) {
    if (!this.visual) return;
    this.t += dt;
    const t = this.t;
    const c = this.visual.creature;
    const root = this.visual.root;

    // It stays where it is and keeps its heading (root untouched since open): it only idles in place.
    c.body.position.set(0, 0, 0);
    c.body.rotation.set(0, 0, 0);
    c.body.scale.set(1, 1, 1);
    c.body.visible = true;
    animateCreature(c, t);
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
    if (s.moment) c.body.scale.set(1.04, 1.1, 1.04); // a moment: it stands tall (the pose; it doesn't turn)
    if (s.nervous > 0.75) c.body.position.x += Math.sin(t * 40) * 0.025; // fidgets
    if (this.sparkles.visible) this.#twinkle(t);

    // The shadow follows the animal, smaller and fainter the higher it hops (fliers get a faint one).
    const lift = Math.max(0, c.body.position.y - this.hover);
    const off = TMP.off.set(c.body.position.x, 0, c.body.position.z).applyAxisAngle(UP, root.rotation.y);
    this.shadow.position.set(off.x, this.shadowY, off.z);
    const k = this.hover ? 0.45 : Math.max(0.35, 1 - lift / (this.h * 2 + 0.5));
    this.shadow.scale.set(this.w * 1.25 * k, 1, this.w * 1.25 * k);
    this.shadow.material.opacity = this.hover ? 0.35 : k;

    // Camera: at eye level, a little above the animal, at the distance that fits it in frame.
    this.dist += (this.#fitDistance(this.v.zoom) - this.dist) * damp(7, dt);
    const target = TMP.target.set(0, this.hover + this.h * 0.5, 0);
    this.look.lerp(target, damp(4, dt));
    const camY = Math.max(0.22, this.look.y + this.dist * 0.11);
    this.camera.position.set(this.look.x - Math.sin(this.v.yaw) * this.dist, camY, this.look.z + Math.cos(this.v.yaw) * this.dist);
    this.camera.lookAt(this.look);
    // A haze from a little past the animal to the horizon (far in clear air, close in fog), in the
    // horizon's colour, so the far hills fade toward the sky.
    this.scene.fog.near = this.dist + FOG_START * this.k;
    this.scene.fog.far = Math.max(this.scene.fog.near + 20, this.style.horizonM * this.k);

    // The sky stays with the camera; the sun's glow faces it; clouds drift.
    this.sky.position.copy(this.camera.position);
    this.glow.position.copy(this.glowDir).multiplyScalar(SKY_R);
    this.glow.quaternion.copy(this.camera.quaternion);
    this.clouds.rotation.y += dt * 0.004;
    // Rain or snow in front of the lens; a storm's lightning brightens the sky and the light.
    this.backdrop.tick(dt, this.camera);
    if (this.style.storm) {
      const f = this.backdrop.flash;
      this.dome.material.color.setScalar(1 + f * 0.7);
      this.sun.intensity = this.sunIntensity * (1 + f * 1.4);
    }
    this.#render();
  }

  /** Two passes: the sky (no depth), then the scene over it, so the far landscape always covers the sky. */
  #render() {
    this.renderer.clear();
    this.renderer.render(this.skyScene, this.camera);
    this.renderer.clearDepth();
    this.renderer.render(this.scene, this.camera);
  }

  /** A shiny's stars circle slowly around the animal and twinkle (body space, so they follow it). */
  #twinkle(t) {
    const n = this.sparkles.children.length;
    this.sparkles.children.forEach((m, i) => {
      const a = t * 0.5 + (i / n) * Math.PI * 2;
      const y = this.h * (0.3 + 0.6 * ((i * 0.37) % 1)) + Math.sin(t * 1.3 + i) * this.h * 0.06;
      m.position.set(Math.cos(a) * this.sparkR, y, Math.sin(a) * this.sparkR);
      m.rotation.set(0, t * 2 + i, 0.6);
      m.scale.setScalar(this.sparkS * (0.25 + 0.75 * Math.max(0, Math.sin(t * 3.4 + i * 1.7))));
    });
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
    this.#render();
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
    this.sparkles.removeFromParent(); // kept for the next shiny
    this.sparkles.visible = false;
    this.scene.remove(this.visual.root);
    for (const m of this.visual.extraMaterials || []) m.dispose();
    this.visual = null;
  }

  /** For tests: what the GPU holds (should stay flat however often the scene opens). */
  get memory() {
    return { ...this.renderer.info.memory, programs: this.renderer.info.programs?.length ?? 0 };
  }
}

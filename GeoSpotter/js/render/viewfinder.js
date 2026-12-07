// The photo scene: the animal's own 3D model (render/creatures.js) in a small diorama of its
// biome, full screen, lit by the real sun. ui/photo-game.js owns the game; this file only draws:
//   • the camera orbits the animal (yaw = the compass direction you look in) and zooms in/out
//   • the light comes from the real sun's azimuth and altitude (core/world.js), so "sun behind
//     you" visibly lights the animal's face
//   • the animal idles and wanders a little, turns to look at you in a "moment", fidgets and
//     looks away when nervous, and dashes off when it escapes
// Its own WebGL renderer on its own canvas; created on first use and kept for the session.

import * as THREE from 'three';
import { animateCreature, createCreatureVisual } from './creatures.js';
import { toon } from './toon.js';

const RAD = Math.PI / 180;
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function gradientTexture(top, bottom) {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Viewfinder {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#55704f', 1.6);
    this.sun = new THREE.DirectionalLight('#ffffff', 2.6);
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.props = new THREE.Group();
    this.scene.add(this.props);
    this.groundMat = toon('#7fbf6a');
    this.bushMat = toon('#5f9f50');
    this.rockMat = toon('#a39e93');
    this.ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), this.groundMat);
    this.scene.add(this.ground);
    this.v = { yaw: 0, zoom: 0.35 };
  }

  /**
   * @param {{entry:object, ground:string, sky:string, horizon:string, snowy:boolean, night:boolean,
   *          sun:{azimuth:number, altitude:number}, yawDeg:number, seed:number, still?:boolean}} o
   *   still: a plant, tree or fungus: it stays where it is and doesn't turn (only sways)
   */
  open(o) {
    this.clear();
    this.still = !!o.still;
    this.night = o.night;
    this.scene.background = gradientTexture(o.sky, o.horizon);
    this.scene.fog = new THREE.Fog(o.horizon, 18, 70);
    this.groundMat.color.set(o.snowy ? '#f4f8fb' : o.ground);
    // Light from the real sun (or a dim blue moon-ish light when the sun is down).
    const up = o.sun.altitude > -4;
    const alt = Math.max(8, o.sun.altitude) * RAD;
    const az = o.sun.azimuth * RAD;
    this.sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
    this.sun.position.copy(this.sunDir).multiplyScalar(30);
    this.sun.color.set(up ? (o.sun.altitude < 10 ? '#ffd2a0' : '#fff6e8') : '#9db4ff');
    this.sun.intensity = up ? 2.8 : 0.9;
    this.hemi.intensity = up ? 1.1 : 0.7;
    this.#props(o);

    this.entry = o.entry;
    this.visual = createCreatureVisual(o.entry, { known: true, worldScale: 1, seed: o.seed, showRing: false });
    const box = new THREE.Box3().setFromObject(this.visual.root);
    this.h = Math.max(0.8, box.max.y);
    this.visual.root.rotation.y = Math.PI + (o.yawDeg + 30 * (Math.random() - 0.5)) * -RAD; // roughly facing you
    this.scene.add(this.visual.root);
    this.pos = new THREE.Vector2(0, 0); // where it wanders (x, z)
    this.wander = { to: new THREE.Vector2(0, 0), at: 0 };
    this.dash = 0; // > 0 while escaping
    this.t = 0;
    this.v = { yaw: o.yawDeg * RAD, zoom: 0.35 };
    this.resize();
  }

  /** A few low-poly bushes, rocks and grass tufts around, tinted like the biome. */
  #props(o) {
    for (const m of this.props.children) m.geometry?.dispose();
    this.props.clear();
    const bush = this.bushMat;
    bush.color.set(o.snowy ? '#e9f0f5' : o.ground).multiplyScalar(o.snowy ? 0.95 : 0.75);
    const rock = this.rockMat;
    let s = (o.seed % 997) + 1;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 17 + rnd() * 24; // beyond the camera, so nothing stands between you and the subject
      const kind = rnd();
      const geo = kind < 0.6 ? new THREE.IcosahedronGeometry(0.6 + rnd() * 1.4, 0) : kind < 0.8 ? new THREE.DodecahedronGeometry(0.3 + rnd() * 0.5, 0) : new THREE.ConeGeometry(0.15, 0.6 + rnd() * 0.5, 4);
      const m = new THREE.Mesh(geo, kind < 0.6 || kind >= 0.8 ? bush : rock);
      m.position.set(Math.cos(a) * r, kind < 0.6 ? 0.2 : 0.15, Math.sin(a) * r);
      m.scale.y = kind < 0.6 ? 0.7 : 1;
      this.props.add(m);
    }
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
      const away = new THREE.Vector2(Math.sin(this.v.yaw), -Math.cos(this.v.yaw)).multiplyScalar(dt * 9); // away from the camera (x, z)
      this.pos.add(away);
    } else {
      if (this.dash > 0) {
        this.pos.multiplyScalar(Math.exp(-dt * 3)); // walk back in
        if (this.pos.length() < 0.3) this.dash = 0;
      } else if (t > this.wander.at) {
        const r = 0.6 + 0.6 * s.nervous;
        this.wander = { to: new THREE.Vector2((Math.random() - 0.5) * 2 * r, (Math.random() - 0.5) * 2 * r), at: t + 2 + Math.random() * 3 };
      }
      if (!this.dash) this.pos.lerp(this.wander.to, 1 - Math.exp(-dt * 0.8));
    }
    root.position.set(this.pos.x, 0, this.pos.y);

    // Facing: toward you in a moment, away when nervous, otherwise a calm look around.
    const toCamera = Math.PI - this.v.yaw; // rotation.y that faces the camera
    let want = toCamera + Math.sin(t * 0.3) * 0.9;
    if (s.moment) want = toCamera;
    else if (s.escaping) want = -this.v.yaw;
    else if (s.nervous > 0.75) want = toCamera + Math.PI * 0.7;
    if (!this.still) root.rotation.y += wrapPi(want - root.rotation.y) * (1 - Math.exp(-dt * (s.moment || s.escaping ? 8 : 2)));

    c.body.position.set(0, 0, 0);
    c.body.rotation.set(0, 0, 0);
    c.body.scale.set(1, 1, 1);
    animateCreature(c, t, s.escaping);
    if (s.moment) c.body.scale.set(1.04, 1.1, 1.04); // stands tall, looks at you
    if (s.nervous > 0.75 && !s.escaping) c.body.position.x += Math.sin(t * 40) * 0.025; // fidgets

    // Camera: orbit the animal at the lens distance, a little above it.
    // Tall phone screens see little sideways, so the camera stands further back there.
    const dist = THREE.MathUtils.lerp(8, 4.2, this.v.zoom) * Math.max(1, this.h / 1.8) * Math.max(1, 0.8 / this.camera.aspect);
    const look = new THREE.Vector3(this.pos.x * 0.6, this.h * 0.45, this.pos.y * 0.6);
    this.camera.position.set(look.x - Math.sin(this.v.yaw) * dist, this.h * 0.55 + dist * 0.16, look.z + Math.cos(this.v.yaw) * dist);
    this.camera.lookAt(look);
    this.renderer.render(this.scene, this.camera);
  }

  /** Where the animal is on screen and how big (CSS px), for the focus ring. */
  subjectOnScreen() {
    if (!this.visual) return null;
    const body = this.visual.creature.body;
    const p = new THREE.Vector3();
    body.getWorldPosition(p);
    p.y += this.h * 0.45;
    const top = p.clone().add(new THREE.Vector3(0, this.h * 0.55, 0));
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const a = p.project(this.camera);
    const b = top.project(this.camera);
    const x = ((a.x + 1) / 2) * w;
    const y = ((1 - a.y) / 2) * h;
    const r = Math.hypot(((b.x - a.x) / 2) * w, ((b.y - a.y) / 2) * h);
    return { x, y, r };
  }

  /** The photo you just took, as a JPEG data URL (renders a frame first). */
  capture() {
    this.renderer.render(this.scene, this.camera);
    try {
      return this.canvas.toDataURL('image/jpeg', 0.82);
    } catch {
      return null;
    }
  }

  clear() {
    if (this.visual) {
      this.scene.remove(this.visual.root);
      for (const m of this.visual.extraMaterials || []) m.dispose();
      this.visual = null;
    }
    this.scene.background?.dispose?.();
  }
}

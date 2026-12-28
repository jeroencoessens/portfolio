/**
 * The visible world. It listens to the game and shows what happens; it never
 * changes the game itself. main.js calls update() once per frame.
 */
import * as THREE from 'three';
import { uniforms } from './materials.js';
import { Ground } from './ground.js';
import { Planet } from './planet.js';
import { CameraRig } from './camera.js';
import { Sky } from './sky.js';
import { PlayerModel } from './player.js';
import { Props } from './props.js';
import { Creatures } from './creatures.js';
import { Particles, SHAPE } from './particles.js';
import { Markers } from './markers.js';
import { Place } from './place.js';
import { RESOURCES } from '../config/content.js';
import { KIND } from '../sim/worldgen.js';
import { hash01 } from '../sim/rng.js';

const CONFETTI = ['#7dff4a', '#ffd23a', '#be7ad6', '#4fb3ff', '#ff6b7a', '#ffffff'];

export class WorldView {
  /** @param {HTMLCanvasElement} canvas @param {object} earth image data of the Earth map */
  constructor(canvas, earth) {
    this.canvas = canvas;
    this.earth = earth;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // gamma space, see materials.js
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.rig = new CameraRig();
    this.sky = new Sky(this.scene);
    this.player = new PlayerModel();
    this.scene.add(this.player.object);
    this.props = new Props(this.scene);
    this.creatures = new Creatures(this.scene);
    this.particles = new Particles(this.scene);
    this.markers = new Markers(this.scene);
    this.time = 0;
    this.delayed = [];
    this.at = new THREE.Vector3(); // the player's feet
    this.chest = new THREE.Vector3(); // where resources fly to
    this.compare = 0;
    this.compareWanted = 0;
    this.width = this.height = 1;
    this.setQuality('high');
  }

  /** @param {'high'|'low'} quality */
  setQuality(quality) {
    this.quality = quality;
    this.ratio = Math.min(quality === 'high' ? 2 : 1.25, window.devicePixelRatio || 1);
    this.resize(this.width, this.height);
  }
  setShadows(on) {
    this.sky.sun.castShadow = on;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(width, height, false);
    this.rig.resize(width, height);
  }

  /** Show another planet, without a game yet (start menu). */
  setWorld(sphere, world) {
    this.detach();
    if (this.planet) {
      this.scene.remove(this.planet.object);
      this.planet.dispose();
    }
    this.sphere = sphere;
    this.place = new Place(sphere);
    this.ground = new Ground(sphere, world, this.earth);
    this.planet = new Planet(sphere, this.ground);
    this.scene.add(this.planet.object);
    this.sky.setPlanet(sphere.radius);
    this.sky.anchor.set(1e9, 0, 0);
  }

  detach() {
    this.game = null;
    this.props.clear();
    this.creatures.clear();
    this.delayed = [];
  }

  /** Start showing a game that runs on the current planet. */
  attach(game) {
    this.game = game;
    this.ground.attach(game);
    this.repaint = true;
    this.props.attach(game, this.ground);
    this.creatures.attach(game, this.place);
    this.player.look = (kind) => game.guardians.look(kind);
    this.markers.attach(game, this.place);
    this.#listen(game);
    this.lastTile = -1;
    this.stepped = 0;
    this.smokeTimer = 0;
    this.growTimer = 0;
    this.chimneys = [];
  }

  after(seconds, run) {
    this.delayed.push({ at: this.time + seconds, run, game: this.game });
  }

  #listen(game) {
    const { props, particles, creatures, markers, ground, rig, player } = this;
    const active = (fn) => (e) => {
      if (this.game === game) fn(e);
    };
    const spot = (tile, h = 0.4) => this.place.position(tile, h);
    const on = (type, fn) => game.on(type, active(fn));

    on('resource', ({ type, amount, tile, reason }) => {
      // Gathered resources fly to the player.
      if (tile < 0 || amount <= 0 || !['gather', 'pity', 'peace', 'liberate', 'action', 'wild', 'talk'].includes(reason)) return;
      const n = Math.min(4, 1 + Math.floor(Math.log2(amount)));
      for (let i = 0; i < n; i++) {
        const from = spot(tile, 0.3).add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.4));
        particles.fly(from, this.chest, { color: type === 'PITY' ? '#ffd000' : RESOURCES[type].color, size: 0.36, life: 0.4 + i * 0.07, arc: 1.3, shape: type === 'PITY' ? SHAPE.STAR : SHAPE.SQUARE });
      }
    });
    on('worked', ({ tile }) => {
      props.touch(tile);
      particles.burst(spot(tile, 0.2), { count: 7, colors: ['#9c5a3a', '#c98a5a', '#ffd9a8'], size: 0.16, up: 2.6, out: 1.8, gravity: 7, spread: 1.2, life: 0.6, shape: SHAPE.SQUARE });
      rig.shake = Math.max(rig.shake, 0.06);
    });
    on('ready', ({ tile }) => {
      props.touch(tile);
      ground.paint(tile);
      this.repaint = true;
      particles.burst(spot(tile, 0.6), { count: 26, colors: ['#be7ad6', '#f3c9ff', '#ffffff'], size: 0.34, up: 3.4, out: 3, gravity: 4, spread: 1, life: 0.95, shape: SHAPE.STAR });
      rig.shake = 0.14;
    });
    on('freed', ({ tile, animal, amount }) => {
      ground.freed(tile);
      this.repaint = true;
      props.touch(tile);
      creatures.release(tile, animal, amount);
      particles.burst(spot(tile, 0.8), { count: 60, colors: CONFETTI, size: 0.24, up: 6.5, out: 3.6, gravity: 7, spread: 1.1, life: 1.5, shape: SHAPE.SQUARE, drag: 0.8 });
      particles.burst(spot(tile, 0.8), { count: 10, colors: ['#ff6b8a', '#ff9db0'], size: 0.42, up: 2.4, out: 1.6, spread: 1, life: 1.5, shape: SHAPE.HEART });
      rig.shake = 0.2;
      player.celebrate();
      // A green wave runs over the land around it.
      for (const t of this.sphere.within(tile, 2)) this.after(0.12 + this.sphere.angleBetween(tile, t) / this.sphere.spacing * 0.14, () => particles.burst(spot(t, 0.1), { count: 5, colors: ['#8fe35a', '#d6f58a'], size: 0.2, up: 1.6, out: 0.6, spread: 1.3, life: 0.8 }));
    });
    on('built', ({ tile }) => {
      ground.repaint(tile, 1);
      this.repaint = true;
      props.touch(tile);
      particles.burst(spot(tile, 0.1), { count: 26, colors: ['#e9e0cd', '#cdbf9f', '#ffffff'], size: 0.65, up: 0.9, out: 3.4, spread: 0.8, life: 0.8, grow: 1, alpha: 0.75, drag: 2.5 });
      this.after(0.7, () => particles.burst(spot(tile, 1.2), { count: 18, colors: ['#ffd23a', '#fff3b0'], size: 0.28, up: 2.8, out: 2.6, gravity: 3, spread: 0.8, life: 0.9, shape: SHAPE.STAR }));
      rig.shake = 0.12;
      player.celebrate();
    });
    on('reach', ({ partner, tiles }) => {
      // When a Partner grows, the camera steps back first (#showReach in main.js). Then the new land lights up.
      const grew = partner.reach > game.econ.partner.startReach;
      const wait = grew ? 0.5 : 0;
      this.after(wait, () => {
        for (const t of tiles) ground.paint(t);
        this.repaint = true;
        markers.reachChanged();
        if (grew) markers.light(tiles, this.time);
      });
      for (const t of tiles.slice(0, 140)) {
        this.after(wait + (this.sphere.angleBetween(partner.tile, t) / this.sphere.spacing) * 0.12, () => particles.burst(spot(t, 0.1), { count: 3, colors: ['#ffd23a', '#fff0a0'], size: 0.26, up: 2, out: 0.4, spread: 1.2, life: 0.8 }));
      }
    });
    on('invest', ({ partner }) => {
      const to = spot(partner.tile, 1.3);
      particles.fly(this.chest.clone(), to, {
        color: RESOURCES[partner.resource].color, size: 0.34, life: 0.32, arc: 0.9, shape: SHAPE.SQUARE,
        done: () => particles.burst(to, { count: 2, colors: ['#ffffff', '#ffe58a'], size: 0.16, up: 1.2, out: 1, life: 0.35 }),
      });
    });
    on('levelup', ({ partner }) => {
      const p = spot(partner.tile, 2);
      for (let i = 0; i < 3; i++) this.after(i * 0.22, () => particles.burst(p, { count: 26, colors: CONFETTI, size: 0.26, up: 5, out: 4, gravity: 5, life: 1.2, shape: i % 2 ? SHAPE.STAR : SHAPE.SQUARE }));
      rig.shake = 0.18;
      player.celebrate();
      creatures.lastTile = -1; // a new resident moves in
    });
    on('promoted', ({ partner }) => {
      props.touch(partner.tile);
      ground.repaint(partner.tile, partner.reach);
      this.repaint = true;
      particles.burst(spot(partner.tile, 2.4), { count: 40, colors: ['#8f64d8', '#ffd23a', '#ffffff'], size: 0.34, up: 5, out: 3.6, gravity: 5, life: 1.3, shape: SHAPE.STAR });
    });
    on('subject', ({ subject }) => creatures.setSubject(subject));
    on('photo', ({ tile, wild }) => {
      const p = wild ? spot(tile, 0.8) : creatures.subjectPosition(0.8);
      if (p) particles.burst(p, { count: 20, colors: ['#ffffff', '#ffe58a', '#9fd8ff'], size: 0.32, up: 2.6, out: 2.4, gravity: 2, life: 0.9, shape: SHAPE.STAR });
      if (!wild) creatures.setSubject(null);
    });
    on('grown', ({ tile }) => {
      props.touch(tile);
      particles.burst(spot(tile, 0.6), { count: 34, colors: ['#8fe35a', '#d6f58a', '#ffffff'], size: 0.32, up: 3, out: 2.6, gravity: 2, spread: 1.3, life: 1.3, shape: SHAPE.STAR });
    });
    on('talked', ({ who }) => {
      creatures.cheer(who);
      particles.burst(spot(who.tile, 2.4), { count: 16, colors: ['#ff6b8a', '#ff9db0', '#ffd23a'], size: 0.42, up: 2.6, out: 1.8, spread: 0.9, life: 1.6, shape: SHAPE.HEART });
    });
    on('guardian', ({ guardian }) => particles.burst(spot(guardian.tile, 2), { count: 50, colors: CONFETTI, size: 0.3, up: 6, out: 4, gravity: 6, life: 1.6, shape: SHAPE.STAR }));
  }

  /** Dust, splashes and exhaust behind the player, and smoke from industrial hubs. */
  #ambient(dt, walker) {
    const { particles, at } = this;
    this.stepped += walker.moving ? walker.speed * dt : 0;
    const every = { plane: 1.6, boat: 0.7, bus: 0.9, raft: 1.2 }[walker.mode] ?? 0.85;
    if (this.stepped > every) {
      this.stepped = 0;
      const back = at.clone().addScaledVector(new THREE.Vector3(...walker.heading), -0.45);
      const up = at.clone().normalize();
      if (walker.mode === 'boat' || walker.mode === 'raft') particles.burst(back, { count: 5, colors: ['#ffffff', '#9fd8ff'], size: 0.3, up: 1.6, out: 1.1, gravity: 5, life: 0.6 });
      else if (walker.mode === 'plane') particles.burst(back.addScaledVector(up, 3.5), { count: 2, colors: ['#ffffff'], size: 0.6, up: 0, out: 0.3, life: 0.9, alpha: 0.5, grow: 1 });
      else if (walker.mode === 'bus' || walker.mode === 'run') particles.burst(back, { count: 4, colors: ['#ffe7b0', '#efe6d0'], size: 0.5, up: 0.7, out: 0.8, life: 0.7, alpha: 0.6, grow: 1 });
      else particles.burst(back, { count: 2, colors: ['#e6e8df', '#f7f4e8'], size: 0.36, up: 0.5, out: 0.4, life: 0.6, alpha: 0.55, grow: 1 });
    }
    this.smokeTimer -= dt;
    if (this.smokeTimer < 0 && this.chimneys.length) {
      this.smokeTimer = 0.55 / this.chimneys.length;
      const p = this.chimneys[Math.floor(Math.random() * this.chimneys.length)];
      particles.burst(p, { count: 1, colors: ['#8d8886', '#6f6b69'], size: 0.55, up: 0.9, out: 0.25, life: 2.6, alpha: 0.5, grow: 2.2, drag: 0.4 });
    }
  }

  #findChimneys(tile) {
    const { game } = this;
    this.chimneys = [tile, ...this.sphere.within(tile, 7)].filter((t) => game.world.kind[t] === KIND.HUB && game.isHub(t)).slice(0, 8)
      .map((t) => new THREE.Vector3(1.2, 1.7, 0.35).applyMatrix4(this.place.matrix(t, { spin: Math.floor(hash01(t, 6) * 6) * (Math.PI / 3) })));
  }

  /**
   * @param {number} dt
   * @param {import('../sim/walker.js').Walker} walker
   * @param {{goal?:number, target?:number}} signs tiles to point out, see markers.js
   */
  update(dt, walker, { goal = -1, target = -1 } = {}) {
    this.time += dt;
    uniforms.time.value = this.time;
    const { radius } = this.sphere;
    const up = new THREE.Vector3(...walker.up);
    const heading = new THREE.Vector3(...walker.heading);
    const object = this.player.object;
    this.at.copy(up).multiplyScalar(radius);
    this.chest.copy(up).multiplyScalar(radius + 1.4 + this.player.lift);
    uniforms.player.value.copy(walker.flying ? this.chest : this.at);
    object.position.copy(this.at);
    object.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, heading), up, heading));
    this.player.update(dt, walker);

    this.rig.update(dt, walker, radius);
    const { camera, overview } = this.rig;
    this.compare += Math.sign(this.compareWanted - this.compare) * Math.min(Math.abs(this.compareWanted - this.compare), dt / 2.2);
    this.planet.uniforms.uOverview.value = overview;
    this.planet.uniforms.uCompare.value = this.compare;
    this.planet.cull(camera);
    const close = overview < 0.3 && Boolean(this.game);
    object.visible = close;

    if (this.game) {
      for (let i = this.delayed.length - 1; i >= 0; i--) {
        if (this.delayed[i].at > this.time) continue;
        const [{ run, game }] = this.delayed.splice(i, 1);
        if (game === this.game) run();
      }
      if (walker.tile !== this.lastTile) {
        this.lastTile = walker.tile;
        this.#findChimneys(walker.tile);
      }
      const far = THREE.MathUtils.clamp((this.rig.distance - 12) / 50, 0, 1);
      const tall = this.width < this.height ? 2 : 0; // portrait screens see further ahead
      const steps = Math.round((this.quality === 'high' ? 13 + tall : 10) + far * (this.quality === 'high' ? 6 : 5));
      this.growTimer -= dt;
      if (this.growTimer < 0) {
        this.growTimer = 1;
        for (const t of this.game.wild.places.keys()) this.props.touch(t);
      }
      this.props.show(close);
      if (close) this.props.update(dt, walker.tile, steps);
      this.creatures.update(dt, { tile: walker.tile, player: this.at, visible: close });
      if (close) this.#ambient(dt, walker);
      this.markers.update({ here: walker.flying ? -1 : walker.tile, goal, target, player: this.at, time: this.time, visible: close });
    } else this.markers.group.visible = false;
    if (this.repaint) {
      this.repaint = false;
      this.planet.refresh();
    }
    this.particles.points.visible = close;
    this.particles.update(dt, camera, { height: this.height, ratio: this.ratio });
    this.sky.update(dt, { camera, overview, time: this.time, player: this.at, north: new THREE.Vector3(...walker.north), pixels: this.ratio });
    this.renderer.render(this.scene, camera);
  }

  // ── Between screen and world ──────────────────────────────────────────

  /** @returns {{x:number, y:number, visible:boolean}} position in CSS pixels */
  /** @param {THREE.Vector3} point @param {number} [beyond] the horizon, in radians, that still counts as visible */
  project(point, beyond = 0.08) {
    const { camera } = this.rig;
    const p = point.clone().project(camera);
    // Hidden when it is behind the camera or behind the planet.
    const horizon = Math.acos(Math.min(1, this.sphere.radius / camera.position.length()));
    const visible = p.z < 1 && Math.abs(p.x) < 1.2 && Math.abs(p.y) < 1.2 && point.angleTo(camera.position) < horizon + beyond;
    return { x: ((p.x + 1) / 2) * this.width, y: ((1 - p.y) / 2) * this.height, visible };
  }

  /** The tile under a screen position, or -1. */
  pick(x, y) {
    const { camera } = this.rig;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((x / this.width) * 2 - 1, 1 - (y / this.height) * 2), camera);
    const hit = ray.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), this.sphere.radius), new THREE.Vector3());
    if (!hit) return -1;
    hit.normalize();
    return this.sphere.tileAt(hit.x, hit.y, hit.z, this.lastTile > 0 ? this.lastTile : 0);
  }
}

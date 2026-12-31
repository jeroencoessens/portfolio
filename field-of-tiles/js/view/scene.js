/** The visible world. */
import * as THREE from 'three';
import { SPACE } from '../config/look.js';
import { KIND } from '../sim/worldgen.js';
import { CameraRig } from './camera.js';
import { Characters } from './characters.js';
import { Creatures } from './creatures.js';
import { Daytime } from './daytime.js';
import { EFFECTS } from './effects.js';
import { Ground } from './ground.js';
import { Lamps } from './lamps.js';
import { Life } from './life.js';
import { Markers } from './markers.js';
import { uniforms } from './materials.js';
import { calm } from './motion.js';
import { Particles } from './particles.js';
import { Place } from './place.js';
import { Planet } from './planet.js';
import { PlayerModel } from './player.js';
import { Props } from './props.js';
import { react } from './reactions.js';
import { Sky } from './sky.js';

const COMPARE = 2.2; // seconds until all farmland is one block
const FLIP = 5; // how fast the globe follows what would be farmed
const CLOSE = 0.3; // up to here in the change to the globe view the player and the props show
/** How far props show, in steps: close by, extra in portrait, extra when zoomed out. */
const SIGHT = { high: [13, 2, 6], low: [10, 0, 5] };
/** What the player leaves behind: every so many units, how high, and which effect. */
const TRAILS = {
  run: { every: 0.85, effect: EFFECTS.running },
  bus: { every: 0.9, effect: EFFECTS.running },
  boat: { every: 0.7, effect: EFFECTS.splash },
  raft: { every: 1.2, effect: EFFECTS.splash },
  plane: { every: 1.6, effect: EFFECTS.vapour, height: 3.5 },
};
const WALKING = { every: 0.85, effect: EFFECTS.walking };
const CHIMNEY = { at: new THREE.Vector3(1.2, 1.7, 0.35), sight: 7, most: 8, pause: 0.55 };

const { clamp } = THREE.MathUtils;
const up = new THREE.Vector3(), heading = new THREE.Vector3(), side = new THREE.Vector3();
const forward = new THREE.Vector3(), axes = new THREE.Matrix4(), wanted = new THREE.Vector2();

export class WorldView {
  /** @param {HTMLCanvasElement} canvas @param {ImageData} earth the colours of the Earth */
  constructor(canvas, earth) {
    this.earth = earth;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // gamma space, see materials.js
    this.renderer.setClearColor(SPACE);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.rig = new CameraRig();
    this.sky = new Sky(this.scene);
    this.daytime = new Daytime();
    this.lamps = new Lamps(this.scene);
    this.player = new PlayerModel();
    this.scene.add(this.player.object);
    this.props = new Props(this.scene);
    this.creatures = new Creatures(this.scene);
    this.characters = new Characters(this.scene);
    this.life = new Life(this.scene);
    this.particles = new Particles(this.scene);
    this.markers = new Markers(this.scene);
    this.time = 0;
    this.delayed = [];
    /** The player's feet, and where resources fly to. */
    this.at = new THREE.Vector3();
    this.chest = new THREE.Vector3();
    /** Somebody is on the planet: the sun stands where it is for them. */
    this.inside = false;
    /** 1 = all farmland as one block. */
    this.compare = 0;
    this.compareWanted = 0;
    /** What would be farmed: part of the land that was red at first, and of all other land. null = as it is now. */
    this.farmland = null;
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

  // ── Worlds and games ──────────────────────────────────────────────────

  /** A planet without a game. */
  setWorld(sphere, world) {
    this.world = world;
    this.game = null;
    this.delayed = [];
    for (const part of [this.props, this.creatures, this.characters, this.life]) part.clear();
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
    this.lamps.changed = true;
  }

  /** Show a game on the current planet. */
  attach(game) {
    const { place } = this;
    this.game = game;
    this.delayed = [];
    this.ground.attach(game);
    this.props.attach(game, this.ground, place);
    this.creatures.attach(game, place);
    this.characters.attach(game, place);
    this.life.attach(game, this.ground, place);
    this.markers.attach(game, place);
    this.player.look = (kind) => game.guardians.look(kind);
    react(this, game);
    this.daytime.restart();
    this.lamps.changed = true;
    this.tile = -1;
    this.chimneys = [];
    this.sinceTrail = this.sinceSmoke = this.sinceGrowth = 0;
  }

  /** Do something a little later, unless another game started. */
  after(seconds, run) {
    this.delayed.push({ at: this.time + seconds, run });
  }
  #runDelayed() {
    const due = this.delayed.filter(({ at }) => at <= this.time);
    if (!due.length) return;
    this.delayed = this.delayed.filter(({ at }) => at > this.time);
    for (const { run } of due) run();
  }

  // ── Every frame ───────────────────────────────────────────────────────

  /**
   * @param {number} dt
   * @param {import('../sim/walker.js').Walker} walker
   * @param {{goal?:number, target?:number}} signs tiles, see markers.js
   */
  update(dt, walker, signs = {}) {
    this.time += dt;
    uniforms.time.value = this.time;
    uniforms.pulse.value = calm() ? 0 : this.time;
    this.#updatePlayer(dt, walker);
    this.daytime.update(dt, this.at);
    this.rig.update(dt, walker, this.sphere.radius);
    const { camera, overview } = this.rig;
    const playing = Boolean(this.game), close = playing && overview < CLOSE;
    for (const object of [this.player.object, this.particles.points, this.life.object]) object.visible = close;
    if (playing) this.#runDelayed();
    if (close) this.#updateNearby(dt, walker, signs);
    else this.markers.hide();
    this.props.show(close);
    if (playing) for (const part of [this.creatures, this.characters]) {
      part.update(dt, { tile: walker.tile, player: this.at, visible: close });
    }
    this.particles.update(dt, camera, this);
    this.#updatePlanet(dt);
    this.lamps.update(this, close);
    this.sky.update({
      camera, overview, dt, player: this.at, forward: forward.set(...walker.forward), time: this.time,
      ratio: this.ratio, daytime: this.daytime, real: this.inside, night: !this.farmland && !this.compareWanted,
    });
    this.renderer.render(this.scene, camera);
  }

  #updatePlayer(dt, walker) {
    const { radius } = this.sphere, { object } = this.player;
    up.set(...walker.up);
    heading.set(...walker.heading);
    this.at.copy(up).multiplyScalar(radius);
    this.chest.copy(up).multiplyScalar(radius + 1.4 + this.player.lift);
    uniforms.player.value.copy(walker.flying ? this.chest : this.at);
    object.position.copy(this.at);
    object.quaternion.setFromRotationMatrix(axes.makeBasis(side.crossVectors(up, heading), up, heading));
    this.player.update(dt, walker);
  }

  #updatePlanet(dt) {
    const { planet } = this, { camera, overview } = this.rig;
    const step = dt / COMPARE;
    this.compare += clamp(this.compareWanted - this.compare, -step, step);
    planet.uniforms.uOverview.value = overview;
    planet.uniforms.uCompare.value = this.compare;
    this.#showFarmland(dt, planet.uniforms.uFarmland.value);
    planet.update(dt, camera);
  }
  #showFarmland(dt, shown) {
    if (!this.farmland) return shown.set(-1, 0);
    if (shown.x < 0) shown.set(1, 0); // it begins with the real Earth of today
    shown.lerp(wanted.set(...this.farmland), 1 - Math.exp(-FLIP * dt));
  }

  /** Everything that only shows when you are on the ground. */
  #updateNearby(dt, walker, { goal = -1, target = -1 }) {
    if (walker.tile !== this.tile) {
      this.tile = walker.tile;
      this.findChimneys();
      if (!walker.flying) this.props.pop(walker.tile);
    }
    this.sinceGrowth += dt;
    if (this.sinceGrowth > 1) {
      this.sinceGrowth = 0;
      for (const t of this.game.wild.places.keys()) this.props.touch(t);
    }
    this.life.update(walker.tile);
    const [near, portrait, far] = SIGHT[this.quality];
    const height = clamp((this.rig.distance - 12) / 50, 0, 1);
    this.props.update(dt, walker.tile, Math.round(near + (this.width < this.height ? portrait : 0) + height * far));
    this.#updateTrail(dt, walker);
    this.#updateSmoke(dt);
    this.markers.update({ here: walker.flying ? -1 : walker.tile, goal, target, player: this.at, time: this.time });
  }

  #updateTrail(dt, walker) {
    const { every, effect, height = 0 } = TRAILS[walker.mode] ?? WALKING;
    if (walker.moving) this.sinceTrail += walker.speed * dt;
    if (this.sinceTrail < every) return;
    this.sinceTrail = 0;
    this.particles.burst(this.at.clone().addScaledVector(heading, -0.45).addScaledVector(up, height), effect);
  }

  /** From the industrial hubs nearby. */
  #updateSmoke(dt) {
    this.sinceSmoke += dt;
    const { chimneys } = this;
    if (!chimneys.length || this.sinceSmoke < CHIMNEY.pause / chimneys.length) return;
    this.sinceSmoke = 0;
    this.particles.burst(chimneys[Math.floor(Math.random() * chimneys.length)], EFFECTS.smoke);
  }
  findChimneys() {
    const { game, place, sphere, tile } = this;
    this.chimneys = [tile, ...sphere.within(tile, CHIMNEY.sight)]
      .filter((t) => game.world.kind[t] === KIND.HUB && game.isHub(t))
      .slice(0, CHIMNEY.most)
      .map((t) => CHIMNEY.at.clone().applyMatrix4(place.matrix(t, { spin: place.spin(t) })));
  }

  // ── Between screen and world ──────────────────────────────────────────

  /**
   * @param {THREE.Vector3} point
   * @param {number} [beyond] the horizon, in radians, that still counts as visible
   * @returns {{x:number, y:number, visible:boolean}} position in CSS pixels
   */
  project(point, beyond = 0.08) {
    const { camera } = this.rig;
    const p = point.clone().project(camera);
    const horizon = Math.acos(Math.min(1, this.sphere.radius / camera.position.length()));
    const inView = p.z < 1 && Math.abs(p.x) < 1.2 && Math.abs(p.y) < 1.2;
    const visible = inView && point.angleTo(camera.position) < horizon + beyond;
    return { x: ((p.x + 1) / 2) * this.width, y: ((1 - p.y) / 2) * this.height, visible };
  }

  /** The tile under a screen position, or -1. */
  pick(x, y) {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((x / this.width) * 2 - 1, 1 - (y / this.height) * 2), this.rig.camera);
    const hit = ray.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), this.sphere.radius), new THREE.Vector3());
    if (!hit) return -1;
    hit.normalize();
    return this.sphere.tileAt(hit.x, hit.y, hit.z, Math.max(0, this.tile ?? 0));
  }
}

/** One planet with everything on it, and the picture of it. */
import * as THREE from 'three';
import { LOOKS, look } from '../config/planets.js';
import { SPACING, bend } from './bend.js';
import { Camera } from './camera.js';
import { Crowd } from './crowd.js';
import { Dice } from './dice.js';
import { Ground } from './ground.js';
import { setHaloScale } from './halos.js';
import { Herd } from './herd.js';
import { Light } from './light.js';
import { uniforms } from './materials.js';
import { Motions } from './motions.js';
import { Particles } from './particles.js';
import { Places } from './places.js';
import { Plants } from './plants.js';
import { Portraits } from './portraits.js';
import { Props } from './props.js';
import { Sanctuary } from './sanctuary.js';
import { Shed } from './shed.js';
import { YARDS, partOf } from './sites.js';
import { Sky } from './sky.js';
import { Tiles } from './tiles.js';

/** How sharp the picture is, from the best to the fastest: [pixels for every pixel of the screen, size of the shadows]. */
const PACE = [[2, 2048], [1.6, 2048], [1.3, 1024], [1, 1024], [0.8, 512]];

export class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the colours are the ones you see already
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.light = new Light(this.scene);
    this.sky = new Sky(this.scene);
    this.view = new Camera();
    this.motions = new Motions();
    this.tiles = new Tiles();
    this.herd = new Herd(this.motions);
    this.crowd = new Crowd(this.herd);
    this.dice = new Dice(this.motions);
    this.particles = new Particles();
    this.portraits = new Portraits(this.renderer);
    this.shed = new Shed(this.motions);
    this.inside = false; // in the shed
    this.away = false; // in the sanctuary
    this.built = new THREE.Group();
    this.route = new THREE.Group(); // everything that is only on the planet you are freeing
    this.route.add(this.tiles.group, this.built);
    this.scene.add(this.route, this.herd.group, this.dice.group, this.particles.group);
    this.time = 0;
    this.pace = 0;
    this.rainbow = 0; // 1 = there is one
    this.greet = () => {};
    this.resize();
  }

  /** Another planet, or back on this one. */
  setPlanet(planet) {
    if (planet === this.planet) return this.leave();
    for (const part of [this.ground, this.plants, this.places, this.props]) part?.dispose();
    if (this.ground) this.route.remove(this.ground.mesh, this.ground.water, this.plants.group, this.props.group);
    const own = look(planet), seed = planet + 3;
    this.planet = planet;
    this.look = own;
    this.ground = new Ground([own], seed);
    this.plants = new Plants(own, this.ground, seed);
    this.places = new Places(own, this.built);
    this.props = new Props(own, this.ground);
    this.route.add(this.ground.mesh, this.ground.water, this.plants.group, this.props.group);
    this.leave();
  }

  /** You are in the sanctuary now. @param {(object | null)[]} families as the rules describe them @param {(object[] | null)[]} friends in every home */
  enter(families, friends) {
    if (!this.sanctuary) {
      this.sanctuary = new Sanctuary(this.herd);
      this.scene.add(this.sanctuary.group);
    }
    this.crowd.leave();
    this.sanctuary.residents.set(friends, this.sanctuary.ground);
    this.sanctuary.set(families, true);
    this.#go(true);
  }
  /** And back. Then everybody has to come back to the route as well. */
  leave() {
    this.#go(false);
    this.#air = this.look;
  }
  #go(away) {
    this.away = away;
    this.route.visible = !away;
    if (this.sanctuary) this.sanctuary.group.visible = away;
  }
  set #air(look) {
    this.light.look = this.sky.look = this.particles.look = look;
  }
  /** The yard you look at, or nothing when you see the whole planet. */
  visit(home) {
    this.sanctuary.residents.look(home);
    if (home === null) return;
    const { x, along } = YARDS[home];
    this.view.runner = { x, along };
    this.#air = LOOKS[partOf(home)];
    uniforms.me.value.set(x, 1, along);
  }

  /** Everything stands as it is in the game. @param {{places:number[], broken:boolean[], meadows:number[], watch:number, found:number[]}} state */
  set(state, progress, now = false) {
    this.ground.fresh = progress;
    this.plants.set({ progress, meadows: state.meadows }, now);
    this.places.set(state.places, state.broken, now);
    this.props.set({ ...state, progress }, now);
  }

  resize() {
    const { innerWidth: wide, innerHeight: high } = window, [most] = PACE[this.pace];
    this.ratio = Math.min(window.devicePixelRatio, most);
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(wide, high, false);
    this.view.resize(wide, high);
    this.shed.resize(wide / high);
  }
  /** This device cannot keep up: a bit less sharp. @returns {boolean} whether that was possible */
  slower() {
    if (this.pace >= PACE.length - 1) return false;
    this.setPace(this.pace + 1);
    return true;
  }
  /** @param {number} n 0 is the sharpest */
  setPace(n) {
    this.pace = n;
    const { shadow } = this.light.sun, [, size] = PACE[n];
    if (shadow.mapSize.x !== size) {
      shadow.mapSize.set(size, size);
      shadow.map?.dispose();
      shadow.map = null;
    }
    this.resize();
  }

  update(dt) {
    this.time += dt;
    this.motions.update(dt);
    if (this.inside) {
      this.shed.update(dt);
      return;
    }
    uniforms.time.value = this.time;
    const { view, crowd, light, away } = this;
    if (!away) {
      this.tiles.update(dt);
      this.places.update(dt);
    }
    crowd.update(light.now.lamps, this.greet);
    this.herd.update(dt, this.view.now.eye);
    if (crowd.me) {
      const { x, h, y, along } = crowd.me;
      view.runner = { along, x };
      uniforms.me.value.set(x, h + y + 0.9, along);
    }
    view.update(dt);
    const { focus, ball, eye } = view.now;
    bend.focus.value = focus;
    if (away) this.sanctuary.update(dt, { focus, night: light.now.lamps, yaw: view.yaw, eye });
    else {
      this.props.update(dt, view.runner, ball, eye);
      this.plants.update(dt, focus);
    }
    // It is as late as it is for your animal, wherever you look.
    light.update({ tile: view.along / SPACING, ball, focus, middle: 12 * (1 - ball), yaw: -THREE.MathUtils.radToDeg(view.turned), camera: view.camera });
    const { rainbow } = this.sky.uniforms;
    rainbow.value = THREE.MathUtils.damp(rainbow.value, this.rainbow, 2, dt);
    this.sky.update({ light, camera: view.camera, ball, focus, ratio: this.ratio });
    this.particles.update(dt, { focus, x: view.x, night: light.now.lamps, ball });
  }

  render() {
    if (this.inside) {
      this.shed.render(this.renderer);
      return;
    }
    setHaloScale(this.view.camera.projectionMatrix.elements[5] * 0.5 * this.renderer.domElement.height);
    this.renderer.render(this.scene, this.view.camera);
  }

  /** Get everything ready that comes later, so nothing stutters then. */
  async prepare() {
    for (const die of this.dice.both) die.visible = true;
    await Promise.all([
      this.renderer.compileAsync(this.scene, this.view.camera), this.renderer.compileAsync(this.shed.scene, this.shed.camera),
    ]);
    for (const die of this.dice.both) die.visible = false;
  }
}

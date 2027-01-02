/** Sun, moon and shadows, by the place on the route: a lap is a day. */
import * as THREE from 'three';
import { DAY, HOURS, OVER_THE_SHOULDER, SPACE } from '../config/look.js';
import { SPACING, direct, toWorld } from './bend.js';
import { uniforms } from './materials.js';
import { wayTo } from './maths.js';

const { clamp, degToRad, euclideanModulo, lerp } = THREE.MathUtils;
const COLORS = ['sun', 'shade', 'ground', 'top', 'middle', 'horizon', 'haze', 'shine'];
const NUMBERS = ['power', 'fill', 'shadow', 'lamps', 'stars'];
const REACH = 36; // units from the middle to the sides of the picture with shadows

const table = HOURS.map((row) => ({ ...row, ...Object.fromEntries(COLORS.map((name) => [name, new THREE.Color(row[name])])) }));
const space = {
  ...Object.fromEntries(Object.entries({ ...SPACE, ...OVER_THE_SHOULDER }).map(([name, value]) =>
    [name, typeof value === 'string' ? new THREE.Color(value) : value])),
};
const turnTo = (a, b, t) => a + wayTo(a, b, 360) * t;
/** Degrees to the right of where you go and above the horizon, as a direction. */
export function towards([right, up], out) {
  const a = degToRad(right), b = degToRad(up);
  return out.set(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b));
}

/** @param {number} tile may be halfway two @returns {number} the hour there */
function hourAt(tile) {
  const t = euclideanModulo(tile, DAY.at(-1)[0]);
  const i = DAY.findIndex(([at]) => at > t), [from, a] = DAY[i - 1], [to, b] = DAY[i];
  return lerp(a, b, (t - from) / (to - from));
}

export class Light {
  constructor(scene) {
    /** The light as it is now. */
    this.now = { from: [0, 0], disc: [0, 0], ...Object.fromEntries(COLORS.map((name) => [name, new THREE.Color()])) };
    this.tint = new THREE.Color('#ffffff');
    this.tinted = 0;
    this.sun = new THREE.DirectionalLight();
    this.shade = new THREE.HemisphereLight();
    this.sun.castShadow = true;
    const { shadow } = this.sun;
    shadow.mapSize.set(2048, 2048);
    shadow.bias = -0.0012;
    shadow.normalBias = 0.035;
    Object.assign(shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 130 });
    scene.add(this.sun, this.sun.target, this.shade);
    this.direction = new THREE.Vector3();
  }

  set look({ tint: [color, much] }) {
    this.tint.set(color);
    this.tinted = much;
  }

  #find(hour) {
    const { now } = this, i = clamp(table.findIndex((row) => row.hour > hour), 1, table.length - 1);
    const a = table[i - 1], b = table[i], t = clamp((hour - a.hour) / (b.hour - a.hour), 0, 1);
    for (const name of COLORS) now[name].lerpColors(a[name], b[name], t);
    for (const name of NUMBERS) now[name] = lerp(a[name], b[name], t);
    for (const name of ['from', 'disc']) {
      now[name][0] = turnTo(a[name][0], b[name][0], t);
      now[name][1] = lerp(a[name][1], b[name][1], t);
    }
    // What the planet adds, but not at night.
    for (const name of ['middle', 'horizon', 'haze']) {
      const { r, g, b: blue } = now[name], light = Math.max(r, g, blue);
      now[name].lerp(mixed.copy(this.tint).multiplyScalar(light), this.tinted);
    }
  }

  /**
   * @param {{tile:number, ball:number, focus:number, middle:number, camera:THREE.Camera}} o
   *   `middle`: how far ahead the middle of the shadows is, and `yaw` which way you look: sun and moon keep to that
   */
  update({ tile, ball, focus, middle, yaw = 0, camera }) {
    this.yaw = yaw;
    this.#find(hourAt(tile));
    const { now, sun, shade, direction } = this;
    if (ball > 0) {
      for (const name of ['sun', 'shade', 'ground', 'top', 'middle', 'horizon']) now[name].lerp(space[name], ball);
      for (const name of ['power', 'fill', 'shadow']) now[name] = lerp(now[name], space[name], ball);
      now.stars = lerp(now.stars, 1, ball);
    }
    // The picture of the shadows lies still on the land, or their edges would crawl as you go.
    const anchor = Math.round((focus + middle) / SPACING) * SPACING;
    towards(now.from, direction);
    direct(0, anchor, direction);
    if (ball > 0) direction.lerp(towards(space.from, side).transformDirection(camera.matrixWorld), ball).normalize();
    toWorld(0, 0, anchor, sun.target.position);
    if (ball > 0) sun.target.position.lerp(side.set(0, -25, 0), ball);
    sun.position.copy(sun.target.position).addScaledVector(direction, 65);
    sun.color.copy(now.sun);
    sun.intensity = now.power * Math.PI; // three.js divides by PI
    sun.shadow.intensity = now.shadow;
    shade.color.copy(now.shade);
    shade.groundColor.copy(now.ground);
    shade.intensity = now.fill * Math.PI;

    const u = uniforms;
    u.haze.value.copy(now.haze);
    u.shine.value.copy(now.shine);
    u.skylight.value.copy(now.middle);
    u.lamps.value = now.lamps;
    u.mist.value = 0.0088;
    u.clouds.value = 0.15 * (1 - now.stars) * (1 - ball);
    u.sunlight.value.copy(now.sun).multiplyScalar(now.power * 0.55).add(mixed.copy(now.shade).multiplyScalar(now.fill * 0.6));
    u.sky.value.copy(now.middle).lerp(now.horizon, 0.45).lerp(space.water, ball);
    now.disc[0] += yaw * 0.9;
    u.toSun.value.copy(towards(now.disc, side)).transformDirection(camera.matrixWorldInverse);
  }
}
const mixed = new THREE.Color(), side = new THREE.Vector3();

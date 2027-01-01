/**
 * The sun goes around the planet, so it is always morning somewhere. There are no seasons: every place gets the same
 * day, one after the other. It only changes what you see. The days of the game itself follow the real clock.
 */
import * as THREE from 'three';
import { DAY, HOURS, MORNING } from '../config/look.js';
import { uniforms } from './materials.js';

const HOUR = (Math.PI * 2) / 24;
const HIGH = 52, LOW = 14; // degrees above the ground: at noon, and at sunset, so shadows do not get endless
/** At noon the sun stands in the south, behind you, and at midnight the moon in the north, over the water ahead. */
const LEAN = -0.5;
const SOFT = 0.5; // how much of a low sun still falls on flat ground, 0 to 1
const QUICK = 4.5; // hours per second, when you wait for another light
/** From when until when the moon takes over, and gives back. */
const DUSK = [18.7, 19.3], DAWN = [4.7, 5.3];

const { degToRad, euclideanModulo, lerp, smoothstep } = THREE.MathUtils;
const read = (entry) => Object.fromEntries(Object.entries(entry).map(([key, value]) =>
  [key, typeof value === 'string' ? new THREE.Color(value) : value]));
const hours = HOURS.map(read);

/** The light at this hour: like an entry of HOURS, with real colours. */
export function lightAt(hour, out = read(HOURS[0])) {
  const next = hours.findIndex((entry) => entry.hour > hour);
  const b = hours[Math.max(0, next)], a = hours.at(Math.max(0, next) - 1);
  const part = euclideanModulo(hour - a.hour, 24) / euclideanModulo(b.hour - a.hour, 24);
  for (const key in out) {
    if (out[key].isColor) out[key].lerpColors(a[key], b[key], part);
    else out[key] = lerp(a[key], b[key], part);
  }
  return out;
}

/** How high the light stands, in radians. */
const heightAt = (hour) => degToRad(Math.hypot(HIGH * Math.sin((hour - 6) * HOUR), LOW));

const shadow = new THREE.Color();
/** What falls on flat ground. */
const onGround = ({ sun, sunPower, shade, shadePower }, height, out) =>
  out.copy(sun).multiplyScalar(sunPower * lerp(Math.sin(height), 1, SOFT))
    .add(shadow.copy(shade).multiplyScalar(shadePower));
const NOON = onGround(lightAt(12), heightAt(12), new THREE.Color());

/** Where the light comes from, as east, north and up: the sun by day and the moon at night, both from east to west. */
function directionAt(hour, out) {
  const night = 1 - smoothstep(hour, ...DAWN) + smoothstep(hour, ...DUSK);
  const angle = (hour - 6) * HOUR, height = heightAt(hour);
  const east = Math.cos(angle), north = LEAN * Math.abs(Math.sin(angle));
  const aside = ((1 - 2 * night) * Math.cos(height)) / Math.hypot(east, north); // the moon is opposite the sun
  return out.set(east * aside, north * aside, Math.sin(height)).normalize();
}

/** Which part of DAY it is. */
const partAt = (hour) => euclideanModulo(DAY.findLastIndex(({ from }) => from <= hour), DAY.length);
/** Hours per second. */
function speedAt(hour) {
  const i = partAt(hour), { from, minutes } = DAY[i], until = DAY[(i + 1) % DAY.length].from;
  return euclideanModulo(until - from, 24) / (minutes * 60);
}

export class Daytime {
  constructor() {
    /** Where the player is, 0 to 24. */
    this.hour = MORNING;
    /** The hour at which time stands still for the player, or null. */
    this.always = null;
    /** The light you wait for, see DAY, or null. */
    this.until = null;
    /** Where it is noon, in radians to the east. null: the day still has to begin. */
    this.noon = null;
    /** Like an entry of HOURS. */
    this.light = lightAt(MORNING);
    this.from = directionAt(MORNING, new THREE.Vector3());
    /** From the planet to the sun. */
    this.sun = new THREE.Vector3(0, 0, 1);
  }

  /** The next day begins in the morning. */
  restart() {
    this.noon = null;
  }
  /** What photos you can take, see DAY. null is any: the player chose that time stands still. */
  get forPhotos() {
    return this.always === null ? DAY[partAt(this.hour)].light : null;
  }

  /** @param {THREE.Vector3} at where the player is */
  update(dt, at) {
    const here = Math.atan2(at.x, at.z);
    const hour = this.always ?? (this.noon === null ? MORNING : null);
    if (hour !== null) this.noon = here - (hour - 12) * HOUR;
    this.hour = euclideanModulo((here - this.noon) / HOUR + 12, 24);
    if ([null, this.until].includes(this.forPhotos)) this.until = null;
    if (hour === null) this.noon -= (this.until ? QUICK : speedAt(this.hour)) * HOUR * dt;
    this.sun.set(Math.sin(this.noon), 0, Math.cos(this.noon));

    const light = lightAt(this.hour, this.light);
    directionAt(this.hour, this.from);
    const ground = onGround(light, heightAt(this.hour), uniforms.light.value);
    ground.setRGB(ground.r / NOON.r, ground.g / NOON.g, ground.b / NOON.b);
    for (const part of ['lamps', 'mist', 'veil']) uniforms[part].value = light[part];
    for (const part of ['horizon', 'top', 'haze']) uniforms[part].value.copy(light[part]);
    uniforms.shine.value.copy(light.sun).multiplyScalar(light.sunPower);
  }
}

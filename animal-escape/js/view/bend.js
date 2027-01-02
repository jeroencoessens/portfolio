/**
 * The land is a strip that closes into a ring: x is sideways, h is up, and `along` runs with the route. Everything is
 * built flat, and the shaders bend it over a planet. Close by that planet is large, so you look far over the land.
 * From far away it is exactly as small as the route is long, and the strip closes into a little ball.
 */
import * as THREE from 'three';
import { BOARD } from '../config/economy.js';
import { wayTo } from './maths.js';

export const SPACING = 4; // units between two tiles
export const LENGTH = BOARD.length * SPACING;
/** The radius of the ball. */
export const BALL = LENGTH / (2 * Math.PI);
/** Half the width of the land: at the ball its edges meet at the poles. */
export const HALF = (BALL * Math.PI) / 2;
/**
 * So much of the ring lies behind you, the rest ahead. There the ends of the strip meet, or there is a gap while it is
 * not closed, so that place may never be in sight. The higher you are, the more you see of what is behind you.
 */
const BEHIND = { near: 30, far: 68 };
/** From here on you are high. */
const HIGH = 0.25;
/** Close by: how round the land is along the route, and sideways. */
const WIDE = { along: 235, side: 420 };

/** Shared by all materials. */
export const bend = {
  bend: { value: new THREE.Vector4(1 / WIDE.along, 1 / WIDE.side, 1, 0) }, // 1 / radius twice, height of the land, ball
  focus: { value: 0 }, // what lies on top of the planet
  behind: { value: BEHIND.near },
  big: { value: 1 }, // the size of everything that stands on it
};

const { lerp } = THREE.MathUtils;

/** @param {number} ball 0 = close by, 1 = the whole planet */
export function shape(ball) {
  const v = bend.bend.value;
  // In between, the curve grows evenly and not the radius: that looks like rolling up.
  v.x = lerp(1 / WIDE.along, 1 / BALL, ball);
  v.y = lerp(1 / WIDE.side, 1 / BALL, ball);
  v.z = lerp(1, 0.62, ball);
  v.w = ball;
  bend.big.value = lerp(1, 1.18, ball);
  bend.behind.value = ball > HIGH ? BEHIND.far : BEHIND.near;
}

/** The shortest way from one place on the route to another: the ring closes. Less than 0 is back. */
export const wayAlong = (from, to) => wayTo(from, to, LENGTH);
/** How far ahead something is, from a bit behind you to nearly the whole way round. */
export function ahead(along) {
  const { focus, behind } = bend;
  return THREE.MathUtils.euclideanModulo(along - focus.value + behind.value, LENGTH) - behind.value;
}

/** Close by, this is what you see of the route: [from, to, and so far there are shadows]. */
const SEEN = [-24, 92, 54];
/** Whether you can see what is there, and whether it has a shadow. With the whole planet in view: always. */
export const inView = (ahead) => bend.bend.value.w > 0 || (ahead > SEEN[0] && ahead < SEEN[1]);
export const inShade = (ahead) => bend.bend.value.w > 0 || (ahead > SEEN[0] && ahead < SEEN[2]);

const side = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3();

/** The directions at a place on the strip: sideways, up, and back along the route. */
function frame(x, rel) {
  const { x: kAlong, y: kSide } = bend.bend.value, a = rel * kAlong, b = x * kSide;
  const sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
  side.set(cb, -sb * ca, sb * sa);
  up.set(sb, cb * ca, -cb * sa);
  back.set(0, sa, ca);
}

/** Where something is in the world, by how far ahead it is. */
export function lift(x, h, rel, out = new THREE.Vector3()) {
  const { x: kAlong, y: kSide } = bend.bend.value, a = rel * kAlong, b = x * kSide, wide = 1 / kSide + h;
  const far = 1 / kAlong + wide * Math.cos(b) - 1 / kSide;
  return out.set(wide * Math.sin(b), far * Math.cos(a) - 1 / kAlong, -far * Math.sin(a));
}
/** And the other way round: above which place on the strip something is. As x, height, and how far ahead. */
export function drop({ x, y, z }, out = new THREE.Vector3()) {
  const { x: kAlong, y: kSide } = bend.bend.value, wide = Math.hypot(y + 1 / kAlong, z) - 1 / kAlong + 1 / kSide;
  return out.set(Math.atan2(x, wide) / kSide, Math.hypot(x, wide) - 1 / kSide, Math.atan2(-z, y + 1 / kAlong) / kAlong);
}
/** How far below the level line the land ends, when you are so high. */
export const edgeBelow = (h) => Math.acos(1 / (1 + Math.max(0, h) * bend.bend.value.x));
/** Where a place on the land is in the world. */
export const toWorld = (x, h, along, out) => lift(x, h * bend.bend.value.z, ahead(along), out);
/** The same for something above the ground there, which does not get flatter with the land. */
export function above(x, h, along, y, out = new THREE.Vector3()) {
  toWorld(x, h, along, out);
  frame(x, ahead(along));
  return out.addScaledVector(up, y * bend.big.value);
}
/** Turn a direction on the strip (x sideways, y up, z back) into one in the world. */
export function turnOut(x, rel, v) {
  frame(x, rel);
  const { x: a, y: b, z: c } = v;
  return v.set(0, 0, 0).addScaledVector(side, a).addScaledVector(up, b).addScaledVector(back, c);
}
/** And the other way round. */
export function turnIn(x, rel, v) {
  frame(x, rel);
  return v.set(v.dot(side), v.dot(up), v.dot(back));
}
export const direct = (x, along, v) => turnOut(x, ahead(along), v);

/** For the vertex shaders: `stand` finds the place and the directions, and `bent` turns a direction. */
export const BEND = /* glsl */ `
uniform vec4 bend;
uniform float focus;
uniform float behind;
uniform float big;
vec3 atSide, atUp, atBack, atPlace;
float aheadOf( float along ) { return mod( along - focus + behind, ${LENGTH.toFixed(1)} ) - behind; }
void stand( vec3 place ) { // x, height, how far ahead
  float a = place.z * bend.x, b = place.x * bend.y;
  float sa = sin( a ), ca = cos( a ), sb = sin( b ), cb = cos( b );
  atSide = vec3( cb, - sb * ca, sb * sa );
  atUp = vec3( sb, cb * ca, - cb * sa );
  atBack = vec3( 0.0, sa, ca );
  float wide = 1.0 / bend.y + place.y * bend.z;
  float far = 1.0 / bend.x + wide * cb - 1.0 / bend.y;
  atPlace = vec3( wide * sb, far * ca - 1.0 / bend.x, - far * sa );
}
vec3 bent( vec3 v ) { return atSide * v.x + atUp * v.y + atBack * v.z; }
`;

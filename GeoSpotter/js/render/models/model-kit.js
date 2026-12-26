// Turns the models of js/data/models/models.js into three.js geometry, once each, shared by every copy.
//   nearMeshes()  a model close by: one mesh for all that stays together, one per moving part
//                 (and one more for see-through water), so 1–4 draw calls
//   farGeometry() the same model in one piece with fewer triangles, for many copies in one draw call;
//                 `low` = in as few as it takes to recognise it from far away
// Every vertex carries its paint (attributes `paint` and `glow`, see render/models/toon.js), so a model
// needs only one material however many colours it has.

import * as THREE from 'three';
import { TAU } from '../../core/base/maths.js';
import { CONFIG } from '../../config.js';
import { CREATURES, MARKS, PAINT, PAINT_LIKE, PLACES } from '../../data/models/models.js';
import { QUIRKS } from '../../data/models/quirks.js';
import { quirkOf } from '../../core/wildlife/quirks.js';
import { MOVES } from './toon.js';

/**
 * The model of a species: its shape, with the colours of its coat (`coat` in data/wildlife/catalog.js) for the paints it has
 * differently, like a robin's breast, and the parts that only some have (`only`: a cobra's hood) when its coat gives them a
 * colour. Its own colour isn't in here: that comes with every copy (coatOf in core/wildlife/skins.js).
 */
export function creatureRecipe({ id, art, coat }) {
  if (!painted.has(id)) {
    const shape = plainRecipe(art);
    const paint = {};
    for (const key of new Set([...Object.keys(coat || {}), ...Object.keys(PAINT_LIKE)])) {
      const color = coat?.[key] || coat?.[PAINT_LIKE[key]];
      if (color && key !== 'main') paint[key] = { color };
    }
    const parts = CREATURES[art].parts.filter((p) => !p.only || coat?.[p.m]);
    painted.set(id, Object.keys(paint).length ? { ...shape, parts, shape, paint } : shape);
  }
  return painted.get(id);
}
const painted = new Map(); // species id → its recipe, always the same object, so what's built from it is kept

/** A shape without the parts that only some species have. */
function plainRecipe(art) {
  if (!plain.has(art)) plain.set(art, { ...CREATURES[art], quirk: quirkOf(art, QUIRKS), parts: CREATURES[art].parts.filter((p) => !p.only) });
  return plain.get(art);
}
const plain = new Map(); // shape → its recipe

/** The same shape in one colour, the one that comes with the copy: an animal too far away to tell what it is. */
export function shadeRecipe({ art }) {
  if (!shades.has(art)) shades.set(art, { ...plainRecipe(art), paint: ONE_COLOR });
  return shades.get(art);
}
const shades = new Map(); // shape → its recipe
const ONE_COLOR = Object.fromEntries(Object.keys(PAINT).map((name) => [name, { tint: 1 }]));

export const placeRecipe = (asset) => PLACES[asset];
export { MARKS };

// --- shapes ------------------------------------------------------------------------------------

const polygon = (points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

/** Fewer segments from far away (detail < 1), but never fewer than `min` (a bit less when it's very far), nor more than the shape has. */
const seg = (n, detail, min) => Math.min(n, Math.max(detail < 0.5 ? Math.max(2, Math.ceil(min * 0.7)) : min, Math.round(n * detail)));

function heart(size, detail) {
  const s = new THREE.Shape();
  s.moveTo(0, -1);
  s.bezierCurveTo(-0.2, -0.75, -1.2, -0.25, -1.2, 0.35);
  s.bezierCurveTo(-1.2, 0.95, -0.45, 1.15, 0, 0.6);
  s.bezierCurveTo(0.45, 1.15, 1.2, 0.95, 1.2, 0.35);
  s.bezierCurveTo(1.2, -0.25, 0.2, -0.75, 0, -1);
  const round = detail < 0.5 ? { bevelEnabled: false, curveSegments: 2 } : detail < 1 ? { bevelSegments: 1, curveSegments: 4 } : { bevelSegments: 2, curveSegments: 10 };
  return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.15, ...round }).center().scale(size, size, size);
}

// Big parts keep a rounder outline than small ones: from far away you see those.
const SHAPES = {
  sphere: (d, r, w = 12, h = 9) => new THREE.SphereGeometry(r, seg(w, d, r < 0.3 ? 4 : 6), seg(h, d, r < 0.3 ? 3 : 4)),
  dome: (d, r, w = 14, h = 7) => new THREE.SphereGeometry(r, seg(w, d, 6), seg(h, d, 2), 0, TAU, 0, Math.PI / 2),
  cylinder: (d, top, bottom, h, n = 8) => new THREE.CylinderGeometry(top, bottom, h, seg(n, d, bottom < 0.5 ? 3 : 6)),
  cone: (d, r, h, n = 8) => new THREE.ConeGeometry(r, h, seg(n, d, r < 0.5 ? 3 : 6)),
  box: (d, x, y, z) => new THREE.BoxGeometry(x, y, z),
  ico: (d, r) => new THREE.IcosahedronGeometry(r, 0),
  octa: (d, r) => new THREE.OctahedronGeometry(r, 0),
  circle: (d, r, n = 24, from = 0, length = TAU) => new THREE.CircleGeometry(r, seg(n, d, 8), from, length),
  ring: (d, inner, outer, n) => new THREE.RingGeometry(inner, outer, seg(n, d, 10)),
  torus: (d, r, tube, m, n) => new THREE.TorusGeometry(r, tube, seg(m, d, 3), seg(n, d, 8)),
  shape: (d, points) => new THREE.ShapeGeometry(polygon(points)),
  prism: (d, points, depth) => new THREE.ExtrudeGeometry(polygon(points), { depth, bevelEnabled: false }),
  heart: (d, size) => heart(size, d),
};

// --- merging -----------------------------------------------------------------------------------

/** Collects parts into one geometry. */
class Merger {
  /** @param {object} [paint]  the paints this model has differently (creatureRecipe) */
  constructor(paint = {}) {
    this.paint = { ...PAINT, ...paint };
    this.a = { position: [], normal: [], paint: [], glow: [], move: [] };
    this.index = [];
  }

  /** One part, with its mirrored, turned and inside-out copies; `at` = its pivot when that isn't a mesh of its own. */
  add(part, detail, move, at = [0, 0, 0]) {
    const [kind, ...sizes] = part.g;
    const { s = [1, 1, 1], r = [0, 0, 0], p = [0, 0, 0] } = part;
    const g = SHAPES[kind](detail, ...sizes).scale(...s).rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]).translate(...p);
    const inside = s[0] * s[1] * s[2] < 0; // a mirroring scale turns the triangles over
    const { tint = 0, color, glow = '#000000' } = this.paint[part.m];
    const look = { tint, color: new THREE.Color(color), glow: new THREE.Color(glow), move, at };
    for (let i = 0; i < (part.around || 1); i++) {
      const turn = (i / (part.around || 1)) * TAU;
      this.#copy(g, look, { turn, flip: inside });
      if (part.pair) this.#copy(g, look, { turn, mirror: true, flip: !inside });
      if (part.two) this.#copy(g, look, { turn, flip: !inside, back: true });
      if (part.two && part.pair) this.#copy(g, look, { turn, mirror: true, flip: inside, back: true });
    }
    g.dispose();
  }

  #copy(g, { tint, color, glow, move, at }, { turn, mirror = false, flip = false, back = false }) {
    const { position, normal } = g.attributes;
    const first = this.a.position.length / 3;
    const c = Math.cos(turn);
    const q = Math.sin(turn);
    const side = mirror ? -1 : 1;
    const face = back ? -1 : 1;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) * side;
      const z = position.getZ(i);
      const nx = normal.getX(i) * side * face;
      const nz = normal.getZ(i) * face;
      this.a.position.push(c * x + q * z + at[0], position.getY(i) + at[1], c * z - q * x + at[2]);
      this.a.normal.push(c * nx + q * nz, normal.getY(i) * face, c * nz - q * nx);
      this.a.paint.push(color.r, color.g, color.b, tint);
      this.a.glow.push(glow.r, glow.g, glow.b);
      this.a.move.push(move);
    }
    const order = g.index ? g.index.array : Array.from({ length: position.count }, (_, i) => i);
    for (let i = 0; i < order.length; i += 3) {
      this.index.push(first + order[i], first + order[i + (flip ? 2 : 1)], first + order[i + (flip ? 1 : 2)]);
    }
  }

  geometry(withMoves) {
    const g = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['paint', 4], ['glow', 3], ...(withMoves ? [['move', 1]] : [])]) {
      g.setAttribute(name, new THREE.Float32BufferAttribute(this.a[name], size));
    }
    g.setIndex(this.index);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

// --- models ------------------------------------------------------------------------------------

const SHOWS = { snow: (w) => w.snowy, thaw: (w) => !w.snowy, held: (w) => !w.freed, freed: (w) => w.freed };
const shows = (part, when) => !part.when || !!SHOWS[part.when](when);

const cache = new WeakMap(); // recipe → Map(key → what was built)
function cached(recipe, key, build) {
  if (!cache.has(recipe)) cache.set(recipe, new Map());
  const built = cache.get(recipe);
  if (!built.has(key)) built.set(key, build());
  return built.get(key);
}

export const isBuilt = (recipe) => cache.has(recipe);

/** Throw away what was built from it: a species you only look at on film. All 700 together would take over 70 MB, and one is made again in less than a millisecond. */
export function forget(recipe) {
  for (const built of cache.get(recipe)?.values() ?? []) {
    if (Array.isArray(built)) for (const { geometry } of built) geometry.dispose();
    else built.dispose?.();
  }
  cache.delete(recipe);
}

/** Which version of a model shows now: only what it depends on counts, so most models have one. */
export function variantOf(recipe, when) {
  const uses = cached(recipe, 'uses', () => new Set(recipe.parts.map((p) => p.when)));
  return `${(uses.has('snow') || uses.has('thaw')) && when.snowy ? 'snow' : ''}${(uses.has('held') || uses.has('freed')) && when.freed ? 'freed' : ''}`;
}

const floats = (p) => (p.float ? (p.spin ? 'floatspins' : 'floats') : p.spin ? 'spins' : null);

/**
 * The meshes of a model up close. mover = what moves the mesh: 'still', 'body' (a creature's own
 * movement), 'floats' / 'spins' / 'floatspins', or a moving part's name with its pivot `at`.
 * @param {{snowy?:boolean, freed?:boolean}} when
 * @returns {{mover:string, at:number[], opacity:number, geometry:THREE.BufferGeometry}[]}
 */
export function nearMeshes(recipe, when) {
  return cached(recipe, `near ${variantOf(recipe, when)}`, () => {
    const groups = new Map();
    for (const part of recipe.parts) {
      if (!shows(part, when)) continue;
      const mover = part.a || floats(part) || (recipe.motion && !part.ground ? 'body' : 'still');
      const key = `${mover} ${part.at || ''} ${part.o || 1}`;
      if (!groups.has(key)) groups.set(key, { mover, at: part.at || [0, 0, 0], opacity: part.o || 1, merger: new Merger(recipe.paint) });
      groups.get(key).merger.add(part, 1, 0);
    }
    return [...groups.values()].map(({ merger, ...g }) => ({ ...g, geometry: merger.geometry(false) }));
  });
}

/** How big a part is: its longest side. */
function sizeOf({ g: [kind, ...sizes], s = [1, 1, 1] }) {
  const g = SHAPES[kind](1, ...sizes).scale(...s.map(Math.abs));
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  g.dispose();
  return Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
}

/** The whole model as one geometry, for render/models/many.js. On the horizon a species is only its shape in its own colour, so all of that shape are one draw call. */
export function farGeometry(recipe, when, low = false) {
  if (low && recipe.shape) return farGeometry(recipe.shape, when, low);
  return cached(recipe, `${low ? 'low' : 'far'} ${variantOf(recipe, when)}`, () => {
    const { MODEL_DETAIL, LOW_DETAIL, LOW_MIN_PART } = CONFIG.RENDER;
    const merger = new Merger(recipe.paint);
    for (const part of recipe.parts) {
      if (!shows(part, when) || (low && sizeOf(part) < LOW_MIN_PART * recipe.h)) continue;
      const move = MOVES[floats(part) || (recipe.motion && !part.ground ? recipe.motion : 'still')];
      merger.add(part, low ? LOW_DETAIL : MODEL_DETAIL, move, part.at);
    }
    return merger.geometry(true);
  });
}

/** How high a model reaches (its highest point at rest; fliers hover above the ground). */
export function heightOf(recipe) {
  return cached(recipe, 'height', () => {
    const top = Math.max(...nearMeshes(recipe, {}).filter((m) => m.mover !== 'still' || !recipe.motion).map((m) => m.geometry.boundingBox.max.y + m.at[1]));
    return top + (recipe.motion === 'float' ? 3 : 0);
  });
}

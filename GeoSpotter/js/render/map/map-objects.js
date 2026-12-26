// Everything that stands somewhere on the map: places, wildlife, roaming animals. The app says what to
// draw and in how much detail (core/map/render-set.js); this draws it:
//   full   a Model with moving parts (render/models/model.js), plus what floats around it: a gem over a species you
//          haven't met, a pin over one you look out for, a gold chevron and ripple when you can act on it, your buddy's shimmer
//   model  one copy in a crowd of the same model (render/models/many.js)
//   low    the same in its simplest version, without anything around it
// An animal you can't make out yet is a dark shape at every level, until it shows its colours (`hidden`, core/map/render-set.js).
// Rescue places get a light beam at any distance, and so do the rarest animal around, also while it's a dark shape (one per cluster,
// core/map/render-set.js), and the nearest one of what you look out for. What looks alike is drawn together, so hundreds of objects cost a few dozen draw calls.
//
// Nothing pops: what's new grows out of the ground, what goes shrinks away, and light beams fade. While they do that
// they're drawn apart from the rest (`changing`), so the crowd itself stays as it is.

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { clamp } from '../../core/base/maths.js';
import { hashString } from '../../core/base/hash.js';
import { beamsFor, FULL, LOW, sizeAt } from '../../core/map/render-set.js';
import { quirkAt } from '../../core/wildlife/quirks.js';
import { Beams, Decals } from './decals.js';
import { ManyModels } from '../models/many.js';
import { Model } from '../models/model.js';
import { creatureRecipe, farGeometry, heightOf, MARKS, placeRecipe, shadeRecipe } from '../models/model-kit.js';

const FULL_HEIGHTS_EVERY_S = 0.5; // terrain tiles stream in, so ground heights are measured again now and then
const FAR_HEIGHTS_EVERY_S = 0.25; // …for a part of the far objects at a time
const FAR_PARTS = 8;
const GROW_S = 0.45;
const SHRINK_S = 0.3;
const GROW_SPREAD_S = 0.5; // things that arrive together don't start at the same moment
const BEAM_FADE = 3; // per second
const RARE_GLOW = 0.75; // the light over a rare animal, where a rescue is 1
const REVEAL_S = 0.5; // from a dark shape to its own colours
const WHITE = new THREE.Color('#ffffff');
const LAVENDER = new THREE.Color('#d6cfe0');
const GREY = new THREE.Color('#b5b3a6'); // a place that's done looks washed out

// Ground marks per sort of object, in the model's own units: shadow radius, ring radius, the ring's inner edge.
const SPAWN_MARKS = { shadow: 1.2, ring: 1.42, inner: 0.81 };
const PLACE_MARKS = { shadow: 3.5, ring: 3.5, inner: 0.857 };

/** How much of its size something has: quick at first, then settling. */
const shown = ({ show }) => (show >= 1 ? 1 : show <= 0 ? 0 : 1 - (1 - show) ** 3);

export class MapObjects {
  /** @param {import('./three-layer.js').ThreeLayer} layer  coordinates, ground heights, the scene */
  constructor(layer) {
    this.layer = layer;
    const C = CONFIG.COLORS;
    const colors = { gold: C.POI_NEAR, goldGlow: C.POI_NEAR_EMISSIVE, done: C.POI_DONE, visited: C.POI_VISITED, hidden: C.HIDDEN, hiddenRing: C.HIDDEN_RING, sought: C.SOUGHT };
    this.colors = Object.fromEntries(Object.entries(colors).map(([name, color]) => [name, new THREE.Color(color)]));
    /** @type {Map<string, object>} everything drawn, by POI id (see #create) */
    this.all = new Map();
    this.list = []; // …the same, in drawing order
    this.lights = []; // …those that can have a light beam: rescue places, rare animals, and what you look out for
    this.full = []; // the ones with a Model
    this.changing = new Set(); // those that just came and are still growing
    this.leaving = new Map(); // id → those that aren't there any more and are still shrinking
    this.lit = null; // the ones that have it (null = choose again)

    this.far = new ManyModels(layer.scene); // redrawn when something changes
    this.farDecals = new Decals(layer.scene, -3);
    this.moving = new ManyModels(layer.scene); // the growing and shrinking ones: every frame
    this.marks = new ManyModels(layer.scene); // gems, pins, chevrons, sparks over the full models: every frame
    this.beams = new Beams(layer.scene);
    this.geo = Object.fromEntries(['gem', 'pin', 'chevron', 'spark'].map((name) => [name, farGeometry(MARKS[name], {})]));
    this.farDirty = false;
    this.farScale = 0; // the zoom scale they were last drawn at
    this.fullTimer = 0;
    this.farTimer = 0;
    this.farPart = 0;
    this.snowy = false;
  }

  // --- what to draw ------------------------------------------------------------------------------

  /**
   * Draw exactly these.
   * @param {{poi:object, level:'full'|'model'|'low', d:number}[]} wanted  d = metres from the player
   * @param {(poi) => object} stateOf  how a new one looks (see setState)
   */
  sync(wanted, stateOf) {
    const ids = new Set(wanted.map((w) => w.poi.id));
    for (const [id, o] of this.all) {
      if (!ids.has(id)) this.#leave(o);
    }
    for (const { poi, level, d } of wanted) {
      let o = this.all.get(poi.id);
      const moved = o && !poi.moving && (o.poi.lat !== poi.lat || o.poi.lng !== poi.lng);
      if (o && (o.poi.kind !== poi.kind || moved)) {
        this.#leave(o); // OpenStreetMap knows better than the map's tiles what it is, or where
        o = null;
      }
      if (!o) o = this.#enter(poi, stateOf(poi));
      o.poi = poi; // the app rebuilds POI objects (roamers move the new one)
      if ((o.level === LOW) !== (level === LOW)) o.farGeometry = null;
      o.level = level;
      o.d = d;
      if (level === FULL && !o.model) {
        o.model = new Model(o.recipe, { phase: o.phase, ...o.when });
        this.layer.scene.add(o.model.root);
        this.#look(o);
      } else if (level !== FULL && o.model) {
        o.model.dispose();
        o.model = null;
      }
    }
    this.list = [...this.all.values()];
    this.full = this.list.filter((o) => o.model);
    this.#findLights();
    this.farDirty = true;
  }

  #findLights() {
    this.lights = this.list.filter((o) => o.landmark || o.rare || o.state.led || o.glow > 0); // (the last one still has to fade)
    this.lit = null;
  }

  /** It's gone, or it's another thing now: let it shrink away. */
  #leave(o) {
    this.all.delete(o.poi.id);
    this.changing.delete(o);
    this.leaving.get(o.poi.id)?.model?.dispose(); // (gone twice within a blink)
    this.leaving.delete(o.poi.id);
    if (o.show > 0) this.leaving.set(o.poi.id, o);
    else o.model?.dispose();
  }

  /** Something new. When the same sort of thing just left this very spot (you now know its name), it takes over without a blink. */
  #enter(poi, state) {
    const o = this.#create(poi, state);
    for (const [id, was] of this.leaving) {
      if (was.poi.lat !== poi.lat || was.poi.lng !== poi.lng || was.recipe !== o.recipe || !was.own.equals(o.own)) continue;
      Object.assign(o, { show: was.show, model: was.model, yaw: was.yaw, phase: was.phase, glow: was.glow, light: was.light, dark: was.dark });
      this.leaving.delete(id);
      if (o.model) this.#look(o);
      break;
    }
    this.all.set(poi.id, o);
    if (o.show < 1) this.changing.add(o);
    return o;
  }

  #create(poi, state) {
    const { WORLD_SCALE } = CONFIG.RENDER;
    const kind = CONFIG.POI_KINDS[poi.kind] || CONFIG.POI_KINDS.green;
    const spawn = poi.spawn;
    const seed = hashString(poi.id);
    const recipe = spawn ? creatureRecipe(spawn.entry) : placeRecipe(kind.asset);
    const own = new THREE.Color(spawn ? spawn.coat : kind.color); // its coat's or kind's colour
    const o = {
      poi,
      recipe,
      model: null,
      level: null,
      state,
      x: 0,
      y: 0, // the ground
      z: 0,
      yaw: spawn ? (seed % 628) / 100 : 0, // varied facing, the same every time
      phase: (seed % 1000) / 159, // so they don't move in step
      base: WORLD_SCALE * (spawn ? CONFIG.SPAWNS.SCALE : kind.scale),
      d: 0, // metres from the player when this was chosen
      size: 1, // its scale in the last frame
      lift: spawn ? 0.25 : 0, // feet stay out of a slope
      height: heightOf(recipe),
      marks: spawn ? SPAWN_MARKS : PLACE_MARKS,
      own,
      rare: !!spawn && spawn.entry.rarity >= CONFIG.RARE_FROM,
      ownRing: !spawn ? own : spawn.entry.rarity >= CONFIG.RARE_FROM ? this.colors.gold : new THREE.Color(spawn.tint),
      color: new THREE.Color(),
      ringColor: new THREE.Color(),
      gem: !!spawn && !spawn.met,
      landmark: !spawn && !!kind.landmark,
      show: -((seed % 97) / 97) * (GROW_SPREAD_S / GROW_S), // 0…1 while it grows (below 0 = not yet)
      glow: 0, // its beam, 0…1
      pop: 0, // a short bounce after a reward, or when it shows itself (1 → 0)
      dark: 0, // how much of its colours is hidden (1 → 0 when it shows itself)
      when: { snowy: this.snowy, freed: !!state.spent },
      farGeometry: null,
    };
    this.#put(o);
    this.#look(o);
    return o;
  }

  /** Its spot in the scene. */
  #put(o) {
    const p = this.layer.toLocal(o.poi.lat, o.poi.lng);
    o.x = p.x;
    o.z = p.z;
    o.y = this.layer.elevationAt(o.poi.lat, o.poi.lng);
  }

  /** The scene's origin moved: everything gets its new spot. */
  replace() {
    for (const o of [...this.list, ...this.leaving.values()]) this.#put(o);
    this.farDirty = true;
  }

  // --- how it looks --------------------------------------------------------------------------------

  /**
   * Change part of an object's look: {near, spent, visited, sensed, sought, led, hidden, rescue}.
   *   near    in reach AND you can act on it (js/app decides): gold, a pulse, a chevron and a ripple
   *   spent   liberated: washed out, the animals out of their cage
   *   visited a stop: 1 right after a visit, fading to 0 when it's ready again
   *   sensed  wildlife your buddy senses: a soft lavender shimmer
   *   sought  a species you look out for: a pin over it; led: the nearest one of those, with a light
   *   hidden  an animal too far away to tell what it is: a dark shape
   *   rescue  an animal waits here: the beam shines (dim otherwise, off once liberated)
   */
  setState(id, patch) {
    const o = this.all.get(id);
    if (!o) return;
    const was = o.state;
    const now = { ...was, ...patch };
    const same = ['near', 'spent', 'sensed', 'sought', 'led', 'hidden', 'rescue'].every((k) => !!was[k] === !!now[k]) && Math.abs((now.visited || 0) - (was.visited || 0)) < 0.02;
    if (same) return;
    o.state = now;
    if (was.hidden && !now.hidden) {
      if (o.model) o.pop = 1;
      else o.dark = 0; // a copy shows its colours at once, and doesn't do it again when you come closer
    }
    if (o.landmark || !!was.led !== !!now.led) this.#findLights();
    this.#look(o);
  }

  #look(o) {
    const { near, spent, sought, hidden, visited = 0 } = o.state;
    const { gold, goldGlow, done, hiddenRing } = this.colors;
    const fade = clamp(visited);
    // Wildlife keeps its own colour (its ring turns gold); a place takes the state's colour.
    if (o.poi.spawn) o.color.copy(o.own);
    else if (near) o.color.copy(gold);
    else if (spent) o.color.copy(o.own).lerp(GREY, 0.6);
    else o.color.copy(o.own).lerp(this.colors.visited, fade * 0.9);
    if (hidden) o.dark = 1;
    if (hidden) o.ringColor.copy(hiddenRing);
    else if (near) o.ringColor.copy(gold);
    else if (spent) o.ringColor.copy(done);
    else if (sought) o.ringColor.copy(this.colors.sought);
    else o.ringColor.copy(o.ownRing).lerp(this.colors.visited, fade);
    this.#setWhen(o, { freed: !!spent });
    if (o.model) o.model.paint(o.color, near && !o.poi.spawn ? goldGlow : undefined);
    else this.farDirty = true;
  }

  #setWhen(o, when) {
    Object.assign(o.when, when);
    o.farGeometry = null;
    o.model?.setWhen(o.when);
  }

  /** Snow on the trees and ice on the ponds, or not. */
  setSnowy(snowy) {
    if (snowy === this.snowy) return;
    this.snowy = snowy;
    for (const o of this.list) this.#setWhen(o, { snowy });
    this.farDirty = true;
  }

  /** A short bounce when you earn something here. */
  celebrate(id) {
    const o = this.all.get(id);
    if (o) o.pop = 1;
  }

  // --- every frame -----------------------------------------------------------------------------------

  /** @param {Decals} decals  this frame's ground marks (ThreeLayer clears and draws them) */
  update(dt, t, decals) {
    const zoom = this.layer.objectScale;
    this.lit ??= this.#chooseBeams();
    this.#refreshHeights(dt);
    this.#grow(dt);
    if (this.farDirty || this.farScale !== zoom) this.#drawFar(zoom);
    this.marks.begin();
    this.moving.begin();
    for (const o of this.full) this.#drawFull(o, dt, t, zoom, decals);
    for (const o of this.changing) if (!o.model) this.#drawCopy(o, zoom, this.moving, decals);
    for (const o of this.leaving.values()) o.model ? this.#drawFull(o, dt, t, zoom, decals) : this.#drawCopy(o, zoom, this.moving, decals);
    this.moving.end();
    this.marks.end();
    this.beams.begin();
    for (const o of this.lights) this.#drawBeam(o, dt, t, decals, this.lit.has(o.poi.id));
    for (const o of this.leaving.values()) if (o.glow > 0) this.#drawBeam(o, dt, t, decals, false);
    this.beams.end();
  }

  #grow(dt) {
    let busy = false;
    for (const o of this.changing) {
      o.show = Math.min(1, o.show + dt / GROW_S);
      if (o.show < 1) busy = true;
    }
    if (this.changing.size && !busy) {
      this.changing.clear(); // all at once: the crowd is drawn again once, not for each of them
      this.farDirty = true;
    }
    for (const [id, o] of this.leaving) {
      o.show -= dt / SHRINK_S;
      if (o.show > 0) continue;
      o.model?.dispose();
      this.leaving.delete(id);
    }
  }

  /** How big it's drawn. From above, what doesn't matter yet doesn't stand out: dark shapes and landmarks, unless they have a beam. */
  #sizeOf(o, zoom) {
    const { near, hidden } = o.state;
    const quiet = !this.lit.has(o.poi.id) && (o.landmark ? !near : o.model ? o.dark : !!hidden);
    return o.base * sizeAt(o.d, zoom, CONFIG.RENDER, Number(quiet)) * shown(o);
  }

  #drawFull(o, dt, t, zoom, decals) {
    const { model, poi, state, marks } = o;
    if (poi.moving) {
      this.#put(o); // app/wildlife/clearing.js moves roaming animals along their path
      o.yaw = (-(poi.heading || 0) * Math.PI) / 180;
    }
    model.animate(t, dt, { walking: poi.moving, spin: state.near ? 2.5 : 0.6 });
    if (!poi.moving && !state.hidden && model.motion !== 'jump') model.quirk(quirkAt(t, o.phase, CONFIG.QUIRKS)); // (a fish leaps anyway)
    let k = this.#sizeOf(o, zoom);
    if (state.near) k *= 1.08 + Math.sin(t * 6) * 0.06;
    if (o.pop > 0) {
      k *= 1 + Math.sin(o.pop * Math.PI) * 0.35;
      o.pop = Math.max(0, o.pop - dt * 1.8);
    }
    if (o.dark > 0) {
      if (!state.hidden) o.dark = Math.max(0, o.dark - dt / REVEAL_S);
      model.shade(this.colors.hidden, o.dark);
    }
    o.size = k;
    model.root.visible = k > 0;
    if (k <= 0) return;
    model.root.position.set(o.x, o.y + o.lift, o.z);
    model.root.rotation.y = o.yaw;
    model.root.scale.setScalar(k);

    decals.shadow(o.x, o.y, o.z, marks.shadow * k);
    decals.add(o.x, o.y, o.z, marks.ring * k, o.ringColor, 0.85, marks.inner);
    const top = o.y + o.lift + o.height * k;
    if (state.sought) this.marks.add(this.geo.pin, o.x, top + (0.5 + 0.35 * Math.abs(Math.sin(t * 2.6 + o.phase))) * k, o.z, 0, k, this.colors.sought);
    else if (o.gem && !state.hidden) this.marks.add(this.geo.gem, o.x, top + 0.7 * k, o.z, 0, k, WHITE, o.phase);
    if (state.near) {
      const bounce = Math.abs(Math.sin(t * 3.2)) * 0.8;
      if (!state.sought) this.marks.add(this.geo.chevron, o.x, top + (1.4 + bounce) * k, o.z, t * 1.5, k, WHITE);
      const u = (t * 0.7 + o.phase) % 1;
      decals.add(o.x, o.y, o.z, marks.ring * (1 + u * 1.3) * k, this.colors.gold, 0.75 * (1 - u), 0.92);
    } else if (state.sensed) {
      const w = Math.sin(t * 2.2 + o.phase);
      decals.add(o.x, o.y, o.z, marks.ring * (1.6 + 0.28 * w) * k, LAVENDER, 0.45 + 0.25 * w, 0.92);
      for (let i = 0; i < 3; i++) {
        const a = t * 1.3 + o.phase + (i * Math.PI * 2) / 3;
        this.marks.add(this.geo.spark, o.x + Math.cos(a) * 1.1 * k, top + (0.4 + Math.sin(t * 2 + i) * 0.3) * k, o.z + Math.sin(a) * 1.1 * k, a * 2, k, WHITE);
      }
    }
  }

  #chooseBeams() {
    const { BEAM_SPACING_M, RARE_SPACING_M } = CONFIG.RENDER;
    const chosen = (objects, spacingM, rank) => beamsFor(objects.map((o) => ({ id: o.poi.id, lat: o.poi.lat, lng: o.poi.lng, rank: rank(o) })), spacingM);
    return new Set([
      ...chosen(this.lights.filter((o) => o.landmark && !o.state.spent), BEAM_SPACING_M, (o) => Number(!!o.state.rescue)),
      ...chosen(this.lights.filter((o) => o.rare && !o.state.led), RARE_SPACING_M, (o) => o.poi.spawn.entry.rarity),
      ...this.lights.filter((o) => o.state.led).map((o) => o.poi.id),
    ]);
  }

  #drawBeam(o, dt, t, decals, lit) {
    const { near, led, rescue } = o.state;
    const target = !lit || (led && near) ? 0 : led ? 1 : o.rare ? RARE_GLOW : rescue ? 1 : 0.22;
    o.glow += Math.min(BEAM_FADE * dt, Math.max(-BEAM_FADE * dt, target - o.glow));
    if (o.glow <= 0) return;
    const level = o.glow;
    const k = o.size;
    const pulse = 0.78 + 0.22 * Math.sin(t * 2.4 + o.phase);
    if (lit) o.light = led ? this.colors.sought : o.rare ? this.colors.gold : o.own; // it keeps that while it goes out
    this.beams.add(o.x, o.y, o.z, k, o.light, level * pulse);
    decals.add(o.x, o.y, o.z, (o.landmark ? 5.4 : 3.2) * (1 + 0.08 * Math.sin(t * 2.4 + o.phase)) * k, o.light, 0.65 * level * pulse, 0.78);
  }

  #drawFar(zoom) {
    this.far.begin();
    this.farDecals.begin();
    for (const o of this.list) if (!o.model && !this.changing.has(o)) this.#drawCopy(o, zoom, this.far, this.farDecals);
    this.far.end();
    this.farDecals.end();
    this.farDirty = false;
    this.farScale = zoom;
  }

  /** One of many: a copy of its model, with its marks when it's not too far away. */
  #drawCopy(o, zoom, models, decals) {
    const { hidden, sought } = o.state;
    const k = (o.size = this.#sizeOf(o, zoom));
    if (k <= 0) return;
    o.farGeometry ??= farGeometry(hidden ? shadeRecipe(o.poi.spawn.entry) : o.recipe, o.when, o.level === LOW);
    models.add(o.farGeometry, o.x, o.y + o.lift, o.z, o.yaw, k, hidden ? this.colors.hidden : o.color, o.phase);
    if (sought) models.add(this.geo.pin, o.x, o.y + o.lift + (o.height + 0.6) * k, o.z, 0, k, this.colors.sought);
    if (o.level === LOW) return;
    decals.shadow(o.x, o.y, o.z, o.marks.shadow * k);
    decals.add(o.x, o.y, o.z, o.marks.ring * k, o.ringColor, 0.7, o.marks.inner);
    if (o.gem && !hidden && !sought) models.add(this.geo.gem, o.x, o.y + o.lift + (o.height + 0.7) * k, o.z, 0, k, WHITE, o.phase);
  }

  #refreshHeights(dt) {
    if (!this.layer.hasTerrain) return;
    const measure = (o) => {
      const y = this.layer.elevationAt(o.poi.lat, o.poi.lng);
      const moved = Math.abs(y - o.y) > 0.05;
      if (moved) o.y = y;
      return moved;
    };
    if ((this.fullTimer += dt) > FULL_HEIGHTS_EVERY_S) {
      this.fullTimer = 0;
      this.full.forEach(measure);
    }
    if ((this.farTimer += dt) > FAR_HEIGHTS_EVERY_S) {
      this.farTimer = 0;
      this.farPart = (this.farPart + 1) % FAR_PARTS;
      for (let i = this.farPart; i < this.list.length; i += FAR_PARTS) if (!this.list[i].model && measure(this.list[i])) this.farDirty = true;
    }
  }

  // --- where it is on screen ---------------------------------------------------------------------------

  /** The POI drawn nearest to a point of the map container (CSS px), within `radiusPx`, or null. */
  pick(x, y, radiusPx = 44) {
    let best = null;
    let bestD = radiusPx;
    for (const o of this.list) {
      for (const up of [0, 0.5, 1]) {
        const p = this.layer.screenOf(o.x, o.y + up * this.#top(o), o.z);
        const d = p ? Math.hypot(p.x - x, p.y - y) : Infinity;
        if (d >= bestD) continue;
        bestD = d;
        best = o.poi;
      }
    }
    return best;
  }

  /** Where an object is on screen (its upper half), or null if it isn't drawn or behind you. */
  pointOf(id) {
    const o = this.all.get(id);
    return o ? this.layer.screenOf(o.x, o.y + 0.7 * this.#top(o), o.z) : null;
  }

  #top = (o) => o.height * o.size;

  /** Something is bouncing: worth a smooth frame rate. */
  get busy() {
    return this.full.some((o) => o.pop > 0);
  }

  /** How many are drawn, per level (debug panel). */
  get counts() {
    const n = { full: 0, model: 0, low: 0 };
    for (const o of this.list) n[o.level]++;
    return n;
  }
}

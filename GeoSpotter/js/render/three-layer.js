// three.js scene drawn inside MapLibre's WebGL context as a custom layer.
//
// Coordinate system of the scene (metres, local to `origin`):
//   +X = east, +Y = up (metres above sea level), +Z = south   ("north" is −Z, three.js's usual "forward")
//
// MapLibre hands us a projection matrix for mercator space each frame; we append
// translate(origin) · scale(metres → mercator units) · rotateX(90°) so plain metre
// coordinates land in the right place. Keeping coordinates relative to a nearby
// origin keeps float32 precision on the GPU (re-based when the player wanders off).
// With 3D terrain on, objects are lifted to map.queryTerrainElevation() — the same
// (exaggerated) height MapLibre draws the ground at.

import * as THREE from 'three';
import { MercatorCoordinate } from 'maplibre-gl';
import { createPoiVisual, createAvatar, createSignpost, setVisualState, disposeVisual, preloadModels } from './assets.js';
import { createCreatureVisual, animateCreature, setCreatureWinter } from './creatures.js';
import { WeatherFX } from './weather-fx.js';
import { FarPins } from './far-pins.js';
import { DECAL_LAYER } from './decals.js';
import { haversineM, wrapPi } from '../core/geo.js';
import { hashString } from '../core/spawns.js';

const REBASE_DISTANCE_M = 1500;

// "Ready, tap me" marker shown on things in reach that you can act on: a gold chevron bobbing
// above the object and a ripple spreading on the ground. Shared geometry/materials.
const MARKER_GOLD = new THREE.MeshToonMaterial({ color: '#ffcf33', emissive: '#7a5600' });
const GEO_CHEVRON = new THREE.ConeGeometry(0.55, 1.0, 4).rotateX(Math.PI).rotateY(Math.PI / 4);
const GEO_RIPPLE = new THREE.RingGeometry(0.92, 1.0, 40).rotateX(-Math.PI / 2);
// "Your buddy senses it": a soft lavender ring and sparkles on wildlife of the buddy's kind.
const SHIMMER_SPARK = new THREE.MeshToonMaterial({ color: '#ffffff', emissive: '#8f7dff' });
const GEO_SPARK = new THREE.OctahedronGeometry(0.28, 0);
const ELEVATION_REFRESH_S = 0.5; // terrain tiles stream in, so re-sample heights now and then
const FAR_ELEVATION_REFRESH_S = 2; // …less often for the far pins (there can be hundreds)

export class ThreeLayer {
  constructor(cfg) {
    this.id = 'geospotter-3d';
    this.type = 'custom';
    this.renderingMode = '3d';
    this.cfg = cfg;

    this.scene = new THREE.Scene();
    this.camera = new THREE.Camera();
    this.origin = null;
    this.originMerc = null;
    this.metreScale = 1;
    this.transform = new THREE.Matrix4();

    // Level of detail: things near you are full models (poiObjects); beyond RENDER.FAR_M they are
    // pins (farObjects, drawn by FarPins). Landmarks and roaming animals always stay full.
    /** @type {Map<string, {poi, visual, phase:number, pop:number}>} */
    this.poiObjects = new Map();
    /** @type {Map<string, {poi, x:number, y:number, z:number, d:number, state:object}>} */
    this.farObjects = new Map();
    this.farPins = new FarPins(this.scene, cfg.RENDER.MAX_PINS);
    this.farDirty = false;
    this.farScale = 0; // objectScale the pins were last drawn at
    this.farTimer = 0;
    this.nearIds = new Set(); // ids that should have a full model (a model still loading may land after it went far)
    this.pending = new Set(); // POI ids whose visual is being created (async glb)
    this.colors = {
      near: new THREE.Color(cfg.COLORS.POI_NEAR),
      nearEmissive: new THREE.Color(cfg.COLORS.POI_NEAR_EMISSIVE),
      done: new THREE.Color(cfg.COLORS.POI_DONE),
      visited: new THREE.Color(cfg.COLORS.POI_VISITED),
    };

    this.player = null; // {root, body}
    this.buddy = null; // {visual, motion}: your walking buddy (core/movement.js)
    this.buddyEntry = null;
    this.buddyMood = 'calm';
    this.popups = []; // trail-marker signposts popping up for a few seconds
    this.runners = []; // released animals running back into the wild
    this.playerPos = { lat: 0, lng: 0 };
    this.accuracyDisc = null;
    this.time = 0;
    this.elevationTimer = 0;
    this.gpuStats = null; // {calls, triangles} of the last frame, for the debug panel
    this.objectScale = 1; // grows when zoomed out (MapView.objectScaleFor) so objects stay visible
    this.ready = this.#buildStatic();
  }

  async #buildStatic() {
    this.hemi = new THREE.HemisphereLight('#ffffff', '#6fae7a', 2.2);
    this.sun = new THREE.DirectionalLight('#ffffff', 2.4);
    this.sun.position.set(-0.6, 1, 0.4); // from the north-west, like a classic map
    this.scene.add(this.hemi, this.sun);
    this.weatherFx = new WeatherFX(this.scene);
    if (this.env) this.setEnvironment(this.env);

    await preloadModels(Object.values(this.cfg.POI_KINDS).map((k) => k.model));
    this.player = await createAvatar(this.cfg.PLAYER, this.cfg.RENDER.WORLD_SCALE);
    this.player.baseScale = this.player.root.scale.x;
    this.player.root.scale.setScalar(this.player.baseScale * this.objectScale);
    this.scene.add(this.player.root);

    // Player-centred ground overlays ignore the depth buffer, so they stay visible
    // on slopes instead of sinking half into the terrain.
    this.accuracyDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: this.cfg.COLORS.ACCURACY_CIRCLE,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
        depthTest: false,
      })
    );
    this.accuracyDisc.layers.set(DECAL_LAYER);
    this.scene.add(this.accuracyDisc);

    this.rangeGroup = new THREE.Group();
    this.scene.add(this.rangeGroup);
    this.setProximityRadius(this.cfg.PROXIMITY.RADIUS_M);
  }

  /**
   * Match the 3D scene to the world: light by time of day and weather, falling rain/snow,
   * snow caps on trees and ice on ponds in winter.
   * @param {{daylight:string, weather:string|null, snowy:boolean}} env
   */
  setEnvironment(env) {
    this.env = env;
    if (!this.hemi) return; // applied once the scene is built
    const L = { day: [2.2, 2.4, '#ffffff'], twilight: [1.7, 1.6, '#ffd2a8'], night: [1.1, 0.7, '#9db4ff'] }[env.daylight] || [2.2, 2.4, '#ffffff'];
    const dim = { cloudy: 0.85, fog: 0.8, rain: 0.7, snow: 0.85, storm: 0.55 }[env.weather] ?? 1;
    this.hemi.intensity = L[0] * (0.6 + 0.4 * dim);
    this.sun.intensity = L[1] * dim;
    this.sun.color.set(env.snowy && env.daylight === 'day' ? '#eef4ff' : L[2]);
    this.weatherFx.set(env.weather);
    if (!!env.snowy !== !!this.snowy) {
      this.snowy = !!env.snowy;
      setCreatureWinter(this.snowy);
      for (const e of this.poiObjects.values()) for (const m of e.visual.snowParts || []) m.visible = this.snowy;
      for (const m of this.buddy?.visual.snowParts || []) m.visible = this.snowy;
    }
  }

  /**
   * The object drawn nearest to a screen point (CSS px in the map container), within
   * `radiusPx`, or null. Projects each object's ground point and its top with the same
   * matrix MapLibre used for the last frame.
   */
  pick(x, y, width, height, radiusPx = 44) {
    const m = this.camera.projectionMatrix;
    const v = new THREE.Vector4();
    let best = null;
    let bestD = radiusPx;
    const test = (poi, px, py, pz, ups) => {
      for (const up of ups) {
        v.set(px, py + up, pz, 1).applyMatrix4(m);
        if (v.w <= 0) continue;
        const d = Math.hypot(((v.x / v.w + 1) / 2) * width - x, ((1 - v.y / v.w) / 2) * height - y);
        if (d < bestD) {
          bestD = d;
          best = poi;
        }
      }
    };
    for (const entry of this.poiObjects.values()) {
      const root = entry.visual.root;
      test(entry.poi, root.position.x, root.position.y, root.position.z, [0, 4.5 * root.scale.y]);
    }
    for (const f of this.farObjects.values()) test(f.poi, f.x, f.y, f.z, [0, f.size]);
    return best;
  }

  // --- MapLibre CustomLayerInterface -----------------------------------------

  onAdd(map, gl) {
    this.map = map;
    this.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
    this.renderer.autoClear = false; // MapLibre already drew the map underneath
  }

  render(gl, args) {
    if (!this.originMerc) return;
    // mainMatrix: mercator world → clip space for the current camera.
    // this.transform: local metres → mercator (rebuilt only when the origin changes).
    this.camera.projectionMatrix.fromArray(args.defaultProjectionData.mainMatrix).multiply(this.transform);
    this.renderer.resetState();
    // The map canvas can be resized (rotation, URL bar); always match its buffer.
    this.renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    // Two passes: ground decals first (layer 1: shadows, rings, discs; they ignore depth so
    // they never clip into the relief), then the models, which then always cover them.
    this.camera.layers.set(DECAL_LAYER);
    this.renderer.render(this.scene, this.camera);
    let calls = this.renderer.info.render.calls; // reset by three.js at every render()
    let triangles = this.renderer.info.render.triangles;
    this.camera.layers.set(0);
    this.renderer.render(this.scene, this.camera);
    calls += this.renderer.info.render.calls;
    triangles += this.renderer.info.render.triangles;
    this.gpuStats = { calls, triangles };
  }

  onRemove() {
    this.renderer?.dispose();
  }

  // --- coordinates -------------------------------------------------------------

  setOrigin(lat, lng) {
    // Things placed in local metres (buddy, signposts, released animals) move with the origin.
    const shift = this.originMerc ? this.toLocal(lat, lng) : null;
    this.origin = { lat, lng };
    this.originMerc = MercatorCoordinate.fromLngLat([lng, lat], 0);
    this.metreScale = this.originMerc.meterInMercatorCoordinateUnits();
    const s = this.metreScale;
    const o = this.originMerc;
    // translate(origin) · scale(metres → mercator; mercator y points south) · rotateX(90°) (three's Y-up → map's Z-up)
    this.transform
      .makeTranslation(o.x, o.y, o.z)
      .scale(new THREE.Vector3(s, -s, s))
      .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    // Re-place everything relative to the new origin.
    for (const entry of this.poiObjects.values()) this.#place(entry.visual.root, entry.poi.lat, entry.poi.lng, entry.visual.lift);
    for (const f of this.farObjects.values()) this.#placeFar(f);
    this.farDirty = true;
    if (shift) {
      const loose = [this.buddy?.visual.root, ...this.popups, ...this.runners.map((r) => r.visual.root)];
      for (const obj of loose) if (obj) obj.position.set(obj.position.x - shift.x, obj.position.y, obj.position.z - shift.z);
    }
  }

  /** A far pin's ground position (local metres, terrain height). */
  #placeFar(f) {
    const p = this.toLocal(f.poi.lat, f.poi.lng);
    f.x = p.x;
    f.z = p.z;
    f.y = this.elevationAt(f.poi.lat, f.poi.lng);
  }

  /** lat/lng → local scene metres {x, z}. */
  toLocal(lat, lng) {
    const m = MercatorCoordinate.fromLngLat([lng, lat], 0);
    return { x: (m.x - this.originMerc.x) / this.metreScale, z: (m.y - this.originMerc.y) / this.metreScale };
  }

  /** Ground height in metres (already multiplied by the terrain exaggeration), 0 without terrain. */
  elevationAt(lat, lng) {
    if (!this.map?.getTerrain?.()) return 0;
    return this.map.queryTerrainElevation([lng, lat]) ?? 0;
  }

  #place(obj, lat, lng, lift = 0) {
    const p = this.toLocal(lat, lng);
    obj.position.set(p.x, this.elevationAt(lat, lng) + lift, p.z);
  }

  /** Enlarge objects and the avatar when zoomed out (1 = normal). */
  setObjectScale(s) {
    if (Math.abs(s - this.objectScale) < 0.01) return;
    this.objectScale = s;
    if (this.player) this.player.root.scale.setScalar(this.player.baseScale * s);
  }

  // --- player ------------------------------------------------------------------

  /**
   * @param {number} lat
   * @param {number} lng
   * @param {number|null} headingDeg  clockwise from north
   * @param {boolean} moving
   * @param {number} accuracyM  0 hides the accuracy disc
   */
  updatePlayer(lat, lng, headingDeg, moving, accuracyM) {
    if (!this.origin || haversineM(lat, lng, this.origin.lat, this.origin.lng) > REBASE_DISTANCE_M) {
      this.setOrigin(lat, lng);
    }
    this.playerPos = { lat, lng };
    if (!this.player) return;
    const p = this.toLocal(lat, lng);
    const y = this.elevationAt(lat, lng);
    for (const obj of [this.player.root, this.rangeGroup, this.accuracyDisc]) obj.position.set(p.x, y, p.z);
    this.rangeGroup.position.y += 0.06;
    this.accuracyDisc.position.y += 0.03;
    if (headingDeg !== null) this.player.root.rotation.y = (-headingDeg * Math.PI) / 180;
    this.player.moving = moving;

    const showAcc = accuracyM > 0 && Number.isFinite(accuracyM);
    this.accuracyDisc.visible = showAcc;
    if (showAcc) this.accuracyDisc.scale.set(accuracyM, 1, accuracyM);
  }

  setProximityRadius(r) {
    if (!this.rangeGroup) return;
    this.rangeGroup.clear();
    const color = this.cfg.COLORS.PLAYER_RANGE_RING;
    const overlay = { color, transparent: true, depthWrite: false, depthTest: false };
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(Math.max(0.1, r - 0.7), r, 96).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ ...overlay, opacity: 0.75 })
    );
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...overlay, opacity: 0.12 }));
    ring.renderOrder = 1;
    ring.layers.set(DECAL_LAYER);
    disc.layers.set(DECAL_LAYER);
    this.rangeGroup.add(disc, ring);
  }

  // --- POIs ----------------------------------------------------------------------

  /**
   * Make the scene contain exactly these POIs: full models near the player, pins beyond
   * RENDER.FAR_M (with a little hysteresis so nothing flickers at the edge).
   * @param {object[]} pois
   * @param {(poi) => {near:boolean, spent:boolean}} stateOf  initial visual state
   */
  syncPois(pois, stateOf) {
    const R = this.cfg.RENDER;
    const wanted = new Map(pois.map((p) => [p.id, p]));
    const near = new Map();
    const far = new Map();
    for (const poi of wanted.values()) {
      const d = haversineM(this.playerPos.lat, this.playerPos.lng, poi.lat, poi.lng);
      const keepFull = poi.moving || this.cfg.POI_KINDS[poi.kind]?.landmark;
      const edge = this.farObjects.has(poi.id) ? R.FAR_M - R.FAR_HYSTERESIS_M : R.FAR_M + R.FAR_HYSTERESIS_M;
      (keepFull || d <= edge ? near : far).set(poi.id, { poi, d });
    }
    this.nearIds = new Set(near.keys());

    // Full models that are gone or now far away.
    for (const [id, entry] of this.poiObjects) {
      if (near.has(id)) continue;
      this.scene.remove(entry.visual.root);
      disposeVisual(entry.visual);
      this.poiObjects.delete(id);
    }
    // Pins: exactly the far ones, plus any near one whose model is still loading (no blink).
    for (const id of this.farObjects.keys()) if (!far.has(id) && !(near.has(id) && !this.poiObjects.has(id))) this.farObjects.delete(id);
    for (const [id, { poi, d }] of far) {
      let f = this.farObjects.get(id);
      if (!f) {
        f = { poi, d, state: stateOf(poi) };
        this.#placeFar(f);
        this.farObjects.set(id, f);
      }
      f.poi = poi;
      f.d = d;
    }
    this.farDirty = true;

    for (const { poi } of near.values()) {
      const have = this.poiObjects.get(poi.id);
      if (have) have.poi = poi; // the app rebuilds POI objects (roamers move the new one)
      if (have || this.pending.has(poi.id)) continue;
      this.pending.add(poi.id);
      const kind = this.cfg.POI_KINDS[poi.kind] || this.cfg.POI_KINDS.green;
      const make = poi.spawn
        ? Promise.resolve(
            createCreatureVisual(poi.spawn.entry, {
              known: poi.spawn.known,
              tint: poi.spawn.tint, // its skin's colour (app/places.js)
              worldScale: R.WORLD_SCALE * this.cfg.SPAWNS.SCALE,
              rareColor: this.cfg.COLORS.POI_NEAR,
              seed: hashString(poi.id),
            })
          )
        : createPoiVisual(kind, R.WORLD_SCALE);
      make.then((visual) => {
        this.pending.delete(poi.id);
        if (!this.nearIds.has(poi.id)) return disposeVisual(visual); // gone (or far) while loading
        // Height of the model (for the reach marker), measured before it's placed.
        visual.height = new THREE.Box3().setFromObject(visual.root).max.y / visual.root.scale.y;
        visual.ringR ??= poi.spawn ? 1.3 : 3.25;
        if (visual.snowParts) for (const m of visual.snowParts) m.visible = !!this.snowy;
        this.#place(visual.root, poi.lat, poi.lng, visual.lift);
        visual.root.userData.baseScale = visual.root.scale.x;
        // Random phase so objects don't bob in lockstep.
        const entry = { poi, visual, phase: Math.random() * Math.PI * 2, pop: 0 };
        this.poiObjects.set(poi.id, entry);
        this.scene.add(visual.root);
        visual.state = { near: false, spent: false, visited: 0 };
        this.setPoiState(poi.id, stateOf(poi)); // colours + the reach marker if it's ready here
        if (this.farObjects.delete(poi.id)) this.farDirty = true; // its pin stood in while it loaded
      });
    }
  }

  /** Redraw the far pins: positions, colour by state, size by zoom and distance. */
  #drawFarPins() {
    const R = this.cfg.RENDER;
    const K = this.cfg.POI_KINDS;
    const c = this.colors;
    const pins = [];
    for (const f of this.farObjects.values()) {
      const poi = f.poi;
      const kind = poi.spawn ? 'spawn' : 'place';
      const color = (f.color ??= new THREE.Color());
      if (poi.spawn) color.set(poi.spawn.entry.rarity >= 3 ? this.cfg.COLORS.POI_NEAR : poi.spawn.tint || poi.spawn.entry.tint);
      else if (f.state.spent) color.copy(c.done);
      else color.set((K[poi.kind] || K.green).color).lerp(c.visited, Math.min(1, f.state.visited || 0) * 0.9);
      // Grow with distance (square root) so a pin a kilometre away still reads, and with zoom like everything else.
      const grow = Math.min(R.PIN_MAX_GROWTH, Math.max(1, (f.d / R.FAR_M) ** R.PIN_GROWTH));
      f.size = R.PIN_SIZE[kind] * grow * this.objectScale;
      pins.push({ kind, x: f.x, y: f.y, z: f.z, size: f.size, color });
    }
    this.farPins.set(pins);
    this.farDirty = false;
    this.farScale = this.objectScale;
  }

  /**
   * Update part of a POI's visual state: {near, spent, visited, sensed, rescue}.
   *   near   – in reach AND you can act on it (js/app decides): gold, pulse, chevron + ripple
   *   sensed – wildlife your buddy senses (bond level 2): a soft lavender shimmer
   *   rescue – a landmark where an animal waits to be rescued: its beacon shines (dim otherwise)
   */
  setPoiState(id, patch) {
    const pin = this.farObjects.get(id);
    if (pin) {
      pin.state = { ...pin.state, ...patch };
      this.farDirty = true;
    }
    const entry = this.poiObjects.get(id);
    if (!entry) return;
    const cur = entry.visual.state;
    const next = { ...cur, ...patch };
    if (
      next.near === cur.near &&
      next.spent === cur.spent &&
      !!next.sensed === !!cur.sensed &&
      !!next.rescue === !!cur.rescue &&
      Math.abs((next.visited || 0) - (cur.visited || 0)) < 0.02
    )
      return;
    setVisualState(entry.visual, next, this.colors);
    entry.visual.state = next;
    if (next.near && !entry.marker) entry.marker = this.#marker(entry.visual);
    if (entry.marker) entry.marker.visible = !!next.near;
    if (next.sensed && !entry.shimmer) entry.shimmer = this.#shimmer(entry.visual);
    if (entry.shimmer) entry.shimmer.visible = !!next.sensed && !next.near;
    const b = entry.visual.beacon;
    if (b) {
      b.level = next.rescue ? 1 : next.spent ? 0 : 0.22; // liberated: off; sanctuary visited today: dim
      b.beam.visible = b.aura.visible = b.level > 0;
    }
  }

  /** Where a POI is on screen (CSS px in the map container), or null if not drawn / behind. */
  screenPoint(id, width, height, up = 4) {
    const entry = this.poiObjects.get(id);
    if (entry) return this.#project(entry.visual.root, width, height, up);
    const f = this.farObjects.get(id);
    return f ? this.#projectPoint(f.x, f.y + f.size, f.z, width, height) : null;
  }

  #project(obj, width, height, up) {
    return this.#projectPoint(obj.position.x, obj.position.y + up * obj.scale.y, obj.position.z, width, height);
  }

  #projectPoint(x, y, z, width, height) {
    const v = new THREE.Vector4(x, y, z, 1).applyMatrix4(this.camera.projectionMatrix);
    if (v.w <= 0) return null;
    return { x: ((v.x / v.w + 1) / 2) * width, y: ((1 - v.y / v.w) / 2) * height };
  }

  #marker(visual) {
    const g = new THREE.Group();
    const chevron = new THREE.Mesh(GEO_CHEVRON, MARKER_GOLD);
    chevron.position.y = (visual.height || 6) + 1.4;
    const rippleMat = new THREE.MeshBasicMaterial({ color: '#ffcf33', transparent: true, depthWrite: false, depthTest: false });
    const ripple = new THREE.Mesh(GEO_RIPPLE, rippleMat);
    ripple.layers.set(DECAL_LAYER);
    ripple.position.y = 0.1;
    g.add(chevron, ripple);
    g.userData = { chevron, ripple, rippleMat, baseY: chevron.position.y, r: visual.ringR || 3 };
    visual.extraMaterials = [...(visual.extraMaterials || []), rippleMat];
    visual.root.add(g);
    return g;
  }

  #shimmer(visual) {
    const g = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({ color: '#d9d0ff', transparent: true, depthWrite: false, depthTest: false });
    const ring = new THREE.Mesh(GEO_RIPPLE, ringMat);
    ring.layers.set(DECAL_LAYER);
    ring.position.y = 0.1;
    const sparks = [0, 1, 2].map(() => new THREE.Mesh(GEO_SPARK, SHIMMER_SPARK));
    g.add(ring, ...sparks);
    g.userData = { ring, ringMat, sparks, top: (visual.height || 2) + 0.4, r: (visual.ringR || 1.3) * 1.4 };
    visual.extraMaterials = [...(visual.extraMaterials || []), ringMat];
    visual.root.add(g);
    return g;
  }

  /** Short "boing" when the player earns points at this POI. */
  celebrate(id) {
    const entry = this.poiObjects.get(id);
    if (entry) entry.pop = 1;
  }

  /** Things drawn: full models and far pins (for the debug panel). */
  get renderedCount() {
    return { full: this.poiObjects.size, pins: this.farObjects.size };
  }

  // --- buddy, trail markers, released animals -------------------------------------

  /** Your walking buddy (a catalogue entry) walks beside the avatar; null sends it home. */
  setBuddy(entry) {
    if (this.buddy) {
      this.scene.remove(this.buddy.visual.root);
      disposeVisual(this.buddy.visual);
    }
    this.buddy = null;
    this.buddyEntry = entry || null;
    this.#ensureBuddy();
  }

  /** 'happy' (hops: its favourite biome) | 'calm' | 'sleepy' (curls up after standing still). */
  setBuddyMood(mood) {
    this.buddyMood = mood;
  }

  /** Where the buddy is on screen (gift and heart bubbles start there), or null. */
  buddyScreenPoint(width, height) {
    return this.buddy ? this.#project(this.buddy.visual.root, width, height, 2) : null;
  }

  /** Screen point of any object we returned (a signpost…). */
  objectScreenPoint(obj, width, height, up = 4) {
    return obj ? this.#project(obj, width, height, up) : null;
  }

  #ensureBuddy() {
    if (this.buddy || !this.buddyEntry || !this.player) return;
    const scale = this.cfg.RENDER.WORLD_SCALE * this.cfg.SPAWNS.SCALE * this.cfg.MOVEMENT.BUDDY.SCALE;
    const visual = createCreatureVisual(this.buddyEntry, { worldScale: scale, seed: 7, showRing: false });
    visual.root.userData.baseScale = scale;
    visual.root.position.copy(this.player.root.position);
    if (visual.snowParts) for (const m of visual.snowParts) m.visible = !!this.snowy;
    this.scene.add(visual.root);
    this.buddy = { visual, motion: visual.creature.motion };
  }

  /** Avatar-relative point (x right, z back, metres before object scaling) → scene position (a shared vector: use it at once). */
  #besideAvatar(x, z) {
    const P = this.player.root;
    const k = this.objectScale;
    const c = Math.cos(P.rotation.y);
    const s = Math.sin(P.rotation.y);
    return (this.besideTmp ??= new THREE.Vector3()).set(P.position.x + (x * c + z * s) * k, P.position.y, P.position.z + (-x * s + z * c) * k);
  }

  /** Camera-relative point near the avatar (x right, y up the screen, metres before scaling). */
  #onScreenNearAvatar(x, up) {
    const P = this.player.root.position;
    const k = this.objectScale;
    const b = ((this.map?.getBearing() || 0) * Math.PI) / 180;
    // Up the screen = the camera's bearing (north is −Z); right is 90° clockwise from it.
    return new THREE.Vector3(P.x + (Math.sin(b) * up + Math.cos(b) * x) * k, P.y, P.z + (-Math.cos(b) * up + Math.sin(b) * x) * k);
  }

  #updateBuddy(dt, t) {
    this.#ensureBuddy();
    const b = this.buddy;
    if (!b) return;
    const root = b.visual.root;
    const target = this.#besideAvatar(6.5, 3); // a little behind you, on your right
    const dx = target.x - root.position.x;
    const dz = target.z - root.position.z;
    // Far behind (a teleport, a hidden page): appear beside you instead of flying across the map.
    const f = Math.hypot(dx, dz) > 150 * this.objectScale ? 1 : 1 - Math.exp(-dt * 2.5);
    root.position.x += dx * f;
    root.position.z += dz * f;
    root.position.y = target.y + (b.visual.lift || 0);
    const moving = Math.hypot(dx, dz) > 0.8 * this.objectScale;
    // Face where it's going; at rest, turn to look the same way as you.
    const want = moving ? Math.atan2(-dx, -dz) : this.player.root.rotation.y;
    root.rotation.y += wrapPi(want - root.rotation.y) * (1 - Math.exp(-dt * 5));
    const c = b.visual.creature;
    c.body.position.set(0, 0, 0);
    c.body.rotation.set(0, 0, 0);
    if (this.buddyMood === 'sleepy' && !moving) {
      c.body.scale.set(1.1, 0.7, 1.1); // curled up
    } else {
      c.body.scale.set(1, 1, 1);
      c.motion = this.buddyMood === 'happy' && !moving ? 'hop' : b.motion;
      animateCreature(c, t, moving);
    }
    root.scale.setScalar(root.userData.baseScale * this.objectScale);
  }

  /** A signpost pops up just ahead of you for a few seconds (a trail marker). Returns it. */
  popSignpost() {
    if (!this.player) return null;
    const root = createSignpost(this.cfg.RENDER.WORLD_SCALE);
    root.position.copy(this.#onScreenNearAvatar(-7, 9)); // up and to the left of you, never behind
    root.rotation.y = -((this.map?.getBearing() || 0) * Math.PI) / 180 + 0.5;
    root.userData = { baseScale: root.scale.x, age: 0, life: 5.5 };
    root.scale.setScalar(0.001);
    this.scene.add(root);
    this.popups.push(root);
    return root;
  }

  /** A recovered animal runs off into the map, away from the camera, and fades. */
  releaseAnimal(entry) {
    if (!this.player) return;
    const scale = this.cfg.RENDER.WORLD_SCALE * this.cfg.SPAWNS.SCALE;
    const visual = createCreatureVisual(entry, { worldScale: scale, seed: 3, showRing: false });
    const bearing = ((this.map?.getBearing() || 0) * Math.PI) / 180;
    const dir = new THREE.Vector3(Math.sin(bearing), 0, -Math.cos(bearing)); // "up the screen"
    visual.root.position.copy(this.#onScreenNearAvatar(8, 5));
    visual.root.rotation.y = Math.atan2(-dir.x, -dir.z);
    visual.root.userData.baseScale = scale;
    this.scene.add(visual.root);
    this.runners.push({ visual, dir, age: 0, life: 5 });
  }

  #updateExtras(dt, t) {
    for (const root of [...this.popups]) {
      const u = root.userData;
      u.age += dt;
      // Pop in with an overshoot, stand, shrink away.
      const grow = Math.min(1, u.age / 0.45);
      const pop = grow < 1 ? Math.sin(grow * Math.PI * 0.75) / Math.sin(Math.PI * 0.75) : 1;
      const out = Math.min(1, Math.max(0, (u.life - u.age) / 0.5));
      root.scale.setScalar(Math.max(0.001, u.baseScale * pop * out * this.objectScale));
      root.rotation.y += dt * 0.4;
      if (u.age >= u.life) {
        this.scene.remove(root);
        this.popups.splice(this.popups.indexOf(root), 1);
      }
    }
    for (const r of [...this.runners]) {
      r.age += dt;
      const root = r.visual.root;
      const speed = r.age < 0.6 ? 0 : 7 * this.objectScale; // a beat to look around, then off it goes
      root.position.addScaledVector(r.dir, speed * dt);
      animateCreature(r.visual.creature, t, speed > 0);
      const fade = Math.min(1, Math.max(0, (r.life - r.age) / 1.2));
      root.scale.setScalar(Math.max(0.001, root.userData.baseScale * fade * this.objectScale));
      if (r.age >= r.life) {
        this.scene.remove(root);
        disposeVisual(r.visual);
        this.runners.splice(this.runners.indexOf(r), 1);
      }
    }
  }

  // --- animation -------------------------------------------------------------

  update(dt) {
    this.time += dt;
    const t = this.time;

    this.elevationTimer += dt;
    const refreshHeights = this.elevationTimer > ELEVATION_REFRESH_S;
    if (refreshHeights) this.elevationTimer = 0;
    this.farTimer += dt;
    if (this.farTimer > FAR_ELEVATION_REFRESH_S && this.map?.getTerrain?.()) {
      this.farTimer = 0;
      for (const f of this.farObjects.values()) f.y = this.elevationAt(f.poi.lat, f.poi.lng);
      this.farDirty = true;
    }
    if (this.farDirty || this.farScale !== this.objectScale) this.#drawFarPins();

    for (const entry of this.poiObjects.values()) {
      const v = entry.visual;
      const root = v.root;
      const poi = entry.poi;
      if (poi.moving) {
        // Roaming animals: app/clearing.js moves poi.lat/lng/heading along their path every frame.
        const p = this.toLocal(poi.lat, poi.lng);
        root.position.set(p.x, this.elevationAt(poi.lat, poi.lng) + (v.lift || 0), p.z);
        root.rotation.y = (-(poi.heading || 0) * Math.PI) / 180;
      } else if (refreshHeights) {
        root.position.y = this.elevationAt(poi.lat, poi.lng) + (v.lift || 0);
      }
      if (v.creature) animateCreature(v.creature, t, !!poi.moving && v.creature.motion !== 'float'); // roamers walk; fliers keep flying
      const mk = entry.marker;
      if (mk?.visible) {
        const u = mk.userData;
        u.chevron.position.y = u.baseY + Math.abs(Math.sin(t * 3.2)) * 0.8;
        u.chevron.rotation.y += dt * 1.5;
        const k = (t * 0.7 + entry.phase) % 1;
        u.ripple.scale.setScalar(u.r * (1 + k * 1.3));
        u.rippleMat.opacity = 0.75 * (1 - k);
      }
      const sh = entry.shimmer;
      if (sh?.visible) {
        const u = sh.userData;
        const w = Math.sin(t * 2.2 + entry.phase);
        u.ring.scale.setScalar(u.r * (1.15 + 0.2 * w));
        u.ringMat.opacity = 0.45 + 0.25 * w;
        u.sparks.forEach((m, i) => {
          const a = t * 1.3 + entry.phase + (i * Math.PI * 2) / 3;
          m.position.set(Math.cos(a) * 1.1, u.top + Math.sin(t * 2 + i) * 0.3, Math.sin(a) * 1.1);
          m.rotation.y = a * 2;
        });
      }
      const b = v.beacon;
      if (b?.beam.visible) {
        const pulse = 0.78 + 0.22 * Math.sin(t * 2.4 + entry.phase);
        b.beamMat.opacity = b.level * pulse;
        b.auraMat.opacity = 0.65 * b.level * pulse;
        b.aura.scale.setScalar(1 + 0.08 * Math.sin(t * 2.4 + entry.phase));
      }
      for (const f of v.floaters) f.position.y = (f.userData.baseY ??= f.position.y) + Math.sin(t * 2 + entry.phase) * 0.4;
      for (const sp of v.spinners) sp.rotation.y += dt * (v.state.near ? 2.5 : 0.6);
      // In range: gentle pulse. Reward: a quick bounce on top.
      let s = 1;
      if (v.state.near) s *= 1.08 + Math.sin(t * 6) * 0.06;
      if (entry.pop > 0) {
        s *= 1 + Math.sin(entry.pop * Math.PI) * 0.35;
        entry.pop = Math.max(0, entry.pop - dt * 1.8);
      }
      root.scale.setScalar(root.userData.baseScale * s * this.objectScale);
    }
    if (this.weatherFx && this.player) {
      const p = this.player.root.position;
      this.weatherFx.update(dt, { x: p.x, y: p.y, z: p.z }, this.objectScale < 1.8);
    }
    if (this.player) {
      const b = this.player.body;
      b.position.y = this.player.moving ? Math.abs(Math.sin(t * 9)) * 0.35 : b.position.y * 0.85;
      this.#updateBuddy(dt, t);
    }
    this.#updateExtras(dt, t);
  }
}

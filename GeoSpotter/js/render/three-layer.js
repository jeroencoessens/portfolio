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
import { createPoiVisual, createAvatar, setVisualState, disposeVisual, preloadModels } from './assets.js';
import { createCreatureVisual, animateCreature } from './creatures.js';

const hashId = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
import { haversineM } from '../core/geo.js';

const REBASE_DISTANCE_M = 1500;
const ELEVATION_REFRESH_S = 0.5; // terrain tiles stream in, so re-sample heights now and then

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

    /** @type {Map<string, {poi, visual, phase:number, pop:number}>} */
    this.poiObjects = new Map();
    this.pending = new Set(); // POI ids whose visual is being created (async glb)
    this.colors = {
      near: new THREE.Color(cfg.COLORS.POI_NEAR),
      nearEmissive: new THREE.Color(cfg.COLORS.POI_NEAR_EMISSIVE),
      done: new THREE.Color(cfg.COLORS.POI_DONE),
      visited: new THREE.Color(cfg.COLORS.POI_VISITED),
    };

    this.player = null; // {root, body}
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
    this.accuracyDisc.layers.set(1);
    this.scene.add(this.accuracyDisc);

    this.rangeGroup = new THREE.Group();
    this.scene.add(this.rangeGroup);
    this.setProximityRadius(this.cfg.PROXIMITY.RADIUS_M);
  }

  /** Softer, bluer light at twilight and night, to match the map palette. */
  setDaylight(daylight) {
    const L = { day: [2.2, 2.4, '#ffffff'], twilight: [1.7, 1.6, '#ffd2a8'], night: [1.1, 0.7, '#9db4ff'] }[daylight] || [2.2, 2.4, '#ffffff'];
    if (!this.hemi) return;
    this.hemi.intensity = L[0];
    this.sun.intensity = L[1];
    this.sun.color.set(L[2]);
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
    for (const entry of this.poiObjects.values()) {
      const root = entry.visual.root;
      for (const up of [0, 4.5 * root.scale.y]) {
        v.set(root.position.x, root.position.y + up, root.position.z, 1).applyMatrix4(m);
        if (v.w <= 0) continue;
        const sx = ((v.x / v.w + 1) / 2) * width;
        const sy = ((1 - v.y / v.w) / 2) * height;
        const d = Math.hypot(sx - x, sy - y);
        if (d < bestD) {
          bestD = d;
          best = entry.poi;
        }
      }
    }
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
    this.camera.layers.set(1);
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
    ring.layers.set(1);
    disc.layers.set(1);
    this.rangeGroup.add(disc, ring);
  }

  // --- POIs ----------------------------------------------------------------------

  /**
   * Make the scene contain exactly these POIs.
   * @param {object[]} pois
   * @param {(poi) => {near:boolean, spent:boolean}} stateOf  initial visual state
   */
  syncPois(pois, stateOf) {
    const wanted = new Map(pois.map((p) => [p.id, p]));
    for (const [id, entry] of this.poiObjects) {
      if (!wanted.has(id)) {
        this.scene.remove(entry.visual.root);
        disposeVisual(entry.visual);
        this.poiObjects.delete(id);
      }
    }
    for (const poi of wanted.values()) {
      if (this.poiObjects.has(poi.id) || this.pending.has(poi.id)) continue;
      this.pending.add(poi.id);
      const kind = this.cfg.POI_KINDS[poi.kind] || this.cfg.POI_KINDS.green;
      const make = poi.spawn
        ? Promise.resolve(
            createCreatureVisual(poi.spawn.entry, {
              known: poi.spawn.known,
              worldScale: this.cfg.RENDER.WORLD_SCALE * this.cfg.SPAWNS.SCALE,
              rareColor: this.cfg.COLORS.POI_NEAR,
              seed: hashId(poi.id),
            })
          )
        : createPoiVisual(kind, this.cfg.RENDER.WORLD_SCALE);
      make.then((visual) => {
        this.pending.delete(poi.id);
        if (!this.wantedIds?.has(poi.id)) return disposeVisual(visual); // gone while loading
        this.#place(visual.root, poi.lat, poi.lng, visual.lift);
        visual.root.userData.baseScale = visual.root.scale.x;
        // Random phase so objects don't bob in lockstep.
        const entry = { poi, visual, phase: Math.random() * Math.PI * 2, pop: 0 };
        this.poiObjects.set(poi.id, entry);
        this.scene.add(visual.root);
        setVisualState(visual, stateOf(poi), this.colors);
      });
    }
    this.wantedIds = new Set(wanted.keys());
  }

  /** Update part of a POI's visual state, e.g. {near: true} or {spent: true}. */
  setPoiState(id, patch) {
    const entry = this.poiObjects.get(id);
    if (!entry) return;
    const cur = entry.visual.state;
    const next = { ...cur, ...patch };
    if (next.near === cur.near && next.spent === cur.spent && Math.abs((next.visited || 0) - (cur.visited || 0)) < 0.02) return;
    setVisualState(entry.visual, next, this.colors);
  }

  /** Where an object is on screen (CSS px in the map container), or null if not drawn / behind. */
  screenPoint(id, width, height, up = 4) {
    const entry = this.poiObjects.get(id);
    if (!entry) return null;
    const r = entry.visual.root;
    const v = new THREE.Vector4(r.position.x, r.position.y + up * r.scale.y, r.position.z, 1).applyMatrix4(this.camera.projectionMatrix);
    if (v.w <= 0) return null;
    return { x: ((v.x / v.w + 1) / 2) * width, y: ((1 - v.y / v.w) / 2) * height };
  }

  /** Short "boing" when the player earns points at this POI. */
  celebrate(id) {
    const entry = this.poiObjects.get(id);
    if (entry) entry.pop = 1;
  }

  get renderedCount() {
    return this.poiObjects.size;
  }

  // --- animation -------------------------------------------------------------

  update(dt) {
    this.time += dt;
    const t = this.time;

    this.elevationTimer += dt;
    const refreshHeights = this.elevationTimer > ELEVATION_REFRESH_S;
    if (refreshHeights) this.elevationTimer = 0;

    for (const entry of this.poiObjects.values()) {
      const v = entry.visual;
      const root = v.root;
      const poi = entry.poi;
      if (poi.moving) {
        // Roaming animals: main.js moves poi.lat/lng/heading along their path every frame.
        const p = this.toLocal(poi.lat, poi.lng);
        root.position.set(p.x, this.elevationAt(poi.lat, poi.lng) + (v.lift || 0), p.z);
        root.rotation.y = (-(poi.heading || 0) * Math.PI) / 180;
      } else if (refreshHeights) {
        root.position.y = this.elevationAt(poi.lat, poi.lng) + (v.lift || 0);
      }
      if (v.creature) animateCreature(v.creature, t, !!poi.walking);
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
    if (this.player) {
      const b = this.player.body;
      b.position.y = this.player.moving ? Math.abs(Math.sin(t * 9)) * 0.35 : b.position.y * 0.85;
    }
  }
}

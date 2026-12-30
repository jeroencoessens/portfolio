// The three.js scene in MapLibre's WebGL context, as a custom layer: the camera, the light and the coordinates.
// The scene is in metres from `origin`: +x east, +y up (from sea level), +z south.

import * as THREE from 'three';
import { MercatorCoordinate } from 'maplibre-gl';
import { mapLight } from '../../core/world/atmosphere.js';
import { tileXY } from '../../core/world/tile-math.js';
import { hex } from '../../core/base/colour.js';
import { haversineM } from '../../core/base/geo.js';
import { clamp } from '../../core/base/maths.js';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';
import { shine } from '../base/light.js';
import { Blooms } from '../wildlife/blooms.js';
import { Companions } from '../walking/companions.js';
import { DECAL_LAYER, Decals } from './decals.js';
import { MapObjects } from './map-objects.js';
import { PlayerMarker } from './player-marker.js';
import { haze, manyTime } from '../models/toon.js';
import { WeatherFX } from './weather-fx.js';

const REBASE_DISTANCE_M = 1500;
const HAZE_MOST = ATMOSPHERE.HAZE.MOST;

export class ThreeLayer {
  constructor() {
    this.id = 'geospotter-3d';
    this.type = 'custom';
    this.renderingMode = '3d';

    this.scene = new THREE.Scene();
    this.camera = new THREE.Camera(); // its projectionMatrix holds everything, the view included
    this.origin = null;
    this.originMerc = null;
    this.metreScale = 1;
    this.transform = new THREE.Matrix4(); // scene metres → mercator
    this.time = 0;
    this.objectScale = 1; // MapView.objectScale: more than 1 when zoomed out
    this.snowy = false;
    this.palette = null;
    this.gpuStats = null; // {calls, triangles} of the last frame

    this.hemi = new THREE.HemisphereLight();
    this.sun = new THREE.DirectionalLight();
    this.sun.position.set(...ATMOSPHERE.LIGHT.FROM);
    this.scene.add(this.hemi, this.sun);

    this.decals = new Decals(this.scene, -2); // the ground marks that change every frame
    this.player = new PlayerMarker(this.scene);
    this.objects = new MapObjects(this);
    this.companions = new Companions(this);
    this.blooms = new Blooms(this);
    this.weather = new WeatherFX(this.scene);
  }

  /**
   * @param {object} ctx  the world now (core/world/world.js contextAt)
   * @param {object} palette  the map's colours now (core/world/atmosphere.js paletteFor)
   */
  setEnvironment(ctx, palette) {
    this.palette = palette;
    shine(this, mapLight(ctx, ATMOSPHERE));
    this.objects.setHiddenColor(palette.hidden);
    this.weather.set(ctx.weather);
    this.snowy = ctx.ground === 'snow';
    this.objects.setSnowy(this.snowy);
    this.companions.setSnowy(this.snowy);
  }

  // --- MapLibre's CustomLayerInterface ---

  onAdd(map, gl) {
    this.map = map;
    this.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
    this.renderer.autoClear = false; // MapLibre already drew the map underneath
  }

  render(gl, args) {
    if (!this.originMerc) return;
    this.#setHaze(HAZE_MOST);
    this.camera.projectionMatrix.fromArray(args.defaultProjectionData.mainMatrix).multiply(this.transform);
    this.renderer.resetState();
    // MapLibre resizes the canvas (rotation, the browser's bars) without telling three.js.
    this.renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    // Two passes: the ground marks, then the models, which so always cover them.
    this.gpuStats = { calls: 0, triangles: 0 };
    for (const layer of [DECAL_LAYER, 0]) {
      this.camera.layers.set(layer);
      this.renderer.render(this.scene, this.camera);
      this.gpuStats.calls += this.renderer.info.render.calls; // three.js resets these at every render()
      this.gpuStats.triangles += this.renderer.info.render.triangles;
    }
    this.#setHaze(0);
  }

  /** What's far away fades with the land it stands on: like MapLibre's own fog only when you look ahead, not down. */
  #setHaze(most) {
    if (!this.palette) return;
    const { fog, hazeFrom, hazeTo } = this.palette;
    const { x, z } = this.player.root.position;
    haze.tone.value.set(...hex(fog), most * clamp((this.map.getPitch() - 60) / 10));
    haze.from.value.set(x, z, hazeFrom, hazeTo);
  }

  onRemove() {
    this.renderer?.dispose();
  }

  // --- coordinates ---

  // MapLibre gives a matrix for mercator units, and `transform` brings our metres there. The origin moves along with the player: the 32-bit floats of the
  // GPU are too coarse far away from it.
  setOrigin(lat, lng) {
    const moved = this.originMerc ? this.toLocal(lat, lng) : null;
    this.origin = { lat, lng };
    this.originMerc = MercatorCoordinate.fromLngLat([lng, lat], 0);
    const s = (this.metreScale = this.originMerc.meterInMercatorCoordinateUnits());
    const o = this.originMerc;
    // From three.js's y up to the map's z up; mercator's y points south, so −s.
    this.transform
      .makeTranslation(o.x, o.y, o.z)
      .scale(new THREE.Vector3(s, -s, s))
      .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    this.objects.replace();
    this.blooms.replace();
    if (moved) this.companions.shift(moved.x, moved.z);
  }

  /** lat/lng → scene metres {x, z}. */
  toLocal(lat, lng) {
    const { x, y } = tileXY(lat, lng, 0);
    return { x: (x - this.originMerc.x) / this.metreScale, z: (y - this.originMerc.y) / this.metreScale };
  }

  get hasTerrain() {
    return !!this.map?.getTerrain?.();
  }

  /** The height of the ground as it's drawn (metres, with the exaggeration); 0 without terrain, or while its tile isn't there. */
  elevationAt(lat, lng) {
    return this.hasTerrain ? (this.map.queryTerrainElevation([lng, lat]) ?? 0) : 0;
  }

  /** The camera's bearing, in radians. */
  get bearing() {
    return ((this.map?.getBearing() || 0) * Math.PI) / 180;
  }

  /** Where a spot of the scene is on screen (CSS px in the map container), or null when it's behind you. */
  screenOf(x, y, z) {
    const m = this.camera.projectionMatrix.elements;
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (!this.map || w <= 0) return null;
    const { clientWidth, clientHeight } = this.map.getContainer();
    return {
      x: (((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2) * clientWidth,
      y: ((1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2) * clientHeight,
    };
  }

  /** …of an object in the scene, `up` of its own units above its foot. */
  screenOfObject(object, up = 4) {
    const p = object?.position;
    return p ? this.screenOf(p.x, p.y + up * object.scale.y, p.z) : null;
  }

  // --- every frame ---

  /** @param {{lat:number, lng:number, groundM:number, headingDeg:number|null, moving:boolean, accuracyM:number}} p  as in PlayerMarker.place() */
  updatePlayer({ lat, lng, groundM, headingDeg, moving, accuracyM }) {
    if (!this.origin || haversineM(lat, lng, this.origin.lat, this.origin.lng) > REBASE_DISTANCE_M) this.setOrigin(lat, lng);
    this.player.place({ ...this.toLocal(lat, lng), y: groundM }, headingDeg, moving, accuracyM);
  }

  /** A tiny change doesn't count: every change draws all far objects again (MapObjects). */
  setObjectScale(s) {
    if (Math.abs(s - this.objectScale) >= 0.01) this.objectScale = s;
  }

  update(dt) {
    this.time += dt;
    manyTime.value = this.time;
    this.decals.begin();
    this.objects.update(dt, this.time, this.decals);
    this.companions.update(dt, this.time, this.objectScale, this.decals);
    this.blooms.update(dt, this.objectScale, this.decals);
    this.player.update(this.time, this.objectScale, this.decals);
    this.decals.end();
    this.weather.update(dt, this.player.root.position, this.objectScale < ATMOSPHERE.FALLING.MAX_SCALE);
  }

  /** Something moves: worth a smooth frame rate. */
  get busy() {
    return this.objects.busy || this.companions.busy || this.blooms.busy;
  }
}

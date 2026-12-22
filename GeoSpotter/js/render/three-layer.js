// The three.js scene drawn inside MapLibre's WebGL context, as a custom layer. It holds the camera, the
// light and the coordinates; what's in the scene is drawn by:
//   map-objects.js  places and wildlife      player-marker.js  you, your range and the GPS accuracy
//   companions.js   the buddy, signposts, released animals     weather-fx.js  rain and snow
//
// Coordinates of the scene: metres, local to `origin`:
//   +X = east, +Y = up (metres above sea level), +Z = south   ("north" is −Z, three.js's usual "forward")
//
// MapLibre hands us a projection matrix for mercator space each frame; we append
// translate(origin) · scale(metres → mercator units) · rotateX(90°) so plain metre coordinates land in
// the right place. Keeping them relative to a nearby origin keeps float32 precision on the GPU
// (re-based when the player wanders off). With 3D terrain on, objects are lifted to
// map.queryTerrainElevation(): the same (exaggerated) height MapLibre draws the ground at.

import * as THREE from 'three';
import { MercatorCoordinate } from 'maplibre-gl';
import { haversineM } from '../core/geo.js';
import { Companions } from './companions.js';
import { DECAL_LAYER, Decals } from './decals.js';
import { MapObjects } from './map-objects.js';
import { PlayerMarker } from './player-marker.js';
import { manyTime } from './toon.js';
import { WeatherFX } from './weather-fx.js';

const REBASE_DISTANCE_M = 1500;
const WEATHER_MAX_SCALE = 1.8; // zoomed out further than this, falling rain or snow is hidden

const LIGHT = { day: [2.2, 2.4, '#ffffff'], twilight: [1.7, 1.6, '#ffd2a8'], night: [1.1, 0.7, '#9db4ff'] }; // sky, sun, sun colour
const DIM = { cloudy: 0.85, fog: 0.8, rain: 0.7, snow: 0.85, storm: 0.55 };

export class ThreeLayer {
  constructor(cfg) {
    this.id = 'geospotter-3d';
    this.type = 'custom';
    this.renderingMode = '3d';
    this.cfg = cfg;

    this.scene = new THREE.Scene();
    this.camera = new THREE.Camera(); // its projectionMatrix holds everything, the view included
    this.origin = null;
    this.originMerc = null;
    this.metreScale = 1;
    this.transform = new THREE.Matrix4(); // local metres → mercator (changes with the origin)
    this.time = 0;
    this.objectScale = 1; // grows when zoomed out (MapView.objectScaleFor), so objects stay visible
    this.snowy = false;
    this.gpuStats = null; // {calls, triangles} of the last frame, for the debug panel

    this.hemi = new THREE.HemisphereLight('#ffffff', '#6fae7a', 2.2);
    this.sun = new THREE.DirectionalLight('#ffffff', 2.4);
    this.sun.position.set(-0.6, 1, 0.4); // from the north-west, like a classic map
    this.scene.add(this.hemi, this.sun);

    this.decals = new Decals(this.scene, -2); // the ground marks that change every frame
    this.player = new PlayerMarker(this.scene, cfg);
    this.objects = new MapObjects(this);
    this.companions = new Companions(this);
    this.weather = new WeatherFX(this.scene);
  }

  /**
   * Match the scene to the world: light by time of day and weather, falling rain or snow, snow caps on
   * trees and ice on ponds.
   * @param {{daylight:string, weather:string|null, snowy:boolean}} env
   */
  setEnvironment({ daylight, weather, snowy }) {
    const [sky, sun, color] = LIGHT[daylight] || LIGHT.day;
    const dim = DIM[weather] ?? 1;
    this.hemi.intensity = sky * (0.6 + 0.4 * dim);
    this.sun.intensity = sun * dim;
    this.sun.color.set(snowy && daylight === 'day' ? '#eef4ff' : color);
    this.weather.set(weather);
    this.snowy = !!snowy;
    this.objects.setSnowy(this.snowy);
    this.companions.setSnowy(this.snowy);
  }

  // --- MapLibre CustomLayerInterface -----------------------------------------

  onAdd(map, gl) {
    this.map = map;
    this.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
    this.renderer.autoClear = false; // MapLibre already drew the map underneath
  }

  render(gl, args) {
    if (!this.originMerc) return;
    this.camera.projectionMatrix.fromArray(args.defaultProjectionData.mainMatrix).multiply(this.transform);
    this.renderer.resetState();
    // The map canvas can be resized (rotation, URL bar); always match its buffer.
    this.renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    // Two passes: the ground marks first, then the models, which then always cover them.
    this.gpuStats = { calls: 0, triangles: 0 };
    for (const layer of [DECAL_LAYER, 0]) {
      this.camera.layers.set(layer);
      this.renderer.render(this.scene, this.camera);
      this.gpuStats.calls += this.renderer.info.render.calls; // three.js resets these at every render()
      this.gpuStats.triangles += this.renderer.info.render.triangles;
    }
  }

  onRemove() {
    this.renderer?.dispose();
  }

  // --- coordinates -------------------------------------------------------------

  setOrigin(lat, lng) {
    const moved = this.originMerc ? this.toLocal(lat, lng) : null;
    this.origin = { lat, lng };
    this.originMerc = MercatorCoordinate.fromLngLat([lng, lat], 0);
    const s = (this.metreScale = this.originMerc.meterInMercatorCoordinateUnits());
    const o = this.originMerc;
    // translate(origin) · scale(metres → mercator; mercator y points south) · rotateX(90°) (three's Y-up → the map's Z-up)
    this.transform
      .makeTranslation(o.x, o.y, o.z)
      .scale(new THREE.Vector3(s, -s, s))
      .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    this.objects.replace();
    if (moved) this.companions.shift(moved.x, moved.z);
  }

  /** lat/lng → scene metres {x, z}. */
  toLocal(lat, lng) {
    const x = (lng + 180) / 360; // web mercator, 0…1
    const y = 0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI);
    return { x: (x - this.originMerc.x) / this.metreScale, z: (y - this.originMerc.y) / this.metreScale };
  }

  get hasTerrain() {
    return !!this.map?.getTerrain?.();
  }

  /** Ground height in metres (already multiplied by the terrain exaggeration), 0 without terrain. */
  elevationAt(lat, lng) {
    return this.hasTerrain ? (this.map.queryTerrainElevation([lng, lat]) ?? 0) : 0;
  }

  /** The camera's compass bearing, in radians. */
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

  // --- every frame -------------------------------------------------------------

  /**
   * Where the avatar is and how it stands.
   * @param {{lat:number, lng:number, groundM:number, headingDeg:number|null, moving:boolean, accuracyM:number}} p  accuracyM 0 = don't show it
   */
  updatePlayer({ lat, lng, groundM, headingDeg, moving, accuracyM }) {
    if (!this.origin || haversineM(lat, lng, this.origin.lat, this.origin.lng) > REBASE_DISTANCE_M) this.setOrigin(lat, lng);
    this.player.place({ ...this.toLocal(lat, lng), y: groundM }, headingDeg, moving, accuracyM);
  }

  /** Enlarge objects and the avatar when zoomed out (1 = normal). */
  setObjectScale(s) {
    if (Math.abs(s - this.objectScale) >= 0.01) this.objectScale = s;
  }

  update(dt) {
    this.time += dt;
    manyTime.value = this.time;
    this.decals.begin();
    this.objects.update(dt, this.time, this.decals);
    this.companions.update(dt, this.time, this.objectScale, this.decals);
    this.player.update(this.time, this.objectScale, this.decals);
    this.decals.end();
    this.weather.update(dt, this.player.root.position, this.objectScale < WEATHER_MAX_SCALE);
  }

  /** Something on the map moves that deserves a smooth frame rate (a bounce, a signpost, a release). */
  get busy() {
    return this.objects.busy || this.companions.busy;
  }
}

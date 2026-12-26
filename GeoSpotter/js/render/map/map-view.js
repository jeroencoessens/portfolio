// MapLibre map + a Pokémon GO-style camera rig.
//
//   • The camera is locked on the player; there is no panning. The player sits
//     PLAYER_SCREEN_OFFSET below the screen centre so you see more of what's ahead.
//   • One finger / mouse drag spins the world like a turntable around the player:
//     the ground under your finger follows it, and a flick keeps spinning (inertia).
//   • Pinch / scroll wheel / trackpad pinch zoom, and with one finger: tap, tap again and hold, and slide
//     (core/map/tap-zoom.js). The tilt follows the zoom: zoomed in = low over the ground, zoomed out = more
//     top-down, like Pokémon GO. No tilt drag.
//   • Two-finger twist rotates too. Desktop: Q / E rotate, + / − zoom.
//   • A short tap is reported as 'tap' {x, y, lat, lng} (select objects, tap-to-walk); 'zoomtap' says it was
//     the first of two, so only meant for the camera.
//   • Every few seconds the colour just under the top edge is reported as 'topcolor' {css}
//     (the phone's status bar follows it: ui/base/status-bar.js).
//
// All of MapLibre's own gesture handlers are off (`interactive: false`): they ran their
// own easing in parallel with our per-frame follow, and the two fought (jitter while
// pinching). Gestures only change this rig's state; update() applies it with ONE
// jumpTo per frame.

import * as maplibregl from 'maplibre-gl';
import { CONFIG } from '../../config.js';
import { clamp } from '../../core/base/maths.js';
import { Emitter } from '../../core/base/events.js';
import { angleDelta, destinationPoint, smoothDamp, smoothingFactor, wrap360, wrapPi } from '../../core/base/geo.js';
import { TapZoom } from '../../core/map/tap-zoom.js';
import { applyPalette, buildMapStyle } from './map-style.js';

const TAP_MAX_MOVE_PX = 10;
const TAP_MAX_MS = 450;
const PIVOT_DEADZONE_PX = 48; // too close to the player, angles are noisy: use horizontal motion instead
const TOP_COLOR_EVERY_MS = 2000; // reading pixels stalls the GPU briefly: rarely

export class MapView extends Emitter {
  /** @param {object} palette  initial colours from paletteFor(context) */
  constructor(container, start, palette) {
    super();
    const M = CONFIG.MAP;
    const C = CONFIG.CAMERA;

    this.cam = {
      bearing: 0,
      bearingVel: 0, // deg/s, for flick inertia
      zoom: M.START_ZOOM,
      zoomTarget: M.START_ZOOM,
      keyRotate: 0, // -1 / 0 / 1 while Q / E is held
      keyZoom: 0,
      userRotatedAt: -Infinity, // pauses "camera follows heading" after a manual turn
      headingVel: 0,
      aim: null, // where it turns by itself (faceTo)
    };

    // Throws GPUInitializationError when WebGL2 isn't available — caught by app/map/map.js.
    this.map = new maplibregl.Map({
      container,
      style: buildMapStyle(palette),
      center: [start.lng, start.lat],
      zoom: M.START_ZOOM,
      pitch: this.pitchFor(M.START_ZOOM),
      minZoom: M.MIN_ZOOM,
      maxZoom: M.MAX_ZOOM,
      minPitch: 0,
      maxPitch: 85,
      interactive: false, // we own every gesture (see header)
      renderWorldCopies: false,
      pixelRatio: Math.min(window.devicePixelRatio || 1, M.MAX_PIXEL_RATIO),
      canvasContextAttributes: { antialias: true },
      // No (i) button on the map: the credits are on the intro screen and in the context menu
      // (data/screens/credits.js), which the OSM attribution guideline allows.
      attributionControl: false,
    });

    // isStyleLoaded() is also false while tiles stream in, and 'style.load' fires only once,
    // so remember ourselves whether the style can take paint changes yet (see setPalette).
    this.styleReady = false;
    this.map.once('style.load', () => {
      this.styleReady = true;
      if (this.pendingPalette) applyPalette(this.map, this.pendingPalette);
      this.pendingPalette = null;
    });

    // We set the camera's centre height ourselves (see update()).
    this.map.setCenterClampedToGround(false);
    this.dragRotateSign = 1;
    this.dragSensitivity = C.DRAG_SENSITIVITY;
    this.zoomSensitivity = C.ZOOM_SENSITIVITY;
    this.tapZoom = new TapZoom(C.TAP_ZOOM);

    this.#installPointerHandling();
    this.#installWheelAndKeys();
    this.topColorAt = 0;
    this.pixel = new Uint8Array(4);
    this.map.on('render', () => this.#sampleTopColor());
  }

  /**
   * The colour just under the top edge, three points across, averaged. Read in the 'render'
   * event, while the frame is still in the drawing buffer (no preserveDrawingBuffer needed).
   */
  #sampleTopColor() {
    const now = performance.now();
    if (now - this.topColorAt < TOP_COLOR_EVERY_MS) return;
    this.topColorAt = now;
    try {
      const canvas = this.map.getCanvas();
      const gl = canvas.getContext('webgl2');
      if (!gl || gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) !== null) return; // only the screen's own buffer
      const y = canvas.height - 1 - Math.round(6 * (window.devicePixelRatio || 1));
      const sum = [0, 0, 0];
      for (const fx of [0.3, 0.5, 0.7]) {
        gl.readPixels(Math.round(canvas.width * fx), y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.pixel);
        for (let i = 0; i < 3; i++) sum[i] += this.pixel[i];
      }
      if (!sum[0] && !sum[1] && !sum[2]) return; // nothing drawn yet
      this.emit('topcolor', { css: `#${sum.map((v) => Math.round(v / 3).toString(16).padStart(2, '0')).join('')}` });
    } catch {
      /* a lost context: keep the last colour */
    }
  }

  get bearing() {
    return this.cam.bearing;
  }

  get zoom() {
    return this.cam.zoom;
  }

  /** A finger, a flick, a key or a zoom is moving the camera: worth a smooth frame rate. */
  get busy() {
    const c = this.cam;
    return !!this.gesture || c.aim !== null || !!c.keyRotate || !!c.keyZoom || Math.abs(c.bearingVel) > 1 || Math.abs(c.zoomTarget - c.zoom) > 0.002;
  }

  get terrainEnabled() {
    return !!this.map.getTerrain();
  }

  /** Pokémon GO coupling: tilt follows zoom along MAP.PITCH_CURVE (zoomed in = low, toward the horizon). */
  pitchFor(zoom) {
    const curve = CONFIG.MAP.PITCH_CURVE;
    if (zoom <= curve[0][0]) return curve[0][1];
    for (let i = 1; i < curve.length; i++) {
      const [z1, p1] = curve[i];
      if (zoom <= z1) {
        const [z0, p0] = curve[i - 1];
        const t = (zoom - z0) / (z1 - z0);
        return p0 + (p1 - p0) * t * t * (3 - 2 * t);
      }
    }
    return curve[curve.length - 1][1];
  }

  /** Player offset below the centre: full when tilted, none when looking straight down. */
  screenOffsetFor(pitchDeg) {
    return CONFIG.MAP.PLAYER_SCREEN_OFFSET * clamp(pitchDeg / 45);
  }

  /** How much to enlarge 3D objects at this zoom so they stay visible from far away. */
  get objectScale() {
    const M = CONFIG.MAP;
    const { zoom } = this.cam;
    if (zoom >= M.OBJECT_ZOOM_REF) return 1;
    return Math.min(M.OBJECT_ZOOM_MAX_SCALE, 2 ** ((M.OBJECT_ZOOM_REF - zoom) * M.OBJECT_ZOOM_GROWTH));
  }

  /** Turn the 3D relief (and hillshade) on or off at runtime. */
  setTerrainEnabled(on) {
    const T = CONFIG.TERRAIN;
    this.map.setTerrain(on ? { source: 'dem-terrain', exaggeration: T.EXAGGERATION } : null);
    this.map.setLayoutProperty('hillshade', 'visibility', on ? 'visible' : 'none');
  }

  /** Recolour the map for a new season / daylight (core/world/atmosphere.js paletteFor). */
  setPalette(palette) {
    const colours = JSON.stringify(palette); // (asked every few seconds: only paint what changed)
    if (colours === this.painted) return;
    this.painted = colours;
    if (this.styleReady) applyPalette(this.map, palette);
    else this.pendingPalette = palette; // applied once the style has loaded
  }

  /** Show or hide the train / metro / tram overlay (layers named transit-* in map-style.js). */
  setTransitVisible(on) {
    for (const layer of this.map.getStyle().layers) {
      if (layer.id.startsWith('transit-')) this.map.setLayoutProperty(layer.id, 'visibility', on ? 'visible' : 'none');
    }
  }

  /** Where the player is drawn on screen (px, relative to the map container). */
  playerScreenPoint() {
    const el = this.map.getContainer();
    return { x: el.clientWidth / 2, y: el.clientHeight / 2 + el.clientHeight * this.screenOffsetFor(this.pitchFor(this.cam.zoom)) };
  }

  /**
   * Advance the rig and apply it. Call once per frame.
   * @param {number} dt  seconds
   * @param {{lat:number, lng:number, elevationM:number, headingDeg:number|null}} player
   *   headingDeg: when not null, the camera eases toward it ("camera follows heading", debug option)
   */
  update(dt, { lat, lng, elevationM = 0, headingDeg = null }) {
    const C = CONFIG.CAMERA;
    const M = CONFIG.MAP;
    const cam = this.cam;
    const now = performance.now();

    // --- bearing: flick inertia, keys, what you asked it to face, optional heading follow ---
    if (cam.keyRotate) {
      cam.bearing = wrap360(cam.bearing + cam.keyRotate * C.KEY_ROTATE_DEG_PER_S * dt);
      cam.userRotatedAt = now;
    }
    if (!this.gesture && Math.abs(cam.bearingVel) > 1) {
      cam.bearing = wrap360(cam.bearing + cam.bearingVel * dt);
      cam.bearingVel *= Math.exp(-C.SPIN_FRICTION * dt);
    } else if (!this.gesture) {
      cam.bearingVel = 0;
    }
    const to = cam.aim ?? (now - cam.userRotatedAt > C.HEADING_RESUME_MS ? headingDeg : null);
    if (to !== null && !this.gesture) {
      // Spring on the angle difference, so the turn starts and stops softly.
      const [step, v] = smoothDamp(0, angleDelta(cam.bearing, to), cam.headingVel, C.HEADING_SMOOTH_TIME_S, dt);
      cam.headingVel = v;
      cam.bearing = wrap360(cam.bearing + step);
      if (Math.abs(angleDelta(cam.bearing, to)) < 0.5) cam.aim = null; // there
    }

    // --- zoom: pinch sets it directly; wheel/keys ease toward a target ---
    if (cam.keyZoom) cam.zoomTarget += cam.keyZoom * 2 * dt;
    cam.zoomTarget = clamp(cam.zoomTarget, M.MIN_ZOOM, M.MAX_ZOOM);
    if (!this.pinching) cam.zoom += (cam.zoomTarget - cam.zoom) * smoothingFactor(C.ZOOM_SHARPNESS, dt);
    const pitch = this.pitchFor(cam.zoom);

    // --- centre: a fixed distance ahead of the player, at the player's ground height ---
    const ahead = this.lookAheadM(lat, cam.zoom, pitch);
    const c = destinationPoint(lat, lng, cam.bearing, ahead);
    this.map.jumpTo({ center: [c.lng, c.lat], zoom: cam.zoom, pitch, bearing: cam.bearing, elevation: elevationM });
  }

  /**
   * Ground distance between the screen centre and the point PLAYER_SCREEN_OFFSET below it,
   * from the camera geometry alone (zoom, pitch, field of view, viewport height).
   * Don't measure it with map.unproject(): with terrain on that reads back last frame's
   * depth buffer and feeds its noise into the camera.
   */
  lookAheadM(lat, zoom, pitchDeg) {
    const h = this.map.getContainer().clientHeight;
    const k = h * this.screenOffsetFor(pitchDeg); // px below the centre
    const fov = (this.map.getVerticalFieldOfView() * Math.PI) / 180;
    const d = (0.5 / Math.tan(fov / 2)) * h; // camera → centre distance in px (= focal length)
    const pitch = (pitchDeg * Math.PI) / 180;
    const ray = pitch - Math.atan(k / d); // that screen row's ray, measured from straight down
    const px = d * Math.sin(pitch) - d * Math.cos(pitch) * Math.tan(ray);
    const metresPerPx = (2 * Math.PI * 6378137 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** zoom);
    return Math.max(0, px * metresPerPx);
  }

  // --- gestures ----------------------------------------------------------------

  /** Turn to something, until a finger takes over. */
  faceTo(bearing) {
    this.cam.aim = bearing;
    this.cam.bearingVel = 0;
    this.cam.userRotatedAt = performance.now();
  }

  /** Zoom at once, as far as a finger moved. */
  #zoomTo(zoom) {
    const { MIN_ZOOM, MAX_ZOOM } = CONFIG.MAP;
    this.cam.zoom = this.cam.zoomTarget = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
  }

  #installPointerHandling() {
    const el = this.map.getCanvasContainer();
    const pointers = new Map(); // id → {x, y}
    const C = CONFIG.CAMERA;
    const local = (e) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    // Angle of a screen point around the player (y grows downward, so + is clockwise).
    const angleAt = (p) => {
      const c = this.playerScreenPoint();
      return Math.atan2(p.y - c.y, p.x - c.x);
    };
    const twoFinger = () => {
      const [a, b] = [...pointers.values()];
      return { dist: Math.hypot(b.x - a.x, b.y - a.y), angle: Math.atan2(b.y - a.y, b.x - a.x) };
    };

    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try {
        el.setPointerCapture?.(e.pointerId); // keep getting moves when the finger leaves the canvas
      } catch {
        /* pointer already gone (or synthetic): capture is a nice-to-have */
      }
      const p = local(e);
      pointers.set(e.pointerId, p);
      this.cam.bearingVel = 0; // touching stops a spin, like grabbing a turntable
      this.cam.aim = null;
      if (pointers.size === 1) {
        const t = performance.now();
        const zooms = this.tapZoom.down(p.x, p.y, t); // the second tap of two
        this.gesture = { start: p, t, last: p, lastT: t, moved: false, tap: !zooms, zooms };
        if (zooms) this.emit('zoomtap');
      } else if (pointers.size === 2) {
        const g = twoFinger();
        this.pinching = { dist: g.dist, angle: g.angle, zoom: this.cam.zoom, bearing: this.cam.bearing };
        this.tapZoom.cancel();
        if (this.gesture) this.gesture.tap = false;
      }
    });

    el.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      const p = local(e);
      pointers.set(e.pointerId, p);

      if (pointers.size >= 2 && this.pinching) {
        // Pinch = zoom (log2 of the spread), twist = rotate (world turns with the fingers).
        const g = twoFinger();
        this.#zoomTo(this.pinching.zoom + Math.log2(g.dist / Math.max(1, this.pinching.dist)) * this.zoomSensitivity);
        const twist = (wrapPi(g.angle - this.pinching.angle) * 180) / Math.PI;
        this.cam.bearing = wrap360(this.pinching.bearing - twist * this.dragRotateSign * this.dragSensitivity);
        this.cam.userRotatedAt = performance.now();
        return;
      }

      const g = this.gesture;
      if (!g) return;
      if (g.zooms) return this.#zoomTo(this.cam.zoom + this.tapZoom.move(p.y) * this.zoomSensitivity);
      if (!g.moved && Math.hypot(p.x - g.start.x, p.y - g.start.y) > TAP_MAX_MOVE_PX) {
        g.moved = true;
        g.tap = false;
      }
      if (!g.moved) return;

      // Turntable: rotate by how far the finger travelled *around the player*.
      const c = this.playerScreenPoint();
      let deltaDeg;
      if (Math.hypot(p.x - c.x, p.y - c.y) < PIVOT_DEADZONE_PX || Math.hypot(g.last.x - c.x, g.last.y - c.y) < PIVOT_DEADZONE_PX) {
        deltaDeg = (p.x - g.last.x) * C.DRAG_ROTATE_DEG_PER_PX; // near the player: like dragging above it
      } else {
        const a = angleAt(p) - angleAt(g.last);
        deltaDeg = (wrapPi(a) * 180) / Math.PI;
      }
      // The world turns with the finger → the camera turns the other way.
      const db = -deltaDeg * this.dragRotateSign * this.dragSensitivity;
      this.cam.bearing = wrap360(this.cam.bearing + db);
      this.cam.userRotatedAt = performance.now();
      const now = performance.now();
      const dt = Math.max(1, now - g.lastT) / 1000;
      this.cam.bearingVel = this.cam.bearingVel * 0.6 + (db / dt) * 0.4; // smoothed, for the flick
      g.last = p;
      g.lastT = now;
    });

    const end = (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      const g = this.gesture;
      if (pointers.size === 1) {
        // Back to one finger after a pinch: restart the drag from here, no jump.
        this.pinching = null;
        const [p] = pointers.values();
        this.gesture = { start: p, t: 0, last: p, lastT: performance.now(), moved: true, tap: false };
        this.cam.bearingVel = 0;
        return;
      }
      if (pointers.size > 0) return;
      this.pinching = null;
      this.gesture = null;
      if (e.type === 'pointercancel') this.tapZoom.cancel();
      if (!g) return;
      if (g.zooms) {
        this.cam.zoomTarget += this.tapZoom.up(performance.now()) * this.zoomSensitivity; // it eases there
        return;
      }
      // A finger that stopped before lifting shouldn't fling the map.
      if (performance.now() - g.lastT > 80) this.cam.bearingVel = 0;
      const maxSpin = CONFIG.CAMERA.MAX_SPIN_DEG_PER_S;
      this.cam.bearingVel = clamp(this.cam.bearingVel, -maxSpin, maxSpin);
      if (!g.tap || e.type === 'pointercancel' || performance.now() - g.t > TAP_MAX_MS) return;
      this.cam.bearingVel = 0;
      const p = local(e);
      const lngLat = this.map.unproject([p.x, p.y]);
      this.tapZoom.tapped(p.x, p.y, performance.now());
      this.emit('tap', { x: p.x, y: p.y, lat: lngLat.lat, lng: lngLat.lng });
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  #installWheelAndKeys() {
    const el = this.map.getCanvasContainer();
    el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        // Trackpad pinch arrives as a wheel event with ctrlKey; it needs more gain.
        const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        this.cam.zoomTarget -= px * (e.ctrlKey ? 0.012 : 0.0025) * this.zoomSensitivity;
      },
      { passive: false }
    );
    const keys = (down) => (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (down && (e.metaKey || e.ctrlKey || e.altKey)) return; // the browser's own shortcuts: its keyup may never come
      const k = e.key.toLowerCase();
      if (k === 'q') this.cam.keyRotate = down ? 1 : 0;
      else if (k === 'e') this.cam.keyRotate = down ? -1 : 0;
      else if (k === '+' || k === '=') this.cam.keyZoom = down ? 1 : 0;
      else if (k === '-' || k === '_') this.cam.keyZoom = down ? -1 : 0;
    };
    window.addEventListener('keydown', keys(true));
    window.addEventListener('keyup', keys(false));
    window.addEventListener('blur', () => {
      this.cam.keyRotate = 0;
      this.cam.keyZoom = 0;
    });
  }
}

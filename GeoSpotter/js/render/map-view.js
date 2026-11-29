// MapLibre map + Pokémon GO-style camera.
//   • the camera always follows the player (no panning); the player sits a bit
//     below the screen centre so you see more of what's ahead
//   • one-finger / mouse drag rotates (horizontal) and tilts (vertical)
//   • pinch / scroll wheel zoom around the player
//   • a short tap/click is reported as a 'tap' with its lat/lng (used for click-to-move)

import * as maplibregl from 'maplibre-gl';
import { Emitter } from '../core/events.js';
import { destinationPoint } from '../core/geo.js';
import { buildMapStyle } from './map-style.js';

const TAP_MAX_MOVE_PX = 8;
const TAP_MAX_MS = 400;

export class MapView extends Emitter {
  constructor(container, cfg, start) {
    super();
    this.cfg = cfg;
    const M = cfg.MAP;

    // Throws GPUInitializationError when WebGL2 isn't available — caught by main.js.
    this.map = new maplibregl.Map({
      container,
      style: buildMapStyle(M, cfg.TERRAIN),
      center: [start.lng, start.lat],
      zoom: M.START_ZOOM,
      pitch: M.PITCH,
      minZoom: M.MIN_ZOOM,
      maxZoom: M.MAX_ZOOM,
      minPitch: M.MIN_PITCH,
      maxPitch: M.MAX_PITCH,
      // We drive the camera ourselves; keep only zoom gestures from MapLibre.
      dragPan: false,
      dragRotate: false,
      keyboard: false,
      doubleClickZoom: false,
      boxZoom: false,
      touchPitch: false,
      renderWorldCopies: false,
      pixelRatio: Math.min(window.devicePixelRatio || 1, M.MAX_PIXEL_RATIO),
      canvasContextAttributes: { antialias: true },
      attributionControl: {
        compact: true,
        customAttribution:
          'Places: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> (ODbL), ' +
          '<a href="https://www.wikipedia.org" target="_blank" rel="noopener">Wikipedia</a> (CC BY-SA)',
      },
    });

    // We set the camera's centre height ourselves (see follow()).
    this.map.setCenterClampedToGround(false);

    // Zoom around the screen centre (= the player), never around the cursor.
    this.map.scrollZoom.enable({ around: 'center' });
    this.map.touchZoomRotate.enable({ around: 'center' });

    this.#installPointerHandling();

    // MapLibre collapses the compact attribution on the first map drag, but we
    // disabled panning, so it would stay open over the HUD. Show it for a few
    // seconds, then fold it into the (i) button, which still opens it.
    setTimeout(() => {
      const el = this.map.getContainer().querySelector('.maplibregl-ctrl-attrib.maplibregl-compact');
      if (!el) return; // wide screens: attribution is a single line, nothing to fold
      el.classList.remove('maplibregl-compact-show');
      el.removeAttribute('open');
    }, 8000);
  }

  get bearing() {
    return this.map.getBearing();
  }

  get terrainEnabled() {
    return !!this.map.getTerrain();
  }

  /** Turn the 3D relief (and hillshade) on or off at runtime. */
  setTerrainEnabled(on) {
    const T = this.cfg.TERRAIN;
    if (!this.map.getSource('dem-terrain')) return; // terrain not configured at all
    this.map.setTerrain(on ? { source: 'dem-terrain', exaggeration: T.EXAGGERATION } : null);
    if (this.map.getLayer('hillshade')) this.map.setLayoutProperty('hillshade', 'visibility', on ? 'visible' : 'none');
  }

  /** Show or hide the train / metro / tram overlay (layers named transit-* in map-style.js). */
  setTransitVisible(on) {
    for (const layer of this.map.getStyle().layers) {
      if (layer.id.startsWith('transit-')) this.map.setLayoutProperty(layer.id, 'visibility', on ? 'visible' : 'none');
    }
  }

  /**
   * Keep the player in view, PLAYER_SCREEN_OFFSET below the screen centre. Called every frame.
   *
   * We don't use MapLibre's `padding` for this: with a top padding and a steep pitch,
   * MapLibre stops drawing tiles short of the horizon and leaves a band between map
   * and sky (it looked "double rendered" on some GPUs). Instead the camera centre is
   * put the right distance *ahead* of the player along the view direction.
   *
   * @param {number} lat
   * @param {number} lng
   * @param {number|null} bearing  null keeps the current bearing
   * @param {number} elevationM  ground height under the player (already exaggerated), 0 without terrain.
   *   The camera orbits that height. Letting MapLibre clamp the centre to the terrain under
   *   the screen centre instead made the view bob over slopes and when finer DEM tiles arrived.
   */
  follow(lat, lng, bearing = null, elevationM = 0) {
    const m = this.map;
    const b = bearing ?? m.getBearing();
    const target = destinationPoint(lat, lng, b, this.lookAheadM(lat));
    const opts = { center: [target.lng, target.lat], elevation: elevationM };
    if (bearing !== null) opts.bearing = bearing;
    m.jumpTo(opts);
  }

  /**
   * Ground distance between the screen centre and the point PLAYER_SCREEN_OFFSET below it,
   * from the camera geometry alone (zoom, pitch, field of view, viewport height).
   * An earlier version measured it with map.unproject(), but with terrain on that reads
   * back a depth buffer, which fed noise from the previous frame into the camera.
   */
  lookAheadM(lat) {
    const m = this.map;
    const h = m.getContainer().clientHeight;
    const k = h * this.cfg.MAP.PLAYER_SCREEN_OFFSET; // px below the centre
    const fov = (m.getVerticalFieldOfView() * Math.PI) / 180;
    const d = (0.5 / Math.tan(fov / 2)) * h; // camera → centre distance in px (= focal length)
    const pitch = (m.getPitch() * Math.PI) / 180;
    const ray = pitch - Math.atan(k / d); // that screen row's ray, measured from straight down
    const px = d * Math.sin(pitch) - d * Math.cos(pitch) * Math.tan(ray);
    const metresPerPx = (2 * Math.PI * 6378137 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** m.getZoom());
    return Math.max(0, px * metresPerPx);
  }

  #installPointerHandling() {
    const el = this.map.getCanvasContainer();
    const pointers = new Map();
    let gesture = null; // {x, y, t, dragging, lastX, lastY}

    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointers.set(e.pointerId, e);
      if (pointers.size === 1) {
        gesture = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, t: performance.now(), dragging: false };
      } else {
        gesture = null; // two fingers = MapLibre's pinch zoom/rotate
      }
    });

    el.addEventListener('pointermove', (e) => {
      if (!gesture || !pointers.has(e.pointerId) || pointers.size > 1) return;
      const dx = e.clientX - gesture.lastX;
      const dy = e.clientY - gesture.lastY;
      if (!gesture.dragging && Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > TAP_MAX_MOVE_PX) {
        gesture.dragging = true;
        el.setPointerCapture?.(e.pointerId);
      }
      if (gesture.dragging) {
        const C = this.cfg.CAMERA;
        // Same convention as MapLibre's own right-drag rotate: dragging right turns
        // the camera clockwise, so the ground near the player follows your finger.
        this.map.setBearing(this.map.getBearing() + dx * C.DRAG_ROTATE_DEG_PER_PX);
        this.map.setPitch(this.map.getPitch() - dy * C.DRAG_PITCH_DEG_PER_PX);
        this.emit('userrotate');
      }
      gesture.lastX = e.clientX;
      gesture.lastY = e.clientY;
    });

    const end = (e) => {
      const g = gesture;
      pointers.delete(e.pointerId);
      if (pointers.size === 0) gesture = null;
      if (!g || e.type === 'pointercancel' || g.dragging) return;
      if (performance.now() - g.t > TAP_MAX_MS) return;
      const rect = el.getBoundingClientRect();
      const lngLat = this.map.unproject([e.clientX - rect.left, e.clientY - rect.top]);
      this.emit('tap', { lat: lngLat.lat, lng: lngLat.lng });
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
}

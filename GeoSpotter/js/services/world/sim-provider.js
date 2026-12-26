// Simulated location for testing at a desk.
//   • WASD / arrow keys walk relative to the camera direction (Shift = run)
//   • tap/click on the map walks the avatar to that point
//
// Emits the same 'fix' events as GpsProvider, so the rest of the game can't tell the difference.

import { Emitter } from '../../core/base/events.js';
import { haversineM, bearingDeg, destinationPoint } from '../../core/base/geo.js';

const KEY_DIRS = {
  KeyW: [0, 1], ArrowUp: [0, 1],
  KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export class SimProvider extends Emitter {
  constructor({ start, walkSpeedMps, runSpeedMps }) {
    super();
    this.lat = start.lat;
    this.lng = start.lng;
    this.heading = 0;
    this.speed = 0;
    this.walk = walkSpeedMps;
    this.run = runSpeedMps;
    this.keys = new Set();
    this.shift = false;
    this.target = null;
    this.running = false;
    this.cameraBearing = 0; // set by the game each frame, so "W" means "into the screen"

    this.onKeyDown = (e) => {
      if (e.target instanceof HTMLInputElement) return;
      this.shift = e.shiftKey;
      if (KEY_DIRS[e.code]) {
        this.keys.add(e.code);
        this.target = null; // keyboard overrides click-to-move
        e.preventDefault();
      }
    };
    this.onKeyUp = (e) => {
      this.shift = e.shiftKey;
      this.keys.delete(e.code);
    };
    this.onBlur = () => this.keys.clear();
  }

  start() {
    if (this.running) return;
    this.running = true;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.#emitFix();
  }

  stop() {
    this.running = false;
    this.speed = 0;
    this.keys.clear();
    this.target = null;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  teleport(lat, lng) {
    this.speed = 0;
    this.lat = lat;
    this.lng = lng;
    this.target = null;
    this.#emitFix();
  }

  walkTo(lat, lng) {
    this.target = { lat, lng };
  }

  /** Advance the simulation; call once per frame. */
  update(dtSeconds) {
    if (!this.running || dtSeconds <= 0) return;
    const speed = this.shift ? this.run : this.walk;
    let moved = false;

    // Keyboard: sum the pressed directions in screen space, rotate by camera bearing.
    let x = 0;
    let y = 0;
    for (const k of this.keys) {
      x += KEY_DIRS[k][0];
      y += KEY_DIRS[k][1];
    }
    if (x !== 0 || y !== 0) {
      const screenAngle = (Math.atan2(x, y) * 180) / Math.PI; // 0 = up the screen
      this.heading = (this.cameraBearing + screenAngle + 360) % 360;
      this.#step(speed * dtSeconds);
      moved = true;
    } else if (this.target) {
      const remaining = haversineM(this.lat, this.lng, this.target.lat, this.target.lng);
      if (remaining < 0.3) {
        this.target = null;
      } else {
        this.heading = bearingDeg(this.lat, this.lng, this.target.lat, this.target.lng);
        this.#step(Math.min(remaining, speed * dtSeconds));
        moved = true;
      }
    }

    const was = this.speed;
    this.speed = moved ? speed : 0;
    if (moved || was) this.#emitFix(); // also when you stop
  }

  #step(distanceM) {
    const p = destinationPoint(this.lat, this.lng, this.heading, distanceM);
    this.lat = p.lat;
    this.lng = p.lng;
  }

  #emitFix() {
    this.emit('fix', {
      lat: this.lat,
      lng: this.lng,
      accuracy: 0,
      heading: this.heading,
      speed: this.speed,
      timestamp: Date.now(),
    });
  }
}

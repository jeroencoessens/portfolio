// Real location: navigator.geolocation.watchPosition + the device compass.
//
// Events:
//   'fix'     {lat, lng, accuracy, heading, speed, timestamp}   raw, unfiltered
//   'error'   {kind, message, fatal}   kind: 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'insecure'
//   'compass' {heading}                degrees clockwise from true/magnetic north

import { Emitter } from '../core/events.js';
import { angleDelta, wrap360 } from '../core/geo.js';

export class GpsProvider extends Emitter {
  constructor({ highAccuracy = true, timeoutMs = 20000, maximumAgeMs = 3000 } = {}) {
    super();
    this.options = { enableHighAccuracy: highAccuracy, timeout: timeoutMs, maximumAge: maximumAgeMs };
    this.watchId = null;
    this.running = false;
    this.compass = new Compass((heading) => this.emit('compass', { heading }));
  }

  static isSupported() {
    return 'geolocation' in navigator;
  }

  /** 'granted' | 'denied' | 'prompt' | 'unknown' — without triggering a prompt. */
  static async permissionState() {
    try {
      const status = await navigator.permissions.query({ name: 'geolocation' });
      return status.state;
    } catch {
      return 'unknown'; // Permissions API missing or doesn't know 'geolocation'
    }
  }

  start() {
    if (this.running) return;
    if (!window.isSecureContext) {
      this.emit('error', { kind: 'insecure', fatal: true, message: 'Location needs a secure (https://) page.' });
      return;
    }
    if (!GpsProvider.isSupported()) {
      this.emit('error', { kind: 'unsupported', fatal: true, message: 'This browser has no location support.' });
      return;
    }
    this.running = true;
    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const c = pos.coords;
        this.emit('fix', {
          lat: c.latitude,
          lng: c.longitude,
          accuracy: c.accuracy,
          // heading/speed are only present while moving, and often null or NaN.
          heading: Number.isFinite(c.heading) ? c.heading : null,
          speed: Number.isFinite(c.speed) ? c.speed : null,
          timestamp: pos.timestamp || Date.now(),
        });
      },
      (err) => {
        // PERMISSION_DENIED is final; TIMEOUT/UNAVAILABLE can recover by themselves,
        // and watchPosition keeps trying, so we report them as non-fatal.
        const map = {
          1: { kind: 'denied', fatal: true },
          2: { kind: 'unavailable', fatal: false },
          3: { kind: 'timeout', fatal: false },
        };
        const info = map[err.code] || { kind: 'unavailable', fatal: false };
        if (info.fatal) this.stop();
        this.emit('error', { ...info, message: err.message });
      },
      this.options
    );
    this.compass.start();
  }

  stop() {
    if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId);
    this.watchId = null;
    this.running = false;
    this.compass.stop();
  }
}

/**
 * iOS 13+ only fires orientation events after DeviceOrientationEvent.requestPermission(),
 * which MUST be called synchronously inside a user gesture (click/tap handler).
 * Call this first thing in the "Use my location" click handler.
 */
export function requestCompassPermission() {
  const DOE = window.DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission === 'function') {
    return DOE.requestPermission()
      .then((r) => r === 'granted')
      .catch(() => false);
  }
  return Promise.resolve(true); // Android/desktop: no permission step
}

/** Compass heading from device orientation, smoothed. */
class Compass {
  constructor(onHeading) {
    this.onHeading = onHeading;
    this.heading = null;
    this.lastEventAt = 0;
    this.handler = (e) => this.#onOrientation(e);
    this.eventName = null;
  }

  start() {
    if (this.eventName) return;
    // Chrome/Android: 'deviceorientationabsolute' is relative to north.
    // Safari/iOS: 'deviceorientation' with the non-standard webkitCompassHeading.
    this.eventName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(this.eventName, this.handler, true);
  }

  stop() {
    if (this.eventName) window.removeEventListener(this.eventName, this.handler, true);
    this.eventName = null;
  }

  #onOrientation(e) {
    let heading = null;
    if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) {
      heading = e.webkitCompassHeading; // iOS: already clockwise from north
    } else if (e.absolute && typeof e.alpha === 'number') {
      heading = 360 - e.alpha; // alpha is counter-clockwise
    }
    if (heading === null) return;

    // Compensate for landscape orientation.
    const screenAngle = screen.orientation?.angle ?? window.orientation ?? 0;
    heading = wrap360(heading + screenAngle);

    // Low-pass filter on the circle, so 359° → 1° doesn't spin the long way round.
    this.heading = this.heading === null ? heading : wrap360(this.heading + angleDelta(this.heading, heading) * 0.25);
    this.lastEventAt = performance.now();
    this.onHeading(this.heading);
  }
}

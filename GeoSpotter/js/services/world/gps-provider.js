// Real location: navigator.geolocation.watchPosition + the device compass.
//
// Events:
//   'fix'     {lat, lng, accuracy, heading, speed, timestamp}   raw, unfiltered
//   'error'   {denied, message}   denied: you don't allow it, so it stopped; anything else can still recover, and it keeps trying
//   'compass' {heading}                degrees clockwise from true/magnetic north

import { Emitter } from '../../core/base/events.js';
import { angleDelta, wrap360 } from '../../core/base/geo.js';

export class GpsProvider extends Emitter {
  constructor({ highAccuracy, timeoutMs, maximumAgeMs }) {
    super();
    this.options = { enableHighAccuracy: highAccuracy, timeout: timeoutMs, maximumAge: maximumAgeMs };
    this.watchId = null;
    this.compass = new Compass((heading) => this.emit('compass', { heading }));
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
    if (this.watchId !== null) return;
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
        const denied = err.code === err.PERMISSION_DENIED;
        if (denied) this.stop();
        this.emit('error', { denied, message: `${err.code} ${err.message}` });
      },
      this.options
    );
    this.compass.start();
  }

  stop() {
    if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId);
    this.watchId = null;
    this.compass.stop();
  }
}

/**
 * iOS 13+ only fires orientation events after DeviceOrientationEvent.requestPermission(),
 * which MUST be called synchronously inside a user gesture (click/tap handler).
 * Call this first thing in the "Use my location" click handler.
 */
export const requestCompassPermission = () => window.DeviceOrientationEvent?.requestPermission?.().catch(() => {}); // Android and desktops don't ask

/** Compass heading from device orientation, smoothed. */
class Compass {
  constructor(onHeading) {
    this.onHeading = onHeading;
    this.heading = null;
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
    heading = wrap360(heading + screen.orientation.angle);

    // Low-pass filter on the circle, so 359° → 1° doesn't spin the long way round.
    this.heading = this.heading === null ? heading : wrap360(this.heading + angleDelta(this.heading, heading) * 0.25);
    this.onHeading(this.heading);
  }
}

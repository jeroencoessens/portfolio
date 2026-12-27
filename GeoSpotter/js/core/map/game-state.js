// What's in your reach, and when that changes.
// Events: 'poi:enter' and 'poi:exit' {poi, distance}

import { Emitter } from '../base/events.js';
import { haversineM } from '../base/geo.js';

/**
 * @typedef {Object} Poi  something on the map: a place, or wildlife (then it has a `spawn`)
 * @property {string} id  "osm:node/123", "wiki:en/456", "tile:…", "farm:…", "scene:…", "spawn:…"
 * @property {number} lat
 * @property {number} lng
 * @property {string} name
 * @property {string} kind  a key of CONFIG.POI_KINDS, or 'spawn'
 * @property {string} source  'overpass' | 'wikipedia' | 'tiles' | 'atlas' (farms) | 'scene' | 'spawn' | 'decoy'
 */

export class GameState extends Emitter {
  /** @param {{proximityRadiusM:number, hysteresisM:number, kinds:Record<string, {reachM?:number}>}} o  kinds: CONFIG.POI_KINDS */
  constructor({ proximityRadiusM, hysteresisM, kinds }) {
    super();
    this.radiusM = proximityRadiusM;
    this.hysteresisM = hysteresisM;
    this.kinds = kinds;

    this.player = {
      hasFix: false,
      lat: 0,
      lng: 0,
      accuracyM: Infinity,
      headingDeg: null,
      speedMps: 0,
    };

    /** @type {Map<string, Poi>} */
    this.pois = new Map();
    this.distances = new Map(); // id → metres from you
    this.nearIds = new Set(); // of what's in reach
  }

  setPlayer({ lat, lng, accuracyM = 0, headingDeg = null, speedMps = 0 }) {
    Object.assign(this.player, { hasFix: true, lat, lng, accuracyM, headingDeg, speedMps });
    this.evaluate();
  }

  /** What's gone while it was in reach gets its exit event too. */
  setPois(list) {
    const next = new Map(list.map((p) => [p.id, p]));
    for (const id of [...this.nearIds]) {
      if (!next.has(id)) {
        const poi = this.pois.get(id);
        this.nearIds.delete(id);
        this.emit('poi:exit', { poi, distance: this.distances.get(id) ?? Infinity });
      }
    }
    for (const id of this.distances.keys()) if (!next.has(id)) this.distances.delete(id);
    this.pois = next;
    this.evaluate();
  }

  /** @returns {{poi:Poi, distanceM:number}[]} the nearest first; none before the first fix */
  nearestOf(wanted, max) {
    if (!this.player.hasFix) return [];
    return [...this.pois.values()]
      .filter(wanted)
      .map((poi) => ({ poi, distanceM: this.distances.get(poi.id) }))
      .sort((a, b) => a.distanceM - b.distanceM)
      .slice(0, max);
  }

  setProximityRadius(m) {
    this.radiusM = Math.max(1, m);
    this.evaluate();
  }

  isNear(id) {
    return this.nearIds.has(id);
  }

  /** How close to it you have to be, in metres. */
  reachOf(poi) {
    return Math.max(this.radiusM, this.kinds[poi.kind]?.reachM || 0);
  }

  /** In at its reach, out when it's hysteresisM further. */
  evaluate() {
    if (!this.player.hasFix) return;
    const { lat, lng } = this.player;
    for (const poi of this.pois.values()) {
      const d = haversineM(lat, lng, poi.lat, poi.lng);
      this.distances.set(poi.id, d);
      const wasNear = this.nearIds.has(poi.id);
      const isNear = d <= this.reachOf(poi) + (wasNear ? this.hysteresisM : 0);
      if (isNear && !wasNear) {
        this.nearIds.add(poi.id);
        this.emit('poi:enter', { poi, distance: d });
      } else if (!isNear && wasNear) {
        this.nearIds.delete(poi.id);
        this.emit('poi:exit', { poi, distance: d });
      }
    }
  }
}

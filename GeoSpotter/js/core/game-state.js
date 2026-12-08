// Game state + rules. Engine-agnostic: no DOM, no MapLibre, no three.js.
//
// Inputs:   setPlayer(...)  – a position update (already smoothed)
//           setPois(list)   – the POIs currently known around the player
//           setProximityRadius(m)
// Outputs (events):
//   'poi:enter'  {poi, distance}     player came within range of a POI
//   'poi:exit'   {poi, distance}     player left the range
//   'pois'       {pois}              the POI set changed
//   'nearest'    {poi, distance}     nearest POI (or null) — emitted on every evaluation
//
// This is the part to port 1:1 to C# (Unity) or GDScript (Godot).

import { Emitter } from './events.js';
import { haversineM } from './geo.js';

/**
 * @typedef {Object} Poi
 * @property {string} id      stable id, e.g. "osm:node/123" or "wiki:en/456"
 * @property {number} lat
 * @property {number} lng
 * @property {string} name
 * @property {string} kind    key into CONFIG.POI_KINDS
 * @property {string} source  'overpass' | 'wikipedia'
 * @property {Object} [tags]
 */

export class GameState extends Emitter {
  constructor({ proximityRadiusM = 100, hysteresisM = 4 } = {}) {
    super();
    this.radiusM = proximityRadiusM;
    this.hysteresisM = hysteresisM;

    this.player = {
      hasFix: false,
      lat: 0,
      lng: 0,
      accuracyM: Infinity,
      headingDeg: null,
      speedMps: 0,
      source: 'none', // 'gps' | 'sim' | 'none'
      timestamp: 0,
    };

    /** @type {Map<string, Poi>} */
    this.pois = new Map();
    /** Distance (m) from the player to every POI, refreshed on each evaluation. */
    this.distances = new Map();
    /** Ids of POIs the player is currently in range of. */
    this.nearIds = new Set();
    this.nearest = null;
    this.nearestDistanceM = Infinity;
  }

  setPlayer({ lat, lng, accuracyM = 0, headingDeg = null, speedMps = 0, source, timestamp = Date.now() }) {
    Object.assign(this.player, { hasFix: true, lat, lng, accuracyM, headingDeg, speedMps, source, timestamp });
    this.evaluate();
  }

  /** Replace the POI set. POIs that disappear while "near" get a proper exit event. */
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
    this.emit('pois', { pois: [...next.values()] });
    this.evaluate();
  }

  setProximityRadius(m) {
    this.radiusM = Math.max(1, m);
    this.evaluate();
  }

  isNear(id) {
    return this.nearIds.has(id);
  }

  /** The proximity rule: enter at R, leave beyond R + hysteresis. */
  evaluate() {
    if (!this.player.hasFix) return;
    const { lat, lng } = this.player;
    const enterR = this.radiusM;
    const exitR = this.radiusM + this.hysteresisM;

    let nearest = null;
    let nearestD = Infinity;

    for (const poi of this.pois.values()) {
      const d = haversineM(lat, lng, poi.lat, poi.lng);
      this.distances.set(poi.id, d);
      if (d < nearestD) {
        nearestD = d;
        nearest = poi;
      }

      const wasNear = this.nearIds.has(poi.id);
      const isNear = wasNear ? d <= exitR : d <= enterR;
      if (isNear && !wasNear) {
        this.nearIds.add(poi.id);
        this.emit('poi:enter', { poi, distance: d });
      } else if (!isNear && wasNear) {
        this.nearIds.delete(poi.id);
        this.emit('poi:exit', { poi, distance: d });
      }
    }

    this.nearest = nearest;
    this.nearestDistanceM = nearestD;
    this.emit('nearest', { poi: nearest, distance: nearestD });
  }
}

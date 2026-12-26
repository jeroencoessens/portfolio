// Game state + rules. Engine-agnostic: no DOM, no MapLibre, no three.js.
//
// Inputs:   setPlayer(...)  – a position update (already smoothed)
//           setPois(list)   – the POIs currently known around the player
//           setProximityRadius(m)
// A kind with its own `reachM` (a farm, from the public road) is in reach from further away.
// Outputs (events):
//   'poi:enter'  {poi, distance}     player came within range of a POI
//   'poi:exit'   {poi, distance}     player left the range
//
// This is the part to port 1:1 to C# (Unity) or GDScript (Godot).

import { Emitter } from '../base/events.js';
import { haversineM } from '../base/geo.js';

/**
 * @typedef {Object} Poi
 * @property {string} id      stable id, e.g. "osm:node/123", "wiki:en/456" or "spawn:…"
 * @property {number} lat
 * @property {number} lng
 * @property {string} name
 * @property {string} kind    key into CONFIG.POI_KINDS
 * @property {string} source  'overpass' | 'wikipedia' | 'tiles' | 'atlas' (farms) | 'scene' | 'spawn' | 'decoy'
 */

export class GameState extends Emitter {
  /** @param {{proximityRadiusM:number, hysteresisM:number, kinds:Record<string, {reachM?:number}>}} o  kinds = CONFIG.POI_KINDS */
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
    /** Distance (m) from the player to every POI, refreshed on each evaluation. */
    this.distances = new Map();
    /** Ids of POIs the player is currently in range of. */
    this.nearIds = new Set();
    this.nearest = null;
    this.nearestDistanceM = Infinity;
  }

  setPlayer({ lat, lng, accuracyM = 0, headingDeg = null, speedMps = 0 }) {
    Object.assign(this.player, { hasFix: true, lat, lng, accuracyM, headingDeg, speedMps });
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
    this.evaluate();
  }

  /** The nearest things for which `wanted(poi)` is true: [{poi, distanceM}]. */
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

  /** How close you need to be to this POI (metres). */
  reachOf(poi) {
    return Math.max(this.radiusM, this.kinds[poi.kind]?.reachM || 0);
  }

  /** The proximity rule: enter at R, leave beyond R + hysteresis. */
  evaluate() {
    if (!this.player.hasFix) return;
    const { lat, lng } = this.player;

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
      const isNear = d <= this.reachOf(poi) + (wasNear ? this.hysteresisM : 0);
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
  }
}

/** Cities, place names, and distances on the real Earth. */
import { CITIES } from '../config/content.js';
import { STATE } from './states.js';

const EARTH = 6371; // km, the real radius
const IN_TOWN = 150; // km from the middle of a city
const closest = (list, distance) => list.reduce((a, b) => (distance(b) < distance(a) ? b : a));
const EVERYWHERE = Object.values(CITIES).flat();
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

/**
 * The city a new game suggests, from the clock of this device.
 * @param {string} zone such as "Africa/Nairobi"
 * @param {number} minutes ahead of UTC
 */
export function cityFor(
  zone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  minutes = -new Date().getTimezoneOffset(),
) {
  // "Indian/Mauritius": first Mauritius, then anywhere in the Indian Ocean.
  for (const word of (zone ?? '').split('/').reverse()) {
    const city = EVERYWHERE.find((c) => c.clocks.includes(word));
    if (city) return city;
  }
  return closest(EVERYWHERE, (c) => Math.abs(((c.lon - minutes / 4 + 540) % 360) - 180));
}

/** The closest city to a place on the map. */
export function cityNear({ lat, lon }) {
  const rad = Math.PI / 180, { sin, cos } = Math;
  return closest(EVERYWHERE, (c) => -(sin(c.lat * rad) * sin(lat * rad) +
    cos(c.lat * rad) * cos(lat * rad) * cos((c.lon - lon) * rad)));
}

export class Atlas {
  /**
   * @param {import('./game.js').Game} game
   * @param {number} home the tile where the player begins
   */
  constructor(game, home) {
    this.game = game;
    const taken = new Set([home, ...game.guardians.list.map((g) => g.tile)]);
    this.cities = Object.entries(CITIES).flatMap(([region, list]) => list.map((c) => {
      const tile = this.#ground(c, region, taken);
      taken.add(tile);
      return { ...c, region, tile };
    }));
    this.byTile = new Map(this.cities.map((c) => [c.tile, c]));
  }

  /** The closest wild land in this region. */
  #ground({ lat, lon }, region, taken) {
    const { game } = this;
    const at = game.sphere.tileAtLatLon(lat, lon);
    const free = (t) => game.isLand(t) && game.state[t] === STATE.NONE && !taken.has(t);
    return game.nearest(at, (t) => free(t) && game.wildlife.regionOf(t).region.id === region, 8) ??
      game.nearest(at, free, 8) ?? at;
  }

  /** The city on this tile. */
  at(tile) {
    return this.game.state[tile] === STATE.NONE ? this.byTile.get(tile) : undefined;
  }

  /** In kilometres. */
  distance(a, b) {
    return this.game.sphere.angleBetween(a, b) * EARTH;
  }
  nearest(tile) {
    return closest(this.cities.map((city) => ({ city, km: this.distance(city.tile, tile) })), ({ km }) => km);
  }
  /** The part of the world you are in. At sea: that of the closest city. */
  region(tile) {
    const { region } = this.game.wildlife.regionOf(tile);
    return region.land ? region.id : this.nearest(tile).city.region;
  }

  /** "Nairobi" or "450 km north of Nairobi" */
  where(tile) {
    const { city, km } = this.nearest(tile);
    if (km < IN_TOWN) return city.name;
    const [lat, lon] = this.game.sphere.latLon(tile), [lat0, lon0] = this.game.sphere.latLon(city.tile);
    const east = Math.sin(((lon - lon0) * Math.PI) / 180) * Math.cos((lat * Math.PI) / 180);
    const north = Math.sin(((lat - lat0) * Math.PI) / 180);
    const way = COMPASS[(Math.round(Math.atan2(east, north) / (Math.PI / 4)) + 8) % 8];
    return `${(Math.round(km / 50) * 50).toLocaleString('en-US')} km ${way} of ${city.name}`;
  }

  /** Partners without a story of their own, the largest first. */
  get partners() {
    const { partners, talks, tutorial } = this.game;
    const known = new Set([tutorial.home, ...talks.farmers.map((f) => f.tile)]);
    return [...partners.values()].filter((p) => !known.has(p.tile)).sort((a, b) => b.reach - a.reach);
  }
}

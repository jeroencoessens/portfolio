/**
 * The map: where the big cities are, what a place is called, and which places
 * you can travel to. Nothing on the planet is closed: every city is a stop from
 * the start, and every Partner you found becomes one.
 */
import { CITIES } from '../config/content.js';
import { STATE } from './states.js';

const EARTH = 6371; // km, the real radius
const IN_TOWN = 150; // km. Closer than this a place has the name of the city
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

/**
 * The city a new game suggests: one with the same clock as this device. For a clock that no city
 * lists it is the one where the sun stands about as high. Nothing leaves the device for this.
 * @param {string} zone such as "Africa/Nairobi" @param {number} minutes ahead of UTC
 */
export function cityFor(zone = Intl.DateTimeFormat().resolvedOptions().timeZone, minutes = -new Date().getTimezoneOffset()) {
  const all = Object.values(CITIES).flat();
  // "Indian/Mauritius": first look for Mauritius, then for anywhere in the Indian Ocean.
  const [listed] = (zone ?? '').split('/').reverse().map((word) => all.find((c) => c.clocks.includes(word))).filter(Boolean);
  const gap = (c) => Math.abs(((c.lon - minutes / 4 + 540) % 360) - 180);
  return listed ?? all.reduce((a, b) => (gap(b) < gap(a) ? b : a));
}

export class Atlas {
  /** @param {import('./game.js').Game} game @param {number} home the tile where the player begins */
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

  /** The closest wild land in this region. A city never takes the place of a farm, so the share of red land stays true. */
  #ground({ lat, lon }, region, taken) {
    const { game } = this;
    const at = game.sphere.tileAtLatLon(lat, lon);
    const free = (t) => game.isLand(t) && game.state[t] === STATE.NONE && !taken.has(t);
    return game.nearest(at, (t) => free(t) && game.wildlife.regionOf(t).region.id === region, 8) ?? game.nearest(at, free, 8) ?? at;
  }

  /** The city on this tile. In a game from before there were cities, you may have built something there. */
  at(tile) {
    return this.game.state[tile] === STATE.NONE ? this.byTile.get(tile) : undefined;
  }

  /** In kilometres, as on the real Earth. */
  distance(a, b) {
    return this.game.sphere.angleBetween(a, b) * EARTH;
  }
  nearest(tile) {
    return this.cities.map((city) => ({ city, km: this.distance(city.tile, tile) })).reduce((a, b) => (b.km < a.km ? b : a));
  }
  /** The part of the world you are in. At sea that is where the closest city is. */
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

  /** Your Partners, the largest first. Those who have a story of their own are in talks.js. */
  get partners() {
    const { partners, talks, tutorial } = this.game;
    return [...partners.values()].filter((p) => p.tile !== tutorial.home && !talks.farmers.some((f) => f.tile === p.tile)).sort((a, b) => b.reach - a.reach);
  }
}

/** What the tests share: how they check something, and a game to check it on. */
import { standardEconomy, UNITY_ECONOMY } from '../js/config/economy.js';
import { REGIONS } from '../js/config/regions.js';
import { Clock, HOUR } from '../js/sim/clock.js';
import { Game } from '../js/sim/game.js';
import { Hexasphere } from '../js/sim/planet/hexasphere.js';
import { mulberry32 } from '../js/sim/planet/rng.js';
import { STATE } from '../js/sim/planet/states.js';
import { generateWorld, KIND } from '../js/sim/planet/worldgen.js';

export function equal(actual, expected, what = 'value') {
  const a = JSON.stringify(actual), b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${what}: expected ${b}, got ${a}`);
}
export function near(actual, expected, tolerance, what) {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`${what}: expected ${expected} ±${tolerance}, got ${actual}`);
  }
}
export function ok(condition, what) {
  if (!condition) throw new Error(what);
}

/** The standard planet, a tile at sea, and the regions with land. */
export const sphere = new Hexasphere(90);
export const world = generateWorld(sphere, 4, UNITY_ECONOMY.world);
export const WATER = world.kind.indexOf(KIND.WATER);
export const LAND_REGIONS = REGIONS.filter((r) => r.land).map((r) => r.id).sort();

/** The numbers of Unity, and those of a new player. */
export const econ = () => structuredClone(UNITY_ECONOMY);
export const standard = () => structuredClone(standardEconomy);

/** A new game on that planet. `more` is what Game can take. */
export const begin = ({ e = econ(), ...more } = {}) => new Game({ sphere, world, econ: e, ...more });
/** The same after the tutorial, with the same luck every time. */
export function newGame({ skip = true, ...more } = {}) {
  const g = begin({ random: mulberry32(7), ...more });
  if (skip) g.tutorial.skip();
  return g;
}
/** A game with its own clock. `later(hours)` closes it and opens it again after that time. */
export function dailyGame(e = econ()) {
  let time = new Date(2026, 5, 1, 9).getTime();
  const clock = new Clock(() => time), g = newGame({ e, clock });
  g.resources.SIGNUPS = 10000;
  const later = (hours) => {
    time += hours * HOUR;
    for (let i = 0; i < 3; i++) g.update(0.5, { tile: g.tutorial.home, touching: [] });
  };
  later(0);
  return { g, clock, later };
}
/** What the browser keeps of a game, or of a walker. */
export const saved = (g) => JSON.parse(JSON.stringify(g.toSave()));
/** A game from what was kept. */
export const opened = (data, more) => begin(more).load(data);
/** The same game after closing the page. @param {object} [changes] to what was kept */
export const reopened = (g, changes) => opened({ ...saved(g), ...changes }, { e: g.econ, clock: g.clock });

/** Stand on a tile until `until` is true. Returns the seconds it took. */
export function stand(g, tile, until, limit = 600) {
  let t = 0;
  while (!until() && t < limit) {
    g.update(0.05, { tile });
    t += 0.05;
  }
  return t;
}
/** Free these tiles without paying for them. */
export const release = (g, ...tiles) => {
  for (const t of tiles) g.state[t] = STATE.READY;
  return g.farms.liberate(tiles, 'gift');
};
export const farmInReach = (g, hub = false) => {
  for (const p of g.partners.values()) {
    const t = g.sphere.within(p.tile, 12).find((m) =>
      g.state[m] === STATE.FARMED && (g.world.kind[m] === KIND.HUB) === hub && !g.farms.hits.has(m));
    if (t !== undefined) {
      g.reach[t] = Math.max(1, g.reach[t]);
      if (hub) g.advisorReach[t] = 1;
      return t;
    }
  }
  throw new Error('no farm found');
};

/** A freed tile in reach, where something can be built. */
export const freeSite = (g) => {
  const t = farmInReach(g);
  g.state[t] = STATE.FREED;
  return t;
};

/** Let a walker and its game run together, as js/app.js does. */
export function walk(g, w, seconds, input = { x: 0, y: 0 }) {
  for (let t = 0; t < seconds - 1e-9; t += 1 / 60) {
    w.update(1 / 60, input);
    g.update(1 / 60, { tile: w.tile, touching: w.touching(), auto: w.auto, moving: w.moving });
  }
}
/** Distance from the walker to the middle of a tile, in world units. */
export function gap(w, tile) {
  const middle = sphere.centerOf(tile);
  return Math.hypot(...w.up.map((n, i) => n - middle[i])) * sphere.radius;
}

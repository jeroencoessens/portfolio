/** Where everything stands beside the route. Distances are in units; `aside` is to the right of the route. */
import { BOARD } from '../config/economy.js';
import { LENGTH } from './bend.js';
import { alongOf, heading, lane } from './route.js';

/** A plot at a tile, looking at the route and a bit at who comes along. */
function beside(tile, aside, room, turn = 0.5) {
  const along = alongOf(tile);
  return { tile, along, aside, x: lane(along) + aside, room, turn: -heading(along) - Math.sign(aside) * turn };
}

/** The five places, in the order of PLACES. `from`: the side you look from, where the plain way is blocked. */
export const PLACE_SITES = [
  beside(2.5, 6.3, 4.4), // shelter
  { ...beside(7.7, -6.1, 4.2, 0.35), from: 0.8 }, // garden
  beside(12.9, 6.6, 4.4, 0.3), // pond
  beside(22.5, -5.9, 4.2), // clinic
  beside(30.4, 5.9, 4), // lookout
];
const SHED_SIDES = { 5: -6.9, 15: -6.7, 25: 6.7, 35: -6.7 };
export const SHED_SITES = Object.entries(SHED_SIDES).map(([tile, aside]) => beside(Number(tile) + 0.35, aside, 4.8, 0.7));
/** The neighbours, who look at the route from their gate. */
export const WATCH_SITES = BOARD.flatMap((kind, tile) =>
  kind === 'watch' ? [beside(tile + 0.2, tile === 28 ? -5.2 : 5.2, 2.8, 0.7)] : []);
export const PEN_SITE = beside(20, 0, 0);
/** You live left and right of the gate. */
export const HOME_SITE = beside(0, 0, 5);

/** A brook runs through the land, under a bridge in the route. On the left it comes from a lake. */
const BROOK = { at: 46, wide: 1.5 };
const brook = (x) => BROOK.at + 2.6 * Math.sin(x * 0.16 + 0.8) + 1.6 * Math.sin(x * 0.07);
/** [along, x, radius] */
const LAKES = [[49.5, -27, 9], [51.6, lane(51.6) + 6.6, 2.5], [118, -25, 10.5], [88, 31, 8]];
export const BRIDGE = { from: 42.6, to: 49.6 };

const around = (d) => Math.abs(((d + LENGTH * 1.5) % LENGTH) - LENGTH / 2);

/** How far a place is from the water, less than 0 in it. */
export function toWater(x, along) {
  let far = Math.abs(along - brook(x)) - BROOK.wide;
  for (const [at, side, radius] of LAKES) {
    const dz = around(along - at), dx = x - side;
    far = Math.min(far, Math.hypot(dx, dz) - radius * (1 + 0.14 * Math.sin(3 * Math.atan2(dx, dz) + at)));
  }
  return far;
}

const FLAT = [...PLACE_SITES, ...SHED_SITES, ...WATCH_SITES];
/** How far a place is from the nearest plot, less than 0 on it. */
export const toPlot = (x, along) =>
  FLAT.reduce((far, site) => Math.min(far, Math.hypot(x - site.x, around(along - site.along)) - site.room), Infinity);
export const toRoute = (x, along) => Math.abs(x - lane(along));

/** From which side the camera looks at a place. */
export const sideOf = (site) => site.from ?? site.turn * 0.55;
const VIEWS = PLACE_SITES.map((site) => ({ ...site, dx: Math.sin(sideOf(site)), da: -Math.cos(sideOf(site)) }));
/** How far a place is from what you look through then. Nothing tall should stand there. */
export const toView = (x, along) => VIEWS.reduce((far, { x: sx, along: sa, dx, da }) => {
  const ax = x - sx, aa = ((along - sa + LENGTH * 1.5) % LENGTH) - LENGTH / 2, t = Math.max(0, Math.min(16, ax * dx + aa * da));
  return Math.min(far, Math.hypot(ax - t * dx, aa - t * da));
}, Infinity);

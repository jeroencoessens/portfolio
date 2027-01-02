/** Where everything stands beside the route. Distances are in units; `aside` is to the right of the route. */
import { BOARD } from '../config/economy.js';
import { LOOKS } from '../config/planets.js';
import { HOMES } from '../sim/game.js';
import { wayAlong } from './bend.js';
import { alongOf, heading, lane } from './route.js';

/** A plot at a tile, looking at the route and a bit at who comes along. */
function beside(tile, aside, room, turn = 0.5) {
  const along = alongOf(tile);
  return { tile, along, aside, x: lane(along) + aside, room, turn: -heading(along) - Math.sign(aside) * turn };
}

/** A place at one of those, turned the same way: so far to the side, and in front of its middle. */
export function placeAt({ x, along, turn }, [aside, front]) {
  const c = Math.cos(turn), s = Math.sin(turn);
  return { x: x + aside * c + front * s, along: along + aside * s - front * c, turn };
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
/** You live left and right of the gate. */
export const HOME_SITE = beside(0, 0, 5);

/** A brook runs through the land, under a bridge in the route. On the left it comes from a lake. */
const BROOK = { at: 46, wide: 1.5 };
const brook = (x) => BROOK.at + 2.6 * Math.sin(x * 0.16 + 0.8) + 1.6 * Math.sin(x * 0.07);
/** [along, x, radius] */
const LAKES = [[49.5, -27, 9], [51.6, lane(51.6) + 6.6, 2.5], [118, -25, 10.5], [88, 31, 8]];
export const BRIDGE = { from: 42.6, to: 49.6 };

/**
 * In the sanctuary every family has a yard, left and right of the path in turn. There are as many as the rules have
 * homes, and the three of a planet lie together.
 */
const YARD_TILES = BOARD.length / HOMES;
export const YARDS = Array.from({ length: HOMES }, (_, i) => beside((i + 0.5) * YARD_TILES, i % 2 ? -6.9 : 6.9, 4.9, 0.42));
/** Every part of the sanctuary looks like one of the planets. This is the one for a home. */
export const partOf = (home) => Math.floor((home * LOOKS.length) / HOMES);
/** Who likes water has it in the yard: [to the side, in front, radius]. */
export const YARD_POOLS = new Map(Object.entries({ 5: [0.8, 1.5, 1.9], 11: [-0.7, 1.5, 1.9], 14: [-1.3, 1.1, 1.6], 15: [1.5, 0.8, 1.7], 17: [-1.6, 0.9, 1.5] })
  .map(([yard, [aside, front, radius]]) => [Number(yard), { ...placeAt(YARDS[yard], [aside, front]), radius }]));
/** Flowers stand around the yard, three for everyone who lives there: [degrees from the front, how far]. */
const BEDS = [-34, 34, -52, 52, -70, 70, -88, 88, -106, 106, -124, 124].map((angle) => (angle / 180) * Math.PI);
export const bedsOf = (yard) => BEDS.map((a) => placeAt(YARDS[yard], [Math.sin(a) * 3.55, 0.5 + Math.cos(a) * 3.3]));

export const toRoute = (x, along) => Math.abs(x - lane(along));
/** From which side the camera looks at a place. */
export const sideOf = (site) => site.from ?? site.turn * 0.55;

/** What the land of a planet has to know: where the water is, which plots stay flat, and what you look through. */
class Layout {
  /** @param {{plots:object[], views:object[], lakes:number[][], river?:{wide:number, at:(x:number) => number} | null, path:number, farmed?:boolean, open?:number}} o */
  constructor({ plots, views, lakes, river = null, path, farmed = false, open = 0 }) {
    this.plots = plots;
    this.lakes = lakes;
    this.river = river;
    this.path = path; // how wide it is, from the middle
    this.farmed = farmed; // there were fields before
    this.open = open; // so much wider is the view on a plot
    this.views = views.map((site) => ({ x: site.x, along: site.along, dx: Math.sin(sideOf(site)), da: -Math.cos(sideOf(site)) }));
  }

  /** How far a place is from the water, less than 0 in it. */
  toWater(x, along) {
    let far = this.river ? Math.abs(along - this.river.at(x)) - this.river.wide : Infinity;
    for (const [at, side, radius] of this.lakes) {
      const dz = Math.abs(wayAlong(at, along)), dx = x - side;
      far = Math.min(far, Math.hypot(dx, dz) - radius * (1 + 0.14 * Math.sin(3 * Math.atan2(dx, dz) + at)));
    }
    return far;
  }
  /** How far a place is from the nearest plot, less than 0 on it. */
  toPlot(x, along) {
    return this.plots.reduce((far, site) => Math.min(far, Math.hypot(x - site.x, wayAlong(site.along, along)) - site.room), Infinity);
  }
  /** How far a place is from what you look through when you look at a plot. Nothing tall should stand there. */
  toView(x, along) {
    return this.views.reduce((far, { x: sx, along: sa, dx, da }) => {
      const ax = x - sx, aa = wayAlong(sa, along), t = Math.max(0, Math.min(16, ax * dx + aa * da));
      return Math.min(far, Math.hypot(ax - t * dx, aa - t * da));
    }, Infinity) - this.open;
  }
}
export const ROUTE = new Layout({
  plots: [...PLACE_SITES, ...SHED_SITES, ...WATCH_SITES], views: PLACE_SITES, lakes: LAKES, river: { wide: BROOK.wide, at: brook }, path: 2.75, farmed: true,
});
export const SANCTUARY = new Layout({
  plots: YARDS, views: YARDS, path: 1.75, open: 1.2,
  lakes: [...[...YARD_POOLS.values()].map(({ x, along, radius }) => [along, x, radius]), [26, 29, 8], [66, -30, 9], [96, 32, 7], [118, -28, 8], [150, 30, 9]],
});

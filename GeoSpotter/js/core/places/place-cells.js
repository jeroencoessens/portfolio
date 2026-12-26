// Which parts of the world to ask the place servers for, and in what order (services/places/poi-service.js). The world is cut into
// fixed cells (POI.CELL_SIZE_DEG), so a street corner is always in the same one, and what was read once isn't asked for again.
// A cell's key is "row_column", counted from 0° north and east. Pure; port 1:1.

import { bboxAround, haversineM } from '../base/geo.js';

const rowAndColumn = (key) => key.split('_').map(Number);

/** The cell a position is in. */
export const cellAt = (lat, lng, cellDeg) => `${Math.floor(lat / cellDeg)}_${Math.floor(lng / cellDeg)}`;

/** How far its middle is. */
export function cellDistanceM(key, lat, lng, cellDeg) {
  const [row, column] = rowAndColumn(key);
  return haversineM(lat, lng, (row + 0.5) * cellDeg, (column + 0.5) * cellDeg);
}

/** Every cell in a rectangle, from the south-west. */
function cellsIn(south, west, north, east) {
  const keys = [];
  for (let row = south; row <= north; row++) for (let column = west; column <= east; column++) keys.push(`${row}_${column}`);
  return keys;
}

/** The cells within a distance of you (of the box around it). */
export function cellsAround(lat, lng, radiusM, cellDeg) {
  const box = bboxAround(lat, lng, radiusM);
  return cellsIn(...[box.south, box.west, box.north, box.east].map((deg) => Math.floor(deg / cellDeg)));
}

/**
 * What to ask for first of these cells: the nearest one, with the others of the fullest block of 2 × 2 it's in. A small question
 * fails less on a busy server, and what's around you comes first.
 */
export function nextCells(keys, lat, lng, cellDeg) {
  const cells = keys.map((key) => ({ key, at: rowAndColumn(key), d: cellDistanceM(key, lat, lng, cellDeg) }));
  const nearest = cells.reduce((a, b) => (b.d < a.d ? b : a));
  const blocks = [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([down, left]) => {
    const [row, column] = [nearest.at[0] + down, nearest.at[1] + left];
    return cells.filter(({ at }) => at[0] >= row && at[0] <= row + 1 && at[1] >= column && at[1] <= column + 1);
  });
  return blocks.reduce((a, b) => (b.length > a.length ? b : a)).map(({ key }) => key);
}

/** The rectangle some cells are in, as one question: all its cells, its box, and the circle around it. */
export function blockOf(keys, cellDeg) {
  const [rows, columns] = [0, 1].map((i) => keys.map((key) => rowAndColumn(key)[i]));
  const [south, west, north, east] = [Math.min(...rows), Math.min(...columns), Math.max(...rows), Math.max(...columns)];
  const box = { south: south * cellDeg, west: west * cellDeg, north: (north + 1) * cellDeg, east: (east + 1) * cellDeg };
  const [lat, lng] = [(box.south + box.north) / 2, (box.west + box.east) / 2];
  return { keys: cellsIn(south, west, north, east), box, lat, lng, radiusM: haversineM(lat, lng, box.north, box.east) };
}

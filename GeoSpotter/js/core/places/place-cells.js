// The fixed cells (POI.CELL_SIZE_DEG) in which places are asked for, so nothing is asked twice: which ones, and in what order.
// A cell's key is "row_column", counted from 0° north and east.

import { bboxAround, haversineM } from '../base/geo.js';

const rowAndColumn = (key) => key.split('_').map(Number);

export const cellAt = (lat, lng, cellDeg) => `${Math.floor(lat / cellDeg)}_${Math.floor(lng / cellDeg)}`;

/** To its middle. */
export function cellDistanceM(key, lat, lng, cellDeg) {
  const [row, column] = rowAndColumn(key);
  return haversineM(lat, lng, (row + 0.5) * cellDeg, (column + 0.5) * cellDeg);
}

/** From the south-west, row by row. */
function cellsIn(south, west, north, east) {
  const keys = [];
  for (let row = south; row <= north; row++) for (let column = west; column <= east; column++) keys.push(`${row}_${column}`);
  return keys;
}

/** Those of the box around the circle. */
export function cellsAround(lat, lng, radiusM, cellDeg) {
  const box = bboxAround(lat, lng, radiusM);
  return cellsIn(...[box.south, box.west, box.north, box.east].map((deg) => Math.floor(deg / cellDeg)));
}

/** What to ask for first: the nearest cell, with the others of the fullest 2 × 2 block it's in. */
export function nextCells(keys, lat, lng, cellDeg) {
  const cells = keys.map((key) => ({ key, at: rowAndColumn(key), d: cellDistanceM(key, lat, lng, cellDeg) }));
  const nearest = cells.reduce((a, b) => (b.d < a.d ? b : a));
  const blocks = [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([down, left]) => {
    const [row, column] = [nearest.at[0] + down, nearest.at[1] + left];
    return cells.filter(({ at }) => at[0] >= row && at[0] <= row + 1 && at[1] >= column && at[1] <= column + 1);
  });
  return blocks.reduce((a, b) => (b.length > a.length ? b : a)).map(({ key }) => key);
}

/** The rectangle these cells are in, as one question: all its cells, its box, and the circle around it. */
export function blockOf(keys, cellDeg) {
  const [rows, columns] = [0, 1].map((i) => keys.map((key) => rowAndColumn(key)[i]));
  const [south, west, north, east] = [Math.min(...rows), Math.min(...columns), Math.max(...rows), Math.max(...columns)];
  const box = { south: south * cellDeg, west: west * cellDeg, north: (north + 1) * cellDeg, east: (east + 1) * cellDeg };
  const [lat, lng] = [(box.south + box.north) / 2, (box.west + box.east) / 2];
  return { keys: cellsIn(south, west, north, east), box, lat, lng, radiusM: haversineM(lat, lng, box.north, box.east) };
}

/**
 * The hexagon planet: a subdivided icosahedron with the tile numbers of the Unity version.
 *
 * Right-handed coordinates, so x is mirrored compared to Unity. Positions are unit vectors.
 */

/** World units between two tile centres. */
const TILE_SIZE = 4.015;

const PHI = Math.fround(1.61803399);
const CORNERS = [
  [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0],
  [0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI],
  [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1],
];
const FACES = [
  [0, 1, 4], [1, 9, 4], [4, 9, 5], [5, 9, 3], [2, 3, 7], [3, 2, 5], [7, 10, 2], [0, 8, 10], [0, 4, 8], [8, 2, 10],
  [8, 4, 5], [8, 5, 2], [1, 0, 6], [11, 1, 6], [3, 9, 11], [6, 10, 7], [3, 11, 7], [11, 6, 7], [6, 0, 10], [9, 1, 11],
];

/** Cuts every face into n rows of triangles.
 * @returns the points on the flat icosahedron in Unity coordinates, and which ones touch, six per point */
function subdivide(n, count) {
  const grid = new Float32Array(count * 3);
  let used = 0;
  const add = (x, y, z) => {
    grid[used * 3] = x;
    grid[used * 3 + 1] = y;
    grid[used * 3 + 2] = z;
    return used++;
  };
  for (const c of CORNERS) add(...c);

  // Points between two points, reusing the shared ones along icosahedron edges.
  const edges = new Map();
  const between = (a, b, steps) => {
    const out = [a];
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const at = (k) => grid[a * 3 + k] + (grid[b * 3 + k] - grid[a * 3 + k]) * t;
      out.push(add(at(0), at(1), at(2)));
    }
    if (steps > 0) out.push(b);
    return out;
  };
  const edge = (a, b) => {
    const forward = edges.get(a * 12 + b);
    if (forward) return forward;
    const reverse = edges.get(b * 12 + a);
    const line = reverse ? [...reverse].reverse() : between(a, b, n);
    edges.set(a * 12 + b, line);
    return line;
  };

  const near = new Int32Array(count * 6).fill(-1);
  const link = (a, b) => {
    for (let k = a * 6; k < a * 6 + 6; k++) {
      if (near[k] === b) return;
      if (near[k] === -1) {
        near[k] = b;
        return;
      }
    }
  };
  const triangle = (a, b, c) => {
    link(a, b); link(a, c); link(b, a); link(b, c); link(c, a); link(c, b);
  };
  for (const [c0, c1, c2] of FACES) {
    const left = edge(c0, c1);
    const right = edge(c0, c2);
    let prev;
    let row = [c0];
    for (let i = 1; i <= n; i++) {
      prev = row;
      row = i === n ? edge(c1, c2) : between(left[i], right[i], i);
      triangle(prev[0], row[0], row[1]);
      for (let j = 1; j < i; j++) {
        triangle(prev[j], row[j], row[j + 1]);
        triangle(prev[j - 1], prev[j], row[j]);
      }
    }
  }
  return { grid, near };
}

export class Hexasphere {
  /** @param {number} divisions 90 gives 81,002 tiles */
  constructor(divisions) {
    this.divisions = divisions;
    const count = this.count = 10 * divisions ** 2 + 2;
    const { grid, near } = subdivide(divisions, count);

    /** Tile centres as unit vectors, xyz per tile. */
    this.centers = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const x = grid[i * 3], y = grid[i * 3 + 1], z = grid[i * 3 + 2];
      const len = Math.hypot(x, y, z);
      this.centers[i * 3] = -x / len;
      this.centers[i * 3 + 1] = y / len;
      this.centers[i * 3 + 2] = z / len;
    }
    /** Neighbour tile numbers, six per tile, counter-clockwise. Pentagons have -1 in the last slot. */
    this.neighbours = near;
    this.#sortNeighbours();
    this.#buildVertices(grid);
    this.stamps = new Int32Array(count);
    this.stamp = 0;
    /** Typical distance between two neighbouring tile centres, in radians. */
    this.spacing = Math.sqrt((4 * Math.PI) / count / (Math.sqrt(3) / 2));
    /** Planet radius in world units. */
    this.radius = TILE_SIZE / this.spacing;
  }

  #sortNeighbours() {
    const { centers: c, neighbours: near, count } = this;
    const angle = new Float64Array(6);
    for (let i = 0; i < count; i++) {
      const o = i * 3, k0 = i * 6;
      const ux = c[o], uy = c[o + 1], uz = c[o + 2];
      const size = near[k0 + 5] === -1 ? 5 : 6;
      // Tangent axes: a points at the first neighbour, b = up x a.
      const f = near[k0] * 3;
      let ax = c[f] - ux, ay = c[f + 1] - uy, az = c[f + 2] - uz;
      const d = ax * ux + ay * uy + az * uz;
      ax -= d * ux; ay -= d * uy; az -= d * uz;
      const bx = uy * az - uz * ay, by = uz * ax - ux * az, bz = ux * ay - uy * ax;
      for (let k = 0; k < size; k++) {
        const m = near[k0 + k] * 3;
        const t = Math.atan2(c[m] * bx + c[m + 1] * by + c[m + 2] * bz, c[m] * ax + c[m + 1] * ay + c[m + 2] * az);
        angle[k] = k === 0 ? 0 : t < 0 ? t + 2 * Math.PI : t;
      }
      for (let a = 1; a < size; a++) {
        const t = angle[a], v = near[k0 + a];
        let b = a - 1;
        for (; b >= 0 && angle[b] > t; b--) {
          angle[b + 1] = angle[b];
          near[k0 + b + 1] = near[k0 + b];
        }
        angle[b + 1] = t;
        near[k0 + b + 1] = v;
      }
    }
  }

  /** Corner k of a tile sits between neighbours k and k + 1. */
  #buildVertices(grid) {
    const { neighbours: near, count } = this;
    const v = (this.vertices = new Float32Array(count * 18));
    for (let i = 0; i < count; i++) {
      const size = this.sides(i);
      for (let k = 0; k < size; k++) {
        const a = near[i * 6 + k] * 3, b = near[i * 6 + ((k + 1) % size)] * 3, o = i * 3;
        const x = grid[o] + grid[a] + grid[b];
        const y = grid[o + 1] + grid[a + 1] + grid[b + 1];
        const z = grid[o + 2] + grid[a + 2] + grid[b + 2];
        const len = Math.hypot(x, y, z);
        const at = i * 18 + k * 3;
        v[at] = -x / len;
        v[at + 1] = y / len;
        v[at + 2] = z / len;
      }
    }
  }

  sides(i) {
    return this.neighbours[i * 6 + 5] === -1 ? 5 : 6;
  }

  /** @returns {number[]} unit vector */
  centerOf(i) {
    return [this.centers[i * 3], this.centers[i * 3 + 1], this.centers[i * 3 + 2]];
  }
  /** @returns {number[]} unit vector */
  cornerOf(i, k) {
    const at = i * 18 + k * 3;
    return [this.vertices[at], this.vertices[at + 1], this.vertices[at + 2]];
  }

  /** @returns {number[]} */
  neighboursOf(i) {
    return Array.from(this.neighbours.subarray(i * 6, i * 6 + this.sides(i)));
  }

  /** Tiles at most `steps` away, nearest rings first, without the tile itself. */
  within(tile, steps) {
    const { neighbours: near, stamps } = this;
    const mark = ++this.stamp;
    stamps[tile] = mark;
    const out = [];
    let ring = [tile];
    for (let s = 0; s < steps; s++) {
      const next = [];
      for (const t of ring) {
        for (let k = t * 6; k < t * 6 + 6; k++) {
          const m = near[k];
          if (m < 0 || stamps[m] === mark) continue;
          stamps[m] = mark;
          next.push(m);
        }
      }
      for (const t of next) out.push(t);
      ring = next;
    }
    return out;
  }

  /**
   * The tile at a point and its neighbours, nearest first.
   * @returns {{tile:number, distance:number}[]} distance 1 is the edge of a tile
   */
  around(x, y, z, tile) {
    const { centers: c } = this;
    return [tile, ...this.neighboursOf(tile)]
      .map((t) => ({
        tile: t,
        distance: (2 * Math.hypot(x - c[t * 3], y - c[t * 3 + 1], z - c[t * 3 + 2])) / this.spacing,
      }))
      .sort((a, b) => a.distance - b.distance);
  }

  /** Nearest tile to a direction, searching from `from`. */
  tileAt(x, y, z, from = 0) {
    const { centers: c, neighbours: near } = this;
    let best = from;
    let dot = c[best * 3] * x + c[best * 3 + 1] * y + c[best * 3 + 2] * z;
    for (;;) {
      let next = best;
      for (let k = best * 6; k < best * 6 + 6; k++) {
        const m = near[k];
        if (m < 0) continue;
        const d = c[m * 3] * x + c[m * 3 + 1] * y + c[m * 3 + 2] * z;
        if (d > dot) {
          dot = d;
          next = m;
        }
      }
      if (next === best) return best;
      best = next;
    }
  }

  tileAtLatLon(lat, lon) {
    return this.tileAt(...latLonToUnit(lat, lon));
  }

  latLon(i) {
    const c = this.centers;
    return [(Math.asin(c[i * 3 + 1]) * 180) / Math.PI, (Math.atan2(c[i * 3], c[i * 3 + 2]) * 180) / Math.PI];
  }

  /** Angle between two tile centres, in radians. */
  angleBetween(a, b) {
    const c = this.centers;
    const d = c[a * 3] * c[b * 3] + c[a * 3 + 1] * c[b * 3 + 1] + c[a * 3 + 2] * c[b * 3 + 2];
    return Math.acos(Math.min(1, Math.max(-1, d)));
  }
  /** The same in steps from tile to tile. */
  steps(a, b) {
    return this.angleBetween(a, b) / this.spacing;
  }
}

export function latLonToUnit(lat, lon) {
  const a = (lat * Math.PI) / 180, o = (lon * Math.PI) / 180;
  return [Math.sin(o) * Math.cos(a), Math.sin(a), Math.cos(o) * Math.cos(a)];
}

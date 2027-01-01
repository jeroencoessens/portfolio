/** Pictograms in wood: the same ones as on the buttons. */
import * as THREE from 'three';

/** A line of M, L, C and Z on a grid of 24, as a path of so many units wide. */
function trace(line, size, path) {
  const s = size / 24, at = (x, y) => [(x - 12) * s, (12 - y) * s];
  for (const [, command, numbers] of line.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = numbers.trim().split(/[\s,]+/).filter(Boolean).map(Number), points = [];
    for (let i = 0; i < n.length; i += 2) points.push(...at(n[i], n[i + 1]));
    if (command === 'M') path.moveTo(...points);
    else if (command === 'L') path.lineTo(...points);
    else if (command === 'C') path.bezierCurveTo(...points);
  }
  return path;
}

/** @param {string[]} icon from config/icons.js @returns {THREE.Shape[]} */
export function signShapes(icon, size) {
  return icon.map((lines) => {
    const [outside, ...holes] = lines.split(/(?=M)/);
    const shape = trace(outside, size, new THREE.Shape());
    shape.holes = holes.map((hole) => trace(hole, size, new THREE.Path()));
    return shape;
  });
}

// The sticker on a frame that's new to you, on the light table: a golden flower with a word on it. On a page: sticker() in ui/film/film.js.

import * as THREE from 'three';
import { COLORS, FONT, STICKER, WEIGHTS } from '../../data/screens/theme.js';
import { paper } from '../base/paper.js';

const GRID = 28; // the flower's own 24, and room for its side and its shadow
const PX = 9; // per unit of it
const WIDE = 0.4; // when a frame is 1 wide
const made = {}; // one drawing for each word

const draw = (word) => (g) => {
  const flower = new Path2D(STICKER);
  g.translate(2, 1);
  Object.assign(g, { shadowColor: '#00000066', shadowBlur: PX, shadowOffsetY: PX / 2, fillStyle: COLORS.goEdge });
  g.translate(0, 1.1);
  g.fill(flower);
  g.shadowColor = 'transparent';
  g.translate(0, -1.1);
  g.fillStyle = COLORS.go;
  g.fill(flower);
  Object.assign(g, { fillStyle: COLORS.ink, font: `${WEIGHTS.bold} 8.4px "${FONT.family}"`, textAlign: 'center', textBaseline: 'middle' });
  g.fillText(word, 12, 12.4, 18);
};

/** Lies on a frame's top right corner. */
export function sticker(word) {
  made[word] ??= new THREE.CanvasTexture(paper(GRID, GRID, draw(word), PX));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, WIDE), new THREE.MeshBasicMaterial({ map: made[word], transparent: true, depthTest: false }));
  mesh.position.set(0.41, 0.55, 0.02);
  mesh.rotation.z = -0.2;
  return mesh;
}

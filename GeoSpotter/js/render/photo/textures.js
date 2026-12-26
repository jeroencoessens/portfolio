// Small pictures drawn once on a canvas, as textures for the photo scene.

import * as THREE from 'three';
import { paper } from '../base/paper.js';

/** @param {(g:CanvasRenderingContext2D) => void} draw */
export const canvasTexture = (w, h, draw) => Object.assign(new THREE.CanvasTexture(paper(w, h, draw)), { colorSpace: THREE.SRGBColorSpace });

/** Paint a round, soft blob; stops = [[0…1 from its middle, css colour], …]. */
export function blob(g, x, y, r, stops) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** One soft blob filling the picture: a shadow, the sun's glow, the moon. */
export const blobTexture = (stops) => canvasTexture(128, 128, (g) => blob(g, 64, 64, 64, stops));

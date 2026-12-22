// Small pictures drawn once on a canvas, as textures for the photo scene.

import * as THREE from 'three';

/** @param {(g:CanvasRenderingContext2D, w:number, h:number) => void} draw */
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Paint a round, soft blob; stops = [[0…1 from its middle, css colour], …]. */
export function blob(g, x, y, r, stops) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, color] of stops) grad.addColorStop(at, color);
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** One soft blob filling the picture: a shadow, the sun's glow, the moon. */
export const blobTexture = (stops) => canvasTexture(128, 128, (g, w) => blob(g, w / 2, w / 2, w / 2, stops));

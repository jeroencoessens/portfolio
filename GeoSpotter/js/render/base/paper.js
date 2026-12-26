// Drawing on a canvas: what film, the photo scene and whatever flies to your bag have in common.

/** A canvas with something drawn on it, once. px: pixels per unit. */
export function paper(w, h, draw, px = 1) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w * px, height: h * px });
  const g = canvas.getContext('2d');
  g.scale(px, px);
  draw(g);
  return canvas;
}

export function poly(g, colour, points) {
  g.fillStyle = colour;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.fill();
}

export function disc(g, colour, x, y, r, ry = r) {
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  g.fill();
}

/** A box with round corners. */
export function box(g, colour, x, y, w, h, r = 0) {
  g.fillStyle = colour;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

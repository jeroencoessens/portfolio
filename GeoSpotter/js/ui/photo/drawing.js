// The circle you draw round the animal: a line of chalk behind your finger, which takes the colour of how round it is so far; as it closes it jumps into the perfect
// circle it was nearest to. And the hand that shows how it's done, for who never did it (core/photo/hints.js). How round it is: core/photo/circle.js.
// It only draws, on the paper of overlay.js.

import { CONFIG } from '../../config.js';
import { mixHex } from '../../core/base/colour.js';
import { TAU, along, clamp } from '../../core/base/maths.js';
import { smoothingFactor } from '../../core/base/geo.js';
import { drawIcon } from '../../data/screens/icons.js';
import { COLORS, CRAYONS } from '../../data/screens/theme.js';

const { CIRCLE, RING } = CONFIG.SNAP;
const WIDTH = 11; // px, with ink on both sides of it…
const EDGE = 3;
const FATTER = 0.9; // …and so much thicker for a moment, as it closes
const JUDGED = 0.2; // so far round you can tell how round it is: until then it's just chalk
const QUICK = 13; // how fast it comes, goes and changes colour (per second)…
const JUMP = 15; // …and takes its shape
const LANDS = (RING.FROM - 1) / (RING.FROM - RING.TO); // this far into a beat the ring is on the line
const HAND = { SIZE: 62, TIP: [10, 2.3] }; // …and where its fingertip is, on its grid of 24

/** The colour of a chance, or of how round something is. hues: [[at, crayon], …] */
export function crayonAt(hues, x) {
  const { from, to, share } = along(hues, x);
  return mixHex(CRAYONS[from].bright, CRAYONS[to].bright, share);
}

export class Drawing {
  /** A finger draws. @param {import('../../core/photo/circle.js').Stroke} stroke  it grows as the finger goes */
  begin(stroke) {
    Object.assign(this, { stroke, closed: false, gone: false, seen: 0, round: 1, tint: 0, jump: 0 });
  }

  /** It's a circle, and the photo is taken. */
  close() {
    this.closed = true;
  }

  /** The finger lifted, and it was no circle: the line fades. */
  end() {
    this.gone = true;
  }

  /** @param {CanvasRenderingContext2D} g  @param {number} side  the narrow side of the screen, px */
  draw(g, side, dt) {
    const { stroke } = this;
    if (!stroke) return;
    const quick = smoothingFactor(QUICK, dt);
    const { fit, points } = stroke;
    this.seen += ((this.gone ? 0 : 1) - this.seen) * quick;
    if (this.gone && this.seen < 0.02) this.stroke = null;
    const judged = stroke.share > JUDGED;
    this.tint += ((judged ? 1 : 0) - this.tint) * quick;
    if (judged) this.round += (stroke.round - this.round) * quick;
    if (this.closed) this.jump += (1 - this.jump) * smoothingFactor(JUMP, dt);

    const path = new Path2D();
    for (const { x, y } of points) {
      const { x: cx, y: cy, r } = this.jump ? fit : { x: 0, y: 0 };
      const times = this.jump ? 1 + this.jump * (r / Math.hypot(x - cx, y - cy) - 1) : 1;
      path.lineTo((cx + (x - cx) * times) * side, (cy + (y - cy) * times) * side);
    }
    this.#line(g, path, WIDTH * (1 + FATTER * Math.sin(Math.PI * this.jump)), mixHex(COLORS.paper, crayonAt(CIRCLE.HUES, this.round), this.tint), this.seen);
  }

  /** How it's done: a hand goes round the animal while the ring comes in, and is back where it started as the ring lands. phase: of the beat, 0…1 */
  show(g, { x, y }, radius, phase) {
    const share = Math.min(1, phase / LANDS);
    const seen = clamp(share / 0.12) * clamp((1 - phase) / 0.2);
    const top = -TAU / 4;
    const path = new Path2D();
    path.arc(x, y, radius, top, top + share * TAU);
    this.#line(g, path, WIDTH, crayonAt(CIRCLE.HUES, 1), seen);
    const scale = HAND.SIZE / 24;
    const at = [x + radius * Math.cos(top + share * TAU) - HAND.TIP[0] * scale, y + radius * Math.sin(top + share * TAU) - HAND.TIP[1] * scale];
    g.globalAlpha = seen;
    drawIcon(g, 'ui:hand', ...at, HAND.SIZE, COLORS.ink, 2.2, COLORS.paper);
  }

  #line(g, path, width, colour, seen) {
    g.globalAlpha = seen;
    g.lineCap = g.lineJoin = 'round';
    for (const [w, strokeStyle] of [[width + 2 * EDGE, COLORS.ink], [width, colour]]) {
      Object.assign(g, { lineWidth: w, strokeStyle });
      g.stroke(path);
    }
  }
}

// Zooming with one finger: tap, tap again and hold, then slide down to come closer or up to go further. A double tap is one step closer.
// y goes down the screen, t is in ms.

export class TapZoom {
  /** @param {{MS:number, APART_PX:number, SLIDE_PX:number, LEVEL_PX:number, STEP:number}} rules  CONFIG.CAMERA.TAP_ZOOM */
  constructor(rules) {
    this.rules = rules;
    this.cancel();
  }

  /** A second finger came down, or the touch was taken away. */
  cancel() {
    this.last = null; // the first tap: {x, y, t}
    this.hold = null; // the finger of the second: {y, t, slides}
  }

  /** That was a tap: the next touch may be the second one. */
  tapped(x, y, t) {
    this.last = { x, y, t };
  }

  /** Is this the second tap? Then the rest of this touch only zooms. */
  down(x, y, t) {
    const { last, rules } = this;
    this.cancel();
    if (!last || t - last.t > rules.MS || Math.hypot(x - last.x, y - last.y) > rules.APART_PX) return false;
    this.hold = { y, t, slides: false };
    return true;
  }

  /** @returns {number} zoom levels closer since the last time; below 0: further */
  move(y) {
    const { hold, rules } = this;
    if (!hold || (!hold.slides && Math.abs(y - hold.y) < rules.SLIDE_PX)) return 0;
    const levels = hold.slides ? (y - hold.y) / rules.LEVEL_PX : 0; // from where it began to slide, so it doesn't jump
    Object.assign(hold, { y, slides: true });
    return levels;
  }

  /** @returns {number} the step of a double tap; 0 after a slide or a long press */
  up(t) {
    const { hold, rules } = this;
    this.cancel();
    return hold && !hold.slides && t - hold.t <= rules.MS ? rules.STEP : 0;
  }
}

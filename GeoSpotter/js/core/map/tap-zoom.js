// Zooming with one finger, as in Google Maps and Pokémon GO: tap, tap again and hold, then slide down to come closer, or up to see
// further. A double tap that doesn't slide comes one step closer. This only follows that finger; turning the map and tapping something
// are for whoever asks (render/map/map-view.js). y goes down the screen, t is in ms. Pure; port 1:1.

export class TapZoom {
  /** @param {{MS:number, APART_PX:number, SLIDE_PX:number, LEVEL_PX:number, STEP:number}} rules  CONFIG.CAMERA.TAP_ZOOM */
  constructor(rules) {
    this.rules = rules;
    this.cancel();
  }

  /** It isn't about zooming: a second finger came down, or the touch was taken away. */
  cancel() {
    this.last = null; // the first tap: {x, y, t}
    this.hold = null; // the finger of the second one: {y, t, slides}
  }

  /** Somebody tapped the map: the next touch may be the second one. */
  tapped(x, y, t) {
    this.last = { x, y, t };
  }

  /** A finger comes down. Is it the second tap, soon and close enough? Then the rest of this touch only zooms. */
  down(x, y, t) {
    const { last, rules } = this;
    this.cancel();
    if (!last || t - last.t > rules.MS || Math.hypot(x - last.x, y - last.y) > rules.APART_PX) return false;
    this.hold = { y, t, slides: false };
    return true;
  }

  /** It slides: how many zoom levels closer (or further, below 0) since the last time. */
  move(y) {
    const { hold, rules } = this;
    if (!hold || (!hold.slides && Math.abs(y - hold.y) < rules.SLIDE_PX)) return 0;
    const levels = hold.slides ? (y - hold.y) / rules.LEVEL_PX : 0; // it starts from where it began to slide, without a jump
    Object.assign(hold, { y, slides: true });
    return levels;
  }

  /** It's lifted: the step of a double tap, or 0 after a slide, or when it only rested there. */
  up(t) {
    const { hold, rules } = this;
    this.cancel();
    return hold && !hold.slides && t - hold.t <= rules.MS ? rules.STEP : 0;
  }
}

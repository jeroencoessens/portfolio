/** Short vibrations, on a phone that can. */
const TAP = 8; // milliseconds
/** Event -> how long, or [on, off, on …]. */
const PATTERNS = {
  ready: 14, photo: 14, goal: 20, answered: 14, request: [14, 40, 24], freed: [14, 40, 24], guardian: [18, 40, 30],
  improved: [14, 40, 24], unlocked: [14, 40, 24], lesson: 14, roll: [14, 40, 24], rollfull: [14, 40, 24],
  level: [18, 40, 18, 40, 34], levelup: [18, 40, 18, 40, 34], law: [18, 40, 18, 40, 34],
  daydone: [18, 40, 18, 40, 18, 40, 40],
};

/** No iPhone does this from a web page. */
export const canVibrate = () => typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches;

export class Haptics {
  constructor() {
    this.on = true;
  }

  attach(game) {
    for (const [type, pattern] of Object.entries(PATTERNS)) {
      game.on(type, ({ quiet }) => quiet || this.#vibrate(pattern));
    }
  }

  tap() {
    this.#vibrate(TAP);
  }
  #vibrate(pattern) {
    if (this.on && canVibrate()) navigator.vibrate(pattern);
  }
}

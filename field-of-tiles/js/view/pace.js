/**
 * Keeps the game smooth on slow devices by taking steps, such as fewer pixels.
 *
 * A step that does not help is undone: then the graphics are not what slows the
 * game down. A battery saver or a hidden window also limits the frame rate.
 */
const WINDOW = 120; // frames per measurement
const SLOW = 24; // milliseconds per frame, about 40 frames per second
const REST = 20; // measurements to wait after a step that did not help

export class Pace {
  /** @param {{apply:()=>void, undo:()=>void}[]} steps in the order to try them */
  constructor(steps) {
    this.steps = steps;
    this.restart();
  }

  /** Forget everything, for example when the player picks other graphics settings. */
  restart() {
    this.taken = 0;
    this.before = null;
    this.rest = 0;
    this.sum = this.frames = 0;
  }

  /** @param {number} ms time since the previous frame */
  add(ms) {
    if (ms > 250) return; // the page was asleep
    this.sum += ms;
    if (++this.frames < WINDOW) return;
    const average = this.sum / this.frames;
    this.sum = this.frames = 0;
    if (this.rest > 0) this.rest--;
    else if (this.before !== null && average > this.before * 0.85) {
      this.steps[--this.taken].undo();
      this.before = null;
      this.rest = REST;
    } else if (average > SLOW && this.taken < this.steps.length) {
      this.before = average;
      this.steps[this.taken++].apply();
    } else this.before = null;
  }
}

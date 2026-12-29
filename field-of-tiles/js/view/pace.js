/** Keeps the game smooth on slow devices, one step at a time. A step that does not help is undone. */
const WINDOW = 120; // frames per measurement
const SLOW = 24; // milliseconds per frame
const REST = 20; // measurements to wait after a step that did not help

export class Pace {
  /** @param {{apply:()=>void, undo:()=>void}[]} steps in the order to try */
  constructor(steps) {
    this.steps = steps;
    this.restart();
  }

  /** Start over, for other graphics settings. */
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

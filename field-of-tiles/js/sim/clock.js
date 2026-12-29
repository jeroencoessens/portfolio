/** Real time, which also runs while the game is closed. */
export const HOUR = 3_600_000; // milliseconds

export class Clock {
  /** @param {() => number} [real] milliseconds */
  constructor(real = Date.now) {
    this.real = real;
    this.ahead = 0; // milliseconds skipped with the test tools
  }

  now() {
    return this.real() + this.ahead;
  }

  skip(hours) {
    this.ahead += hours * HOUR;
  }
}

/** The day a moment belongs to. A day starts at `hour` in the morning. */
export const dayOf = (time, hour = 0) => new Date(time - hour * HOUR).toDateString();

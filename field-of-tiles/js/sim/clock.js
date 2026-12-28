/**
 * Real time, for everything that goes on while the game is closed. The Economy
 * Lab can move it forward, so nobody has to wait until tomorrow to try something.
 */
export const HOUR = 3_600_000; // milliseconds

export class Clock {
  /** @param {() => number} [real] the time in milliseconds */
  constructor(real = Date.now) {
    this.real = real;
    this.ahead = 0; // milliseconds skipped with the test tools, kept in the save
  }

  now() {
    return this.real() + this.ahead;
  }

  skip(hours) {
    this.ahead += hours * HOUR;
  }
}

/** The day a moment belongs to. It starts at `hour` in the morning, so a late evening is still today. */
export const dayOf = (time, hour = 0) => new Date(time - hour * HOUR).toDateString();

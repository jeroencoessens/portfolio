/** Everything that moves for a while. It runs on the time of the world, so it can also go faster. */
const calmly = (t) => t * t * (3 - 2 * t);
export const EASE = {
  plain: (t) => t,
  calm: calmly,
  out: (t) => 1 - (1 - t) ** 3,
  in: (t) => t ** 2.4,
  back: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, // a bit too far, and back
};

export class Motions {
  constructor() {
    this.list = new Set();
  }

  /**
   * @param {number} seconds
   * @param {(t:number) => void} draw gets 0 to 1
   * @param {(t:number) => number} [ease]
   * @returns {Promise<void>} when it is there
   */
  run(seconds, draw, ease = EASE.plain) {
    draw(ease(0));
    return new Promise((done) => this.list.add({ t: 0, seconds, draw, ease, done }));
  }
  wait(seconds) {
    return this.run(seconds, () => {});
  }

  update(dt) {
    for (const motion of [...this.list]) {
      motion.t += dt / Math.max(0.001, motion.seconds);
      const t = Math.min(1, motion.t);
      motion.draw(motion.ease(t));
      if (t < 1) continue;
      this.list.delete(motion);
      motion.done();
    }
  }
  /** Everything is there at once. */
  finish() {
    for (let i = 0; i < 50 && this.list.size; i++) this.update(1000);
  }
}

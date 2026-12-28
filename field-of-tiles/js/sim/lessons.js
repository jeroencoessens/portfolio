/**
 * What the regions teach each other. Every region has something that already
 * works. Talk with a farmer there, and from then on it works on the whole planet.
 *
 * The texts are in content.js and the numbers in economy.js. The rules ask for a
 * number with value() at the moment they need it, so the economy itself never changes.
 */
import { LESSONS } from '../config/content.js';
import { fill } from '../config/economy.js';

/** Buildings that bring in more, and the region that teaches it. */
const BETTER = { FOREST: 'centralamerica', RESERVE: 'oceania', TOWNSHIP: 'mena' };

export class Lessons {
  constructor(game) {
    this.game = game;
    this.known = new Set(); // ids of the regions you learned from
  }

  /** The number of this lesson, or 0 as long as you do not know it. */
  value(region) {
    return this.known.has(region) ? this.game.econ.lessons[region] : 0;
  }
  /** How much more a building of this type brings in: 1 is the normal income. */
  income(type) {
    return 1 + this.value(BETTER[type]);
  }
  /** What it does, in one sentence with the number of now. */
  text(region) {
    return fill(LESSONS[region].text, this.game.econ);
  }

  /** @returns {string|null} the region, when you did not know this yet */
  learn(region) {
    if (!(region in LESSONS) || this.known.has(region)) return null;
    this.known.add(region);
    return region;
  }

  toSave() {
    return [...this.known];
  }
  /** Talks.load() adds the farmers you met, so a planet from before the lessons gets them too. */
  load(data) {
    this.known.clear();
    for (const region of Array.isArray(data) ? data : []) this.learn(region);
  }
}

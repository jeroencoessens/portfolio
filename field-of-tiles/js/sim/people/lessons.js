/**
 * What regions teach each other: an advantage that works on the whole planet once you know it.
 * Texts are in config/regions.js, numbers in economy.js.
 */
import { LESSONS } from '../../config/regions.js';
import { fill } from '../../config/economy.js';
import { list } from '../save.js';

/** Buildings that earn more, and the region that teaches it. */
const BETTER = { FOREST: 'centralamerica', RESERVE: 'oceania', TOWNSHIP: 'mena' };

export class Lessons {
  constructor(game) {
    this.game = game;
    this.known = new Set(); // ids of regions
  }

  /** The number of this lesson, or 0 while you do not know it. */
  value(region) {
    return this.known.has(region) ? this.game.econ.lessons[region] : 0;
  }
  /** Income factor for a building type. */
  income(type) {
    return 1 + this.value(BETTER[type]);
  }
  /** One sentence with the current number. */
  text(region) {
    return fill(LESSONS[region].text, this.game.econ);
  }

  /** @returns {string|null} the region, if this was new */
  learn(region) {
    if (!(region in LESSONS) || this.known.has(region)) return null;
    this.known.add(region);
    return region;
  }

  toSave() {
    return [...this.known];
  }
  load(data) {
    this.known.clear();
    for (const region of list(data)) this.learn(region);
  }
}

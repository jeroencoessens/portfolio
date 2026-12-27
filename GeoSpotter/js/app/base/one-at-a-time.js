// One thing at a time: what you do is ignored while something else is open or going on, and what walking, care and stamps have to tell
// waits its turn. Only the show waits: pay before you call later().

import { flight, overlayOpen } from '../app.js';
import { wait } from '../../ui/base/motion.js';

let busy = false;
let shows = 0; // still to come, or going on
let queue = Promise.resolve();

/** Is nothing going on, open or in the air, and nothing left to show? */
export const allQuiet = () => !busy && !shows && !overlayOpen() && !flight.busy;

/** Do this now, unless you're doing something already. */
export async function exclusive(fn) {
  if (busy || overlayOpen()) return;
  busy = true;
  flight.land(); // what the last one paid
  try {
    await fn();
  } finally {
    busy = false;
  }
}

/** Show this once all is quiet, after what was queued before it. fn may return a promise: the next one waits for it. */
export function later(fn) {
  shows++;
  queue = queue
    .then(async () => {
      while (busy || overlayOpen() || !flight.quiet) await wait(150);
      await fn();
    })
    .catch((err) => console.error('[feedback]', err))
    .finally(() => shows--);
}

// One thing at a time. What you do (a photo, a visit, a card you open) is ignored while something else is open or going on. What walking,
// care and stamps have to tell comes in bursts (a km can bring a signpost, a heart and a weekly goal at once): it waits its turn, so it
// never lands on top of the photo game, a menu or what you just earned. What it pays is paid at once; only the show waits.

import { flight, overlayOpen } from '../app.js';
import { wait } from '../../ui/base/motion.js';

let busy = false;
let queue = Promise.resolve();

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

/** Show this once all is quiet, after everything queued before it. It returns a promise: the next one waits until it's been seen. */
export function later(fn) {
  queue = queue
    .then(async () => {
      while (busy || overlayOpen() || !flight.quiet) await wait(150);
      await fn();
    })
    .catch((err) => console.error('[feedback]', err));
}

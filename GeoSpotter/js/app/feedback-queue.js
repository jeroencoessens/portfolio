// One piece of feedback at a time. Walking, care and stamps produce events in bursts (a km can
// bring a signpost, a heart and a weekly goal at once), and they shouldn't land on top of the
// photo game, a menu, a place card, another action or rewards that are still flying. later(fn) queues fn until all is quiet.

import { flight, overlayOpen } from './app.js';
import { isActing } from './actions.js';
import { wait } from '../ui/motion.js';

let chain = Promise.resolve();

/** Run `fn` after everything queued before it, once nothing else is going on. It returns a promise: the next one waits until it's been seen. */
export function later(fn) {
  chain = chain
    .then(async () => {
      while (overlayOpen() || isActing() || flight.busy) await wait(150);
      await fn();
    })
    .catch((err) => console.error('[feedback]', err));
}

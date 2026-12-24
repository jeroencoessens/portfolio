// One piece of feedback at a time. Walking, care and stamps produce events in bursts (a km can
// bring a signpost, a heart and a weekly goal at once), and they shouldn't land on top of the
// photo game, a menu, a place card or another action. later(fn) queues fn until all is quiet.

import { overlayOpen } from './app.js';
import { isActing } from './actions.js';
import { wait } from '../ui/motion.js';

let chain = Promise.resolve();

/** Run `fn` after everything queued before it, once no overlay or action is open. It returns a promise: the next one waits until it's been seen. */
export function later(fn) {
  chain = chain
    .then(async () => {
      while (overlayOpen() || isActing()) await wait(400);
      await fn();
    })
    .catch((err) => console.error('[feedback]', err));
}

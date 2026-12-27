// Big jobs in small pieces, so the screen never waits for them: a job calls `await breathe()` every so often, which lets the browser in
// once the job has worked for its share.

const PLAY_MS = 4; // of the 16 ms a frame has
let budgetMs = PLAY_MS;
let since = 0;

/** Bigger pieces, while nobody sees a frame drop. No argument = back to normal. */
export function hurry(ms = PLAY_MS) {
  budgetMs = ms;
}

/** How long a job may work in one frame now. */
export const paceMs = () => budgetMs;

export async function breathe() {
  if (performance.now() - since < budgetMs) return;
  if (!document.hidden) await new Promise((next) => setTimeout(next)); // (a hidden page draws nothing, and its timers crawl)
  since = performance.now();
}

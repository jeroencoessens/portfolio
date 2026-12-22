// Big jobs in small pieces, so the screen never waits for them: a job calls `await breathe()` every so often, and
// once it has worked for its share of a frame it stops there and goes on after the next one was drawn.

const PLAY_MS = 4; // of the 16 ms a frame has
let budgetMs = PLAY_MS;
let since = 0;

/** Behind the loading card nobody sees a frame drop: work faster then. (No argument = back to normal.) */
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

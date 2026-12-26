// Fetching with a time limit: a stalled phone connection must never hold the game up.

/** A signal that aborts after `ms`, or as soon as `outer` does. Covers waiting and downloading. */
export function timeLimit(ms, outer = null) {
  const ctrl = new AbortController();
  setTimeout(() => ctrl.abort(new DOMException(`no answer in ${Math.round(ms / 1000)} s`, 'TimeoutError')), ms);
  if (outer?.aborted) ctrl.abort(outer.reason);
  outer?.addEventListener('abort', () => ctrl.abort(outer.reason), { once: true });
  return ctrl.signal;
}

/** fetch() with a time limit; throws on an HTTP error too. */
export async function fetchOk(url, { timeoutMs, signal, ...init } = {}) {
  const res = await fetch(url, { ...init, signal: timeLimit(timeoutMs, signal) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

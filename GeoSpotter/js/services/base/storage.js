// What this browser keeps for us (localStorage), each with the moment it was saved. Every access is wrapped in try/catch:
// private browsing, blocked storage or a full quota must never break the game. The places (`cell:…`) are only a cache: when
// it's full, the oldest go.

const PREFIX = 'geospotter:v1:';

/** Keys that start with `sub`, the oldest first. */
function keysByAge(sub) {
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key.startsWith(PREFIX + sub)) continue;
      // set() writes savedAt first, so the (big) rest needn't be parsed; unreadable = oldest.
      out.push({ key, savedAt: Number(/^\{"savedAt":(\d+)/.exec(localStorage.getItem(key))?.[1] || 0) });
    }
  } catch {
    /* no storage here */
  }
  return out.sort((a, b) => a.savedAt - b.savedAt).map(({ key }) => key);
}

function remove(keys) {
  try {
    for (const key of keys) localStorage.removeItem(key);
  } catch {
    /* no storage here */
  }
}

export const storage = {
  /** @returns {{data:any, savedAt:number}|null}  null = it isn't there, or can't be read */
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(PREFIX + key));
    } catch {
      return null;
    }
  },

  /** False when the browser won't keep it. */
  set(key, data) {
    const value = JSON.stringify({ savedAt: Date.now(), data });
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        localStorage.setItem(PREFIX + key, value);
        return true;
      } catch {
        const cells = keysByAge('cell:'); // probably full: half of the places can go
        remove(cells.slice(0, Math.ceil(cells.length / 2)));
      }
    }
    return false;
  },

  /** Throw away everything that starts with `sub`… */
  clear(sub) {
    remove(keysByAge(sub));
  },

  /** …or all but the newest `max`. */
  enforceLimit(sub, max) {
    const keys = keysByAge(sub);
    remove(keys.slice(0, Math.max(0, keys.length - max)));
  },
};

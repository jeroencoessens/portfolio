// Tiny localStorage wrapper with timestamps, TTLs and "evict oldest" on quota errors.
// Every access is wrapped in try/catch: private browsing, blocked storage or a full
// quota must never break the game — the cache is an optimisation only.

const PREFIX = 'geospotter:v1:';

function rawGet(key) {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export const storage = {
  /** Returns {data, savedAt} or null if missing / expired / unreadable. */
  get(key, ttlMs = Infinity) {
    const raw = rawGet(key);
    if (!raw) return null;
    try {
      const entry = JSON.parse(raw);
      if (Date.now() - entry.savedAt > ttlMs) return null;
      return entry;
    } catch {
      return null;
    }
  },

  set(key, data, extra = {}) {
    const value = JSON.stringify({ savedAt: Date.now(), ...extra, data });
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        localStorage.setItem(PREFIX + key, value);
        return true;
      } catch {
        // Probably QuotaExceededError: free space by dropping the oldest half of the cells.
        this.evictOldest('cell:', 0.5);
      }
    }
    return false;
  },

  remove(key) {
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {
      /* ignore */
    }
  },

  /** Keys (without the global prefix) that start with `sub`, oldest first. */
  keysByAge(sub) {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith(PREFIX + sub)) continue;
        // set() writes savedAt first, so the (big) rest needn't be parsed; unreadable = oldest.
        const savedAt = Number(/^\{"savedAt":(\d+)/.exec(localStorage.getItem(k))?.[1] || 0);
        out.push({ key: k.slice(PREFIX.length), savedAt });
      }
    } catch {
      /* storage unavailable */
    }
    return out.sort((a, b) => a.savedAt - b.savedAt);
  },

  /** Keep at most `max` entries with this prefix. */
  enforceLimit(sub, max) {
    const keys = this.keysByAge(sub);
    for (let i = 0; i < keys.length - max; i++) this.remove(keys[i].key);
  },

  evictOldest(sub, fraction) {
    const keys = this.keysByAge(sub);
    const n = Math.max(1, Math.floor(keys.length * fraction));
    for (let i = 0; i < n && i < keys.length; i++) this.remove(keys[i].key);
  },

  clear(sub = '') {
    for (const { key } of this.keysByAge(sub)) this.remove(key);
  },
};

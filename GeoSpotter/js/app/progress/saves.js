// What this device keeps of a player: their seed and the game's saves. Older ones are brought up to date here, before the game reads them.

import { UPDATES } from '../../core/progress/old-saves.js';
import { storage } from '../../services/base/storage.js';

// --- the game's saves ---

const updated = {}; // key → its save as it was brought up to date just now
const read = (key) => updated[key] ?? storage.get(key)?.data;

const version = storage.get('saves')?.data?.v || 1;
let kept = true; // once one can't be kept, all of it is done again at the next start
for (const [to, keys, update] of UPDATES) {
  if (version >= to) continue;
  for (const [key, data] of Object.entries(update(Object.fromEntries(keys.map((key) => [key, read(key) ?? null]))))) {
    if (!data) continue;
    updated[key] = data;
    kept &&= storage.set(key, data);
  }
  kept &&= storage.set('saves', { v: to });
}

let warned = false;

/**
 * A {load, save} adapter for one of the core/ classes.
 * @param {() => void} onFail  once, for all saves together: the browser won't keep one (storage full or blocked)
 */
export const savedIn = (key, onFail) => ({
  load: () => read(key),
  save: (data) => {
    if (storage.set(key, data) || warned) return;
    warned = true;
    console.error(`[saves] "${key}" couldn't be saved: storage is full or blocked`);
    onFail();
  },
});

// --- the player ---

/** A random uint32, made once: it decides this player's shinies (core/wildlife/skins.js isShiny). */
export const playerSeed = (() => {
  const have = storage.get('player')?.data?.seed;
  if (Number.isInteger(have) && have >= 0 && have <= 0xffffffff) return have;
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  storage.set('player', { seed });
  return seed;
})();

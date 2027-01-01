/** Progress on this device. If the browser does not allow it, the game still works, only without remembering. */
const KEY = 'animal-escape-4';

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** @returns {object | null} the state of the game, if there is one that this version knows */
export function load() {
  const state = read(KEY);
  return state?.version === 1 && Array.isArray(state.places) && Array.isArray(state.meadows) ? state : null;
}
export const save = (state) => write(KEY, state);
export function forget() {
  try {
    localStorage.removeItem(KEY);
  } catch { /* nothing was there */ }
}

const PLAIN = { sound: true, buzz: true, calm: null, seen: {} };
export const loadSettings = () => ({ ...PLAIN, ...read(`${KEY}-settings`) });
export const saveSettings = (settings) => write(`${KEY}-settings`, settings);

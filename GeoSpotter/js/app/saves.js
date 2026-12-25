// What this device keeps (localStorage): the settings, the player's seed and the game's saves.
// Everything that was once saved differently is brought up to date here, before the game reads it.

import { CONFIG } from '../config.js';
import { oneUseEach, renameOldIds } from '../core/old-saves.js';
import { storage } from '../services/storage.js';

// --- settings (the debug panel's, and the sound) ---------------------------------------------------------------------

export const settings = {
  followHeading: CONFIG.CAMERA.ROTATE_WITH_HEADING,
  terrain: CONFIG.TERRAIN.ENABLED,
  tilePois: true,
  transit: false,
  reverseDrag: false,
  dragSensitivity: CONFIG.CAMERA.DRAG_SENSITIVITY,
  zoomSensitivity: CONFIG.CAMERA.ZOOM_SENSITIVITY,
  maxDrawn: CONFIG.POI.MAX_RENDERED,
  drawRadiusM: CONFIG.POI.RENDER_RADIUS_M,
  saveBattery: true, // fewer frames while nothing much moves (main.js)
  sound: true, // of lost rolls of film (ui/sound.js)
  ...(storage.get('settings')?.data || {}),
};

export const saveSettings = () => storage.set('settings', settings);

// When a default changes on purpose, the value saved before it goes back to the default once:
//   v2 the camera no longer turns with the phone · v3 drag and zoom sensitivity 1 · v6 draw distance and object count (build 16)
const SETTINGS_VERSION = 6;
const settingsWere = settings.v || 1;
if (settingsWere < 2) settings.followHeading = CONFIG.CAMERA.ROTATE_WITH_HEADING;
if (settingsWere < 3) {
  settings.dragSensitivity = CONFIG.CAMERA.DRAG_SENSITIVITY;
  settings.zoomSensitivity = CONFIG.CAMERA.ZOOM_SENSITIVITY;
}
if (settingsWere < 6) {
  settings.drawRadiusM = CONFIG.POI.RENDER_RADIUS_M;
  settings.maxDrawn = CONFIG.POI.MAX_RENDERED;
}
settings.v = SETTINGS_VERSION;
if (settingsWere < SETTINGS_VERSION && storage.get('settings')) saveSettings();

// --- the game's saves -----------------------------------------------------------------------------------

// What changed in the saves (core/old-saves.js), once each:
//   v2 (build 15) one id per place and per area · v3 (build 21) meals, film by its speed, pollen that opens flowers
// The collection brings itself up to date whenever it's loaded (build 17: a photo for every look of a species).
const SAVES_VERSION = 3;
const savesWere = storage.get('saves')?.data?.v || 1;
if (savesWere < 2) {
  const { progress, passport } = renameOldIds({ progress: storage.get('progress')?.data, passport: storage.get('passport')?.data });
  if (progress) storage.set('progress', progress);
  if (passport) storage.set('passport', passport);
  storage.clear('weather:'); // the weather was kept per area, for ever
}
if (savesWere < 3) {
  const { inventory, collection } = oneUseEach({ inventory: storage.get('inventory')?.data, collection: storage.get('collection')?.data });
  if (inventory) storage.set('inventory', inventory);
  if (collection) storage.set('collection', collection);
}
if (savesWere < SAVES_VERSION) storage.set('saves', { v: SAVES_VERSION });

let warned = false;

/**
 * A {load, save} adapter for one of the core/ classes (a save file in a native app).
 * @param {string} key
 * @param {() => void} onFail  called once if the browser won't keep a save (storage full or blocked)
 */
export const savedIn = (key, onFail) => ({
  load: () => storage.get(key)?.data,
  save: (data) => {
    if (storage.set(key, data) || warned) return;
    warned = true;
    console.error(`[saves] "${key}" couldn't be saved: storage is full or blocked`);
    onFail();
  },
});

// --- the player ----------------------------------------------------------------------------------------

/**
 * This device's player seed: a random uint32 made once and saved. It decides shinies (core/skins.js
 * isShiny): stable for this player and encounter, unpredictable for anyone else.
 */
export const playerSeed = (() => {
  const have = storage.get('player')?.data?.seed;
  if (Number.isInteger(have) && have >= 0 && have <= 0xffffffff) return have;
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  storage.set('player', { seed });
  return seed;
})();

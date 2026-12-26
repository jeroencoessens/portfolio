// The settings of this device (localStorage): the debug panel's, and the sound.

import { CONFIG } from '../../config.js';
import { storage } from '../../services/base/storage.js';

export const settings = {
  followHeading: CONFIG.CAMERA.ROTATE_WITH_HEADING,
  terrain: true,
  tilePois: true,
  transit: false,
  reverseDrag: false,
  dragSensitivity: CONFIG.CAMERA.DRAG_SENSITIVITY,
  zoomSensitivity: CONFIG.CAMERA.ZOOM_SENSITIVITY,
  maxDrawn: CONFIG.POI.MAX_RENDERED,
  drawRadiusM: CONFIG.POI.RENDER_RADIUS_M,
  saveBattery: true, // fewer frames while nothing much moves (main.js)
  sound: true, // of the camera and of film (ui/base/sound.js)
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

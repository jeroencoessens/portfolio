// The settings of this device: the debug panel's, and the sound.

import { CONFIG } from '../../config.js';
import { storage } from '../../services/base/storage.js';

const DEFAULTS = {
  followHeading: CONFIG.CAMERA.ROTATE_WITH_HEADING,
  terrain: true,
  tilePois: true,
  transit: false,
  reverseDrag: false,
  dragSensitivity: CONFIG.CAMERA.DRAG_SENSITIVITY,
  zoomSensitivity: CONFIG.CAMERA.ZOOM_SENSITIVITY,
  maxDrawn: CONFIG.POI.MAX_RENDERED,
  drawRadiusM: CONFIG.POI.RENDER_RADIUS_M,
  saveBattery: true, // fewer frames while nothing much moves
  sound: true, // of the camera and of film
};

/** Version → the defaults that changed in it: what was saved before that goes back to them. Change a default, add a line. */
const CHANGED = { 2: ['followHeading'], 3: ['dragSensitivity', 'zoomSensitivity'], 6: ['drawRadiusM', 'maxDrawn'] };

const kept = storage.get('settings')?.data || {};
for (const [version, names] of Object.entries(CHANGED)) if ((kept.v || 1) < version) for (const name of names) delete kept[name];

export const settings = { ...DEFAULTS, ...kept, v: Math.max(...Object.keys(CHANGED)) };

export const saveSettings = () => storage.set('settings', settings);

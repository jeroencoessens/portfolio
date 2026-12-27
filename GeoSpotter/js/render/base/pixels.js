// How sharp to draw.

import { CONFIG } from '../../config.js';

/** Dots for each px of the screen. */
export const dotsPerPx = () => Math.min(devicePixelRatio || 1, CONFIG.MAP.MAX_PIXEL_RATIO);

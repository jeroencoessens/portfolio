/** Three stars, and so many of them shine. */
import { PARADE } from '../config/economy.js';
import { el, icon } from './dom.js';

/** @param {number} n @param {number} [fresh] so many of them are new */
export const starsOf = (n, fresh = 0) => el('span.stars', { role: 'img', 'aria-label': `${n} / ${PARADE.stars.length}` },
  PARADE.stars.map((_, i) => icon('star', `${i < n ? 'on' : ''} ${i < n && i >= n - fresh ? 'new' : ''}`)));

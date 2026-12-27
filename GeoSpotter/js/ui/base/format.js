// Small text helpers.

import { CONFIG } from '../../config.js';
import { WORDS } from '../../data/screens/words.js';

/** A text with {0}, {1}… filled in. */
export const say = (text, ...values) => text.replace(/\{(\d)\}/g, (_, i) => values[i]);

/** The same for a number, which is {0}: words = [for one, for more]. */
export const sayMany = ([one, more], n, ...values) => say(n === 1 ? one : more, n, ...values);

/** Escape text for innerHTML. */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** "forest, park or meadow". last: the word before the last one */
export const listOf = (words, last) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} ${last} ${words[words.length - 1]}` : words[0] || '');

/** "spring" → "Spring". */
export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

/** "24 Dec", with its year when that's another one ("24 Dec 2025"). weekday 'short': "Thu, 24 Dec" */
export function day(t, weekday) {
  const date = new Date(t);
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  return date.toLocaleDateString(undefined, { weekday, day: 'numeric', month: 'short', year });
}

/** 1234 → "1.2 km", 340 → "340 m". */
export const km = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);

/** "120 m away", or '' when that isn't known. */
export const away = (m) => (Number.isFinite(m) ? say(WORDS.hud.away, km(m)) : '');

/** ms → "1 h 35 min". */
export function timeLeft(ms) {
  const min = Math.max(1, Math.round(ms / 60000));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
}

export const itemIcon = (id) => CONFIG.ITEMS[id].icon;

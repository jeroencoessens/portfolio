/** A link to where a figure comes from. */
import { h } from './dom.js';
import { SOURCES } from '../config/facts.js';

/** @param {string} id a key of SOURCES @param {string} [text] the title of the page when left out */
export const link = (id, text) => h('a', { href: SOURCES[id].url, target: '_blank', rel: 'noopener' }, text ?? SOURCES[id].title);
/** @param {string|string[]} ids */
export const sourceLine = (ids) => h('p.small.soft', {}, Array.isArray(ids) ? 'Sources: ' : 'Source: ', [ids].flat().map((id, i) => [i > 0 && ' and ', link(id, SOURCES[id].by)]));

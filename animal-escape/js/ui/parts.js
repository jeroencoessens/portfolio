/** Small parts that come back on cards, pages and panels. */
import { PARADE as RULES } from '../config/economy.js';
import { look } from '../config/planets.js';
import { LOOKOUT, PARADE, PLACES } from '../config/words.js';
import { el, icon, short } from './dom.js';

const SIGNS = { hearts: 'heart', dice: 'die', treats: 'apple' };
const RED = ['heart', 'apple'];

/** An icon in its own colour. */
export const inColor = (name) => icon(name, RED.includes(name) ? 'red' : '');

/** @param {{hearts?:number, dice?:number, treats?:number}} gains what you get */
export const gainsOf = (gains) => Object.entries(gains).filter(([, n]) => n > 0)
  .map(([name, n]) => el('span.gain', {}, inColor(SIGNS[name]), el('b', {}, `+${short(n)}`)));

/** Three stars, and so many of them shine. @param {number} n @param {number} [fresh] so many of them are new */
export const starsOf = (n, fresh = 0) => el('span.stars', { role: 'img', 'aria-label': `${n} / ${RULES.stars.length}` },
  RULES.stars.map((_, i) => icon('star', `${i < n ? 'on' : ''} ${i < n && i >= n - fresh ? 'new' : ''}`)));

/** How far something is. */
export const barOf = (have, all, text = `${have} / ${all}`) => el('span.bar', { style: { '--part': have / all } }, el('b', {}, text));

/** A picture in a circle. @param {string} name of an icon @param {string} [many] how many of it */
export const signOf = (name, many) => el('span.sign', {}, inColor(name), many && el('i', {}, many));

/** A list of things to know. @param {[Node, ...any][]} list a picture, and the words beside it */
export const listOf = (list) => el('ul.lines', {}, list.map(([picture, ...words]) => el('li', {}, picture, el('div', {}, words))));
/** The same, as config/words.js has it. @param {[string, string, string?][]} list an icon, a few words, and how many */
export const linesOf = (list) => listOf(list.map(([name, text, many]) => [signOf(name, many), text]));

/** How much more a place brings. @param {number} part of what there is without it */
export const percent = (part) => `+${Math.round(part * 100)}%`;
/** How a place is called on a planet: the last one is different everywhere. */
export const placeName = (id, planet) => (id === 'lookout' ? LOOKOUT[look(planet).lookout] : PLACES[id].name);

/** What every star of a parade brings on a planet. @param {import('../sim/game.js').Game} game @param {number} planet */
export const prizesOf = (game, planet) => el('ul.prizes', {}, RULES.stars.map((least, i) =>
  el(`li${i < game.stars(planet) ? '.done' : ''}`, {}, starsOf(i + 1), el('b', {}, PARADE.least(least)), el('span.gains', {}, gainsOf(game.prize(planet, i))))));

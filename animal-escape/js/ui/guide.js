/** "How to play": a page for everything you come across, each with a picture and a few words. */
import { PARADE as RULES, PLACES as PLACE_RULES, TIMES } from '../config/economy.js';
import { TILES as LOOKS } from '../config/look.js';
import { GUIDE, LESSONS, PLACES, TILES } from '../config/words.js';
import { button, el, icon } from './dom.js';
import { linesOf, listOf, percent, placeName, prizesOf, signOf } from './parts.js';

const LATER = ['sanctuary', 'parade']; // pages that come when there is a planet that is free
const named = (name, text) => [el('h4', {}, name), el('p', {}, text)];

/** A small copy of a tile of the route. */
function slabOf(kind) {
  const { icon: name, tile, sign, edge } = LOOKS[kind];
  return el('span.slab', { style: { '--tile': tile, '--sign': sign, '--edge': edge } }, icon(name));
}
/** So many friends, so many times: the steps you have are green. */
const timesOf = (known) => el('ul.chips', {}, TIMES.slice(1).map(({ times, friends }) =>
  el(`li${known >= friends ? '.done' : ''}`, {}, el('b', {}, `×${times}`), el('span', {}, icon('paw'), String(friends)))));

/** What is on every page. */
const PAGES = {
  round: () => [linesOf(GUIDE.round.lines)],
  tiles: (game) => [
    listOf(Object.entries(TILES).map(([kind, { name, text }]) => [slabOf(kind), ...named(name, text)])),
    el('h3', {}, GUIDE.tiles.way), linesOf(GUIDE.tiles.lines.filter(([sign]) => sign !== 'apple' || game.sanctuary)),
  ],
  friends: (game) => [linesOf(GUIDE.friends.lines), el('h3', {}, GUIDE.friends.along), timesOf(game.known)],
  build: ({ state }) => [
    listOf(PLACE_RULES.map(({ id, bonus }) =>
      [signOf(id), ...named(placeName(id, state.planet), PLACES[id].text), el('small', {}, `${percent(bonus)} ${GUIDE.build.step}`)])),
    linesOf(GUIDE.build.lines),
  ],
  sanctuary: () => [linesOf(LESSONS.sanctuary.lines())],
  parade: (game, planet) => [linesOf([...LESSONS.parade.lines(RULES.throws), ...GUIDE.parade.lines]), prizesOf(game, planet)],
};

/**
 * @param {import('./sheets.js').Sheets} sheets @param {import('../sim/game.js').Game} game
 * @param {{at?:keyof PAGES, planet?:number}} [o] the page you see first, and the planet it is about
 */
export function guidePage(sheets, game, { at = 'round', planet = Math.max(0, game.state.planet - 1) } = {}) {
  const pages = Object.keys(PAGES).filter((id) => game.sanctuary || !LATER.includes(id)), title = el('h3'), text = el('div.scroll');
  const turn = (id) => {
    sheets.tap();
    open(id);
  };
  const tabs = pages.map((id) => button('tab', { role: 'tab', label: GUIDE[id].title, on: { click: () => turn(id) } }, icon(GUIDE[id].icon)));
  const open = (id) => {
    tabs.forEach((tab, i) => tab.setAttribute('aria-selected', String(pages[i] === id)));
    title.textContent = GUIDE[id].title;
    text.replaceChildren(title, ...PAGES[id](game, planet));
    text.scrollTop = 0;
  };
  open(at);
  const node = el('section.sheet.guide', {}, sheets.head(GUIDE.title), el('div.tabs', { role: 'tablist' }, tabs), text);
  return sheets.show(node, { label: GUIDE.title, over: true });
}

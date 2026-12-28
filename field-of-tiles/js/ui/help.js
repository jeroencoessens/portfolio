/** The help menu: the tutorial in five lines, what you collect, the controls, and every hint to read again. */
import { h, rich, button } from './dom.js';
import { icon } from './icons.js';
import { fill } from '../config/economy.js';
import { BUILDINGS, HINTS, RESOURCES, TUTORIAL } from '../config/content.js';
import { TILES } from '../config/look.js';

/** Every step has the colour of the tile it is about. */
const COLOURS = { partner: TILES.partner, gather: TILES.farm, liberate: TILES.ready, grow: BUILDINGS.FOREST.palette[1], invest: '#ffd23a' };

const CONTROLS = [
  ['Move', 'Drag anywhere, or W A S D'], ['Sprint', 'Drag further, or hold Shift'], ['Main action', 'E or Space'], ['Build', 'B'], ['Talk', 'G'], ['Photograph', 'P'],
  ['Zoom', 'Scroll or pinch, or + and −'], ['Turn the camera', 'Right mouse button, or Z and X'], ['Auto-walk', 'Q'], ['Today', 'N'], ['Globe and impact', 'M'], ['People and places', 'V'], ['Animals', 'R, or C for the codex'], ['Economy lab', 'L'], ['Help', '?'],
];

/** @param {'hints'} [part] scroll to the list of hints */
export function help(app, part) {
  const { settings } = app;
  const missed = settings.unread.filter((id) => HINTS[id]);
  settings.unread = [];
  app.saveSettings();
  const read = (id) => h('p', {}, rich(fill(HINTS[id].text)));
  const list = h('h3', {}, 'Hints');
  return {
    title: 'Help',
    about: 'Free the planet, tile by tile.',
    body: [
      ...missed.map((id) => h('div.box.warn', {}, h('b', {}, HINTS[id].title), read(id))),
      h('h3', {}, 'How to play'),
      h('ol.steps', {}, Object.entries(TUTORIAL).map(([step, { title, text }]) => h('li', { style: { '--tile': COLOURS[step] } }, h('b', {}, title), h('p', {}, rich(fill(text)))))),
      h('details', {}, h('summary', {}, 'Controls'), h('div.inside', {}, h('table', {}, CONTROLS.map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', {}, b)))))),
      h('h3', {}, 'What you collect'),
      h('div.kinds', {}, Object.entries(RESOURCES).map(([type, { name, about }]) => h(`div.${type.toLowerCase()}`, {}, h('i', {}, icon(type)), h('div', {}, h('b', {}, name), h('p', {}, about))))),
      list,
      ...Object.keys(HINTS).map((id) => h('details', {}, h('summary', {}, HINTS[id].title), h('div.inside', {}, read(id)))),
      h('div.row', {}, button('Show hints again while I play', { onclick: (e) => {
        settings.hints = [];
        app.saveSettings();
        e.currentTarget.disabled = true;
      } })),
    ],
    opened: () => part === 'hints' && list.scrollIntoView(),
  };
}

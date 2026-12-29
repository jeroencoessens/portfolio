/** How to play, the controls, what you collect, and every hint to read again. */
import { h, button, rich } from '../dom.js';
import { icon } from '../icons.js';
import { CONTROLS } from '../keys.js';
import { fold, section } from '../parts.js';
import { fill } from '../../config/economy.js';
import { BUILDINGS, HINTS, RESOURCES, TUTORIAL } from '../../config/content.js';
import { TILES } from '../../config/look.js';

/** Every step has the colour of the tile it is about. */
const COLOURS = {
  partner: TILES.partner, gather: TILES.farm, liberate: TILES.ready, grow: BUILDINGS.FOREST.palette[1],
  invest: TILES.reachTint,
};

/** @param {{part?:'hints'}} o what to scroll to */
export function help(app, { part }) {
  const { settings } = app;
  const missed = settings.unread.filter((id) => id in HINTS);
  settings.unread = [];
  app.saveSettings();
  const text = (id) => h('p', {}, rich(fill(HINTS[id].text)));
  const again = button('Show hints again while I play', { onclick() {
    settings.hints = [];
    app.saveSettings();
    again.disabled = true;
  } });
  const hints = section(
    'Hints',
    '',
    Object.entries(HINTS).map(([id, { title }]) => fold(title, text(id))),
    h('div.row', {}, again),
  );
  return {
    title: 'Help',
    about: 'Free the planet, tile by tile.',
    body: [
      ...missed.map((id) => h('div.box.warn', {}, h('b', {}, HINTS[id].title), text(id))),
      section('How to play', '', h('ol.howto', {}, Object.entries(TUTORIAL).map(([step, o]) => h(
        'li',
        { style: { '--tile': COLOURS[step] } },
        h('b', {}, o.title),
        h('p', {}, rich(fill(o.text))),
      )))),
      fold('Controls', h('table', {}, CONTROLS.map((row) => h('tr', {}, row.map((cell) => h('td', {}, cell)))))),
      section('What you collect', '', h('ul.kinds', {}, Object.entries(RESOURCES).map(([type, o]) => h(
        'li',
        { style: { '--tint': o.color } },
        icon(type),
        h('div', {}, h('b', {}, o.name), h('p', {}, o.about)),
      )))),
      hints,
    ],
    opened: () => part === 'hints' && hints.scrollIntoView(),
  };
}

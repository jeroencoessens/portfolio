/** How to play, what you unlocked, what you collect, the controls, and every hint to read again. */
import { h, button } from '../kit/dom.js';
import { icon } from '../kit/icons.js';
import { CONTROLS } from '../device/keys.js';
import { fold, rich, section } from '../kit/parts.js';
import { fill } from '../../config/economy.js';
import { RESOURCES } from '../../config/resources.js';
import { HINTS, TUTORIAL } from '../../config/texts.js';
import { UNLOCKS } from '../../config/levels.js';
import { CLIMATES, TILES } from '../../config/look.js';

/** Every step has the colour of the tile it is about. */
const COLOURS = {
  partner: TILES.partner, gather: TILES.farm, liberate: TILES.ready, grow: TILES.grown,
  invest: CLIMATES.meadow.fresh,
};

/** @param {{part?:'hints'}} o what to scroll to */
export function help(app, { part }) {
  const { game: { guide, levels }, panels, settings } = app;
  const all = Object.keys(HINTS).filter((id) => levels.has(HINTS[id].needs));
  const missed = settings.unread.filter((id) => all.includes(id));
  settings.unread = [];
  app.saveSettings();
  const hint = (id) => fold(HINTS[id].title, h('p', {}, rich(fill(HINTS[id].text))));
  const again = button('Show hints again while I play', { onclick() {
    settings.hints = [];
    app.saveSettings();
    again.disabled = true;
  } });
  /** What a level opened, with its lesson once more. */
  const unlocked = ({ id, icon: sign, name, text, lesson }) => fold(h('span.effect', {}, icon(sign), name), [
    h('p', {}, rich(fill(text))),
    lesson && h('div.row', {}, button('Show me', { icon: 'play', disabled: !guide.can(id), onclick() {
      guide.again(id);
      panels.close();
    } })),
  ]);
  const opened = UNLOCKS.filter(({ id }) => levels.has(id));
  const resources = Object.entries(RESOURCES).filter(([type]) => levels.has(type));
  const controls = CONTROLS.filter(([, , needs]) => levels.has(needs));
  const hints = fold('Hints', [...all.map(hint), again], { open: part === 'hints' });
  return {
    title: 'Help',
    body: [
      missed.length > 0 && h('div.unread', {}, missed.map(hint)),
      section('How to play', '', h('ol.howto', {}, Object.entries(TUTORIAL).map(([step, o]) => h(
        'li',
        { style: { '--tile': COLOURS[step] } },
        h('b', {}, o.title),
        h('p', {}, rich(fill(o.text))),
      )))),
      opened.length > 0 && fold('What you unlocked', opened.map(unlocked)),
      fold('What you collect', h('ul.kinds', {}, resources.map(([type, o]) => h(
        'li',
        { style: { '--tint': o.color } },
        icon(type),
        h('div', {}, h('b', {}, o.name), h('p', {}, o.about)),
      )))),
      fold('Controls', h('table', {}, controls.map(([what, how]) => h('tr', {}, h('td', {}, what), h('td', {}, how))))),
      hints,
    ],
    opened: () => part === 'hints' && hints.scrollIntoView(),
  };
}

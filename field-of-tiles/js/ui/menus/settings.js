/** Sound, graphics, the save, and the way to the economy lab. */
import { h, button, setText, show } from '../dom.js';
import { copy, forgets } from '../browser.js';
import { canVibrate } from '../haptics.js';
import { entry, fold, soft, toggle } from '../parts.js';

const QUALITY = { auto: 'Automatic', high: 'High', low: 'Low' };
const TIME = { moves: 'Day and night', day: 'Always day', evening: 'Always evening', night: 'Always night' };

/** Where your planet is kept, when that is not safe. */
function warning({ store }) {
  if (store.temporary) return 'This browser does not keep saves. Copy your save below before you leave.';
  if (!forgets()) return null;
  return 'After a week without a visit, this browser deletes your planet. ' +
    'Add the game to your home screen and move your save there.';
}

function moveSave(app) {
  const code = h('textarea', { rows: 3, placeholder: 'Paste a save here', 'aria-label': 'Save text' });
  const result = h('p.small.soft', { role: 'status' });
  const load = () => {
    if (app.store.importText(app.slot, code.value.trim())) app.resume(app.slot);
    else setText(result, 'That text is not a save of this game.');
  };
  return [
    button('Copy this save', {
      icon: 'copy',
      onclick: (e) => copy(app.store.exportText(app.slot) ?? '', e.currentTarget),
    }),
    code,
    button('Load pasted save', { onclick: load }),
    result,
  ];
}

export function settings(app) {
  const { settings: chosen } = app;
  app.save();
  const set = (key) => (value) => {
    chosen[key] = value;
    app.applySettings();
  };
  const select = (label, key, names) => {
    const options = Object.entries(names).map(([value, name]) => h('option', { value }, name));
    const field = h('select', { 'aria-label': label, onchange: (e) => set(key)(e.target.value) }, options);
    field.value = chosen[key];
    return h('div.row.between', {}, label, field);
  };
  const warn = warning(app);
  const free = soft('Turn the view with two fingers, or with the right mouse button.');
  show(free, !chosen.north);
  return {
    title: 'Settings',
    from: { menu: 'menu' },
    pauses: true,
    body: [
      warn && h('p.box.warn', {}, warn),
      h(
        'div.box',
        {},
        toggle('Sound', chosen.sound, set('sound')),
        canVibrate() && toggle('Vibration', chosen.vibration, set('vibration')),
        toggle('Animations', chosen.motion, set('motion')),
        app.game.levels.has('today') && toggle('Show Today when I come back', chosen.greet, set('greet')),
        toggle('Shadows', chosen.shadows, set('shadows')),
        toggle('North on top', chosen.north, (on) => {
          set('north')(on);
          show(free, !on);
        }),
        free,
        select('Time of day', 'time', TIME),
        select('Graphics', 'quality', QUALITY),
      ),
      entry('lab', 'Economy lab', () => app.panels.open('lab')),
      fold('Move your save to another device', moveSave(app)),
    ],
  };
}

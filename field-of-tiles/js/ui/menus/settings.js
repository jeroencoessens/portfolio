/** Sound, graphics, the save, and the way to the economy lab. */
import { h, button, setText } from '../dom.js';
import { copy, forgets } from '../browser.js';
import { canVibrate } from '../haptics.js';
import { fold, iconButton, item, sign, toggle } from '../parts.js';

const QUALITY = { auto: 'Automatic', high: 'High', low: 'Low' };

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
  const quality = h(
    'select',
    { 'aria-label': 'Graphics', onchange: (e) => set('quality')(e.target.value) },
    Object.entries(QUALITY).map(([value, name]) => h('option', { value }, name)),
  );
  quality.value = chosen.quality;
  const warn = warning(app);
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
        toggle('Show Today when I come back', chosen.greet, set('greet')),
        toggle('Shadows', chosen.shadows, set('shadows')),
        h('div.row.between', {}, 'Graphics', quality),
      ),
      item(sign('lab'), 'Economy lab', null, {
        action: iconButton('next', 'Open the economy lab', { onclick: () => app.panels.open('lab') }),
      }),
      fold('Move your save to another device', moveSave(app)),
    ],
  };
}

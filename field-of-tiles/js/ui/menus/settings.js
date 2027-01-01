/** Sound, graphics, the save, and the way to the economy lab. */
import { h, button, setText, show } from '../kit/dom.js';
import { copy, forgets, hasCopy } from '../device/browser.js';
import { canVibrate } from '../device/haptics.js';
import { entry, fold, marked, soft, toggle } from '../kit/parts.js';
import { LAST } from '../../config/levels.js';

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

/** For a demo. The first tap only tells what it does, because there is no way back. */
function unlockAll({ game, hud, panels, walker }) {
  const go = () => {
    game.levels.openAll();
    // Away from the Partner, which takes your signups while you stand there, to where you can build
    const free = game.nearest(walker.tile, (t) => game.buildings.isSite(t) && game.reach[t] > 0 && !game.solidAt(t));
    if (game.partners.near() && free !== undefined) walker.place(free);
    panels.close();
    hud.notes.say('Everything is open', { icon: 'unlock', now: true });
  };
  return fold('Unlock everything', [
    soft('To show the game to somebody, with enough of everything to try it. You cannot undo this.'),
    button(`Go to level ${LAST}`, { tone: 'go', icon: 'unlock', onclick: go }),
  ]);
}

export function settings(app) {
  const { game: { levels }, settings: chosen } = app;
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
  const offline = h('div.small.soft', { hidden: true }, marked('check', 'Also plays without internet'));
  hasCopy().then((has) => show(offline, has));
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
        levels.has('today') && toggle('Show Today when I come back', chosen.greet, set('greet')),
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
      levels.on && levels.level < LAST && unlockAll(app),
      fold('Move your save to another device', moveSave(app)),
      offline,
    ],
  };
}

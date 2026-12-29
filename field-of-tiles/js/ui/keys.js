/** The keyboard. What a key does is in one table, what Help says about it right below. */

const menu = (name, options) => ({ panels }) => panels.toggle(name, options);
const main = (app) => {
  const button = app.hud.actions.main;
  if (button) app.act(button.id);
};
const when = (id, otherwise) => (app) => (app.hud.actions.has(id) ? app.act(id) : otherwise?.(app));

const ALWAYS = {
  Equal: ({ globe }) => globe.zoom(0.8),
  Minus: ({ globe }) => globe.zoom(1.25),
  Escape({ globe, panels, playing }) {
    if (panels.name) panels.close();
    else if (playing && globe.open) globe.leave();
    else if (playing) panels.open('menu');
  },
};

const PLAYING = {
  KeyE: main,
  Space: main,
  Enter: main,
  KeyB: when('build', ({ hints }) => hints.wildLand(true)),
  KeyG: when('talk'),
  KeyP: when('photo', when('meet')),
  KeyT: when('board'),
  KeyQ: (app) => app.autoWalk(),
  KeyF: (app) => app.fly(),
  KeyM: ({ globe }) => globe.toggle(),
  KeyN: (app) => app.game.days.count && menu('today')(app),
  KeyV: (app) => app.game.tutorial.done && menu('travel')(app),
  KeyH: (app) => app.game.tutorial.done && menu('shop')(app),
  KeyR: menu('animals', { tab: 'rescued' }),
  KeyC: menu('animals', { tab: 'codex' }),
  KeyL: menu('lab'),
  Help: menu('help'),
};

export const CONTROLS = [
  ['Move', 'Drag anywhere, or W A S D'],
  ['Sprint', 'Drag further, or hold Shift'],
  ['The coloured button', 'E or Space'],
  ['Build, talk, photograph', 'B, G, P'],
  ['Zoom', 'Scroll or pinch, or + and −'],
  ['Turn the camera', 'Right mouse button, or Z and X'],
  ['Auto-walk', 'Q'],
  ['Planet', 'M'],
  ['Travel', 'V'],
  ['Animals', 'R, or C for the codex'],
  ['Today', 'N'],
  ['Shop', 'H'],
  ['Economy lab', 'L'],
  ['Help', '?'],
];

/** @param {string} code of the key, or 'Help' @returns {boolean} true when it means something */
export function pressKey(app, code) {
  if (app.trip.open) { // it waits for an answer
    if (code === 'Escape') app.trip.cancel();
    return true;
  }
  const run = ALWAYS[code] ?? (app.playing ? PLAYING[code] : undefined);
  run?.(app);
  return Boolean(run);
}

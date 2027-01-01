/** The keyboard. What a key does is in one table, what Help says about it right below. */

const menu = (name, options) => ({ panels }) => panels.toggle(name, options);
const main = (app) => {
  const button = app.hud.actions.main;
  if (button) app.act(button.id);
};
const when = (id, otherwise) => (app) => (app.hud.actions.has(id) ? app.act(id) : otherwise?.(app));
/** Only once it is open, see config/levels.js. */
const opened = (id, run) => (app) => app.game.levels.has(id) && run(app);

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
  KeyB: when('build'),
  KeyG: when('talk'),
  KeyP: when('photo', when('meet')),
  KeyT: (app) => app.game.tutorial.done && menu('activism')(app),
  KeyQ: opened('walk', (app) => app.autoWalk()),
  KeyF: (app) => app.fly(),
  KeyM: opened('planet', ({ globe }) => globe.toggle()),
  KeyN: (app) => app.game.days.count && menu('today')(app),
  KeyV: opened('travel', menu('travel')),
  KeyH: opened('shop', menu('shop')),
  KeyR: opened('photos', menu('animals', { tab: 'rescued' })),
  KeyC: opened('photos', menu('animals', { tab: 'photos' })),
  KeyL: menu('lab'),
  Help: menu('help'),
};

/** What it does, how, and what has to be open for it. */
export const CONTROLS = [
  ['Move', 'Drag anywhere, or W A S D'],
  ['Sprint', 'Drag further, or hold Shift'],
  ['The coloured button', 'E or Space'],
  ['Build, talk, photograph', 'B, G, P'],
  ['Activism', 'T'],
  ['Zoom', 'Scroll or pinch, or + and −'],
  ['Turn the camera', 'Two fingers or the right mouse button, or Z and X'],
  ['Auto-walk', 'Q', 'walk'],
  ['Planet', 'M', 'planet'],
  ['Travel', 'V', 'travel'],
  ['Animals', 'R, or C for your photobook', 'photos'],
  ['Today', 'N', 'today'],
  ['Shop', 'H', 'shop'],
  ['Economy lab', 'L'],
  ['Help', '?'],
];

/** @param {string} code of the key, or 'Help' @returns {boolean} true when it means something */
export function pressKey(app, code) {
  if (app.film.open) return app.film.key(code);
  if (app.panels.content?.crown) return false;
  if (app.trip.open) { // it waits for an answer
    if (code === 'Escape') app.trip.cancel();
    return true;
  }
  const run = ALWAYS[code] ?? (app.playing ? PLAYING[code] : undefined);
  run?.(app);
  return Boolean(run);
}

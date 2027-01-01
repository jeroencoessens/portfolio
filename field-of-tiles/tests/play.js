/**
 * Plays the real page through its own controls. Start a planet, then run this in the browser console:
 *
 *   const { play } = await import('./tests/play.js'); play(3)
 *
 * Three minutes of play take a few seconds. The game keeps the result.
 */
const app = window.fieldOfTiles;
const STEP = 1 / 30;

/** Let the page run for a while, faster than real time. */
export function run(seconds) {
  for (let i = 0; i < seconds / STEP; i++) app.frame(STEP);
}

/** Point the joystick at a tile. */
function steer(tile) {
  const { walker, game, input } = app;
  const c = game.sphere.centers;
  const along = (a) => a[0] * c[tile * 3] + a[1] * c[tile * 3 + 1] + a[2] * c[tile * 3 + 2];
  const x = along(walker.right), y = along(walker.forward), far = Math.hypot(x, y);
  input.vector = far < 0.003 ? null : { x: x / far, y: y / far, boost: false, slow: false };
}

/** What the lesson is about, or the button that it begins with. */
function learnToBuild() {
  const { panels } = app;
  (panels.el.querySelector('.calls') ?? panels.el.querySelector('footer .price:not(:disabled)'))?.click();
  run(0.3);
  if (app.game.guide.goal) app.game.guide.skip();
  panels.close();
}

/** Pick something in the build menu: the cheapest for a mission, otherwise something that earns. */
function build() {
  const { panels, game } = app;
  if (game.guide.goal) return learnToBuild();
  const price = (b) => Number(b.ariaLabel.match(/, (\d+)/)[1]);
  const options = [...panels.el.querySelectorAll('footer .price:not(:disabled)')];
  const choice = game.missions.active?.kind === 'BUILD'
    ? options.sort((a, b) => price(a) - price(b))[0]
    : (options.find((b) => /Forest|Sanctuary|Reserve|Township/.test(b.ariaLabel)) ?? options[0]);
  if (choice) choice.click();
  else panels.close();
  run(0.3);
}

/** Try the answers from top to bottom, like someone who does not know yet. */
function talk() {
  const { panels } = app;
  const answer = panels.el.querySelector('.answers .btn');
  if (answer) answer.click();
  else panels.close();
  run(0.3);
}

/** A new level. Its button works after a moment. */
function levelup() {
  run(0.6);
  app.panels.el.querySelector('footer .btn').click();
  run(0.3);
}

/** Open a film roll, or go on with the one that is open. */
function rolls() {
  const { film } = app;
  if (!film.open) film.tear();
  for (let i = 0; i < 30 && film.open; i++) {
    const go = film.el.querySelector('.go');
    if (go) go.click();
    else film.key('Space');
    run(0.7);
  }
  app.panels.close();
}

/** Open what the lesson points at. */
function follow({ tool }) {
  const { game: { guide }, globe, panels } = app;
  document.querySelector('.tool.calls, .question .calls')?.click();
  run(0.3);
  panels.close();
  globe.leave();
  if (guide.goal?.tool === tool) guide.skip(); // it takes more than a look
  run(0.3);
}

/** Any other menu opens by itself, to show you something. */
function look() {
  app.panels.close();
  run(0.3);
}

/** Where to go next outside the tutorial. */
function nextTarget() {
  const { game, walker } = app;
  const { sphere, resources } = game;
  const here = walker.tile;
  const { visitor } = game.talks;
  if (visitor && !visitor.done) return visitor.tile;
  const partner = [...game.partners.values()]
    .filter((p) => resources[p.resource] >= p.left && sphere.angleBetween(here, p.tile) < sphere.spacing * 25)
    .sort((a, b) => a.left - b.left)[0];
  return partner?.tile
    ?? game.nearest(here, (t) => game.farms.canChange(t), 14)
    ?? game.nearest(here, (t) => game.buildings.isSite(t) && game.reach[t] > 0, 8)
    ?? here;
}

/**
 * @param {number} minutes of game time
 * @param {() => boolean} until stop earlier when this becomes true
 */
export function play(minutes, until = () => false) {
  const { game } = app;
  const events = {};
  for (const type of [
    'built', 'freed', 'levelup', 'promoted', 'mission', 'species', 'photo', 'guardian', 'ready', 'blocked', 'visitor',
    'talked', 'level', 'lesson', 'roll', 'rollopened',
  ]) {
    game.on(type, (e) => {
      const name = [type, e.change, e.type].filter(Boolean).join(' ');
      events[name] = (events[name] ?? 0) + 1;
    });
  }
  const end = game.playTime + minutes * 60;
  while (game.playTime < end && !until()) {
    app.reveal.el?.querySelector('.go').click();
    if (app.panels.name) {
      ({ build, levelup, talk }[app.panels.name] ?? look)();
      continue;
    }
    const goal = game.tutorial.goal() ?? game.guide.goal;
    if (goal?.tool) {
      follow(goal);
      continue;
    }
    if (app.film.open || game.rolls.bag.length) {
      rolls();
      continue;
    }
    const can = (id) => app.hud.actions.list.some((b) => b.id === id && !b.disabled);
    if (can('photo')) app.act('photo');
    if (can('meet')) app.act('meet');
    if (can('guardian')) app.act('guardian');
    if (can('talk') && !game.talks.near(app.walker.tile)?.done) app.act('talk'); // you can always talk again
    if (can('liberate')) app.act('liberate');
    const wants = goal
      ? goal.button === 'build'
      : game.reach[app.walker.tile] &&
        (game.missions.active?.kind === 'BUILD' || (game.freed > 4 && game.buildings.size < game.freed / 3));
    if (can('build') && wants) app.act('build');
    else steer(goal ? goal.target : nextTarget());
    run(0.1);
  }
  app.input.vector = null;
  return {
    seconds: Math.round(game.playTime), level: game.levels.level, freed: game.freed, buildings: game.buildings.size,
    ...game.resources,
    partners: [...game.partners.values()].map((p) => `${p.advisor ? 'Advisor' : 'Partner'} ${p.reach}`), events,
  };
}

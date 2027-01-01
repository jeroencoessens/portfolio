/** Shortcuts for trying things out. */
import { h, button } from '../../kit/dom.js';
import { amount, choice, fold, soft } from '../../kit/parts.js';
import { LESSONS } from '../../../config/regions.js';
import { RESOURCES } from '../../../config/resources.js';

const GIFTS = { SIGNUPS: 1000, VOTES: 500, CREDITS: 5, PITY: 100 };
const SPEEDS = [1, 2, 5, 10].map((n) => ({ id: n, name: `${n}×` }));
const BREAKS = { '1 hour': 1, '4 hours': 4, '1 day': 24 };
const AROUND = 12; // steps

export function testTools(app) {
  const { game, news, panels, walker } = app;
  const { guardians, lessons, levels, sphere, tutorial } = game;
  const give = Object.entries(GIFTS).map(([type, n]) => h(
    'button.btn',
    {
      'aria-label': `Add ${n} ${RESOURCES[type].name}`,
      onclick: () => game.give(type, n, -1, 'trade'),
    },
    amount(type, n, { sign: true }),
  ));
  const skip = (hours) => {
    game.clock.skip(hours);
    panels.close({ keepFocus: true });
  };
  const levelUp = () => {
    tutorial.skip();
    if (!levels.due) levels.xp = levels.need;
    news.levelUp();
  };
  const finishFarms = () => {
    for (const tile of [walker.tile, ...sphere.within(walker.tile, AROUND)]) {
      while (game.farms.canChange(tile)) game.farms.work(tile);
    }
  };
  return fold('Test tools', [
    h('div.row', {}, give),
    levels.on && button('Next level', { icon: 'up', onclick: levelUp }),
    soft('Speed of time'),
    choice('Speed of time', SPEEDS, app.speed, (n) => { app.speed = n; }),
    soft('Skip time, as if you closed the game'),
    h('div.row', {}, Object.entries(BREAKS).map(([name, hours]) =>
      button(name, { icon: 'clock', onclick: () => skip(hours) }))),
    h(
      'div.row',
      {},
      button('All vehicles', { onclick: () => guardians.load(guardians.list.map((g) => g.id), guardians.looks) }),
      button('All lessons', { onclick: () => Object.keys(LESSONS).forEach((region) => lessons.learn(region)) }),
      button('Finish farms in reach', { onclick: finishFarms }),
      button('Supporter', { icon: 'heart', onclick: () => panels.open('supporter', { from: { menu: 'lab' } }) }),
    ),
  ]);
}

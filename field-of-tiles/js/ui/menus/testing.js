/** Shortcuts for trying things out. */
import { h, button } from '../dom.js';
import { amount, choice, fold, soft } from '../parts.js';
import { LESSONS, RESOURCES } from '../../config/content.js';
import { LAST } from '../../config/levels.js';

const GIFTS = { SIGNUPS: 1000, VOTES: 500, CREDITS: 5, PITY: 100 };
const SPEEDS = [1, 2, 5, 10].map((n) => ({ id: n, name: `${n}×` }));
const BREAKS = { '1 hour': 1, '4 hours': 4, '1 day': 24 };
const AROUND = 12; // steps

export function testTools(app) {
  const { game, news, panels, walker } = app;
  const { guardians, guide, lessons, levels, sphere } = game;
  const give = Object.entries(GIFTS).map(([type, n]) => h(
    'button.btn',
    {
      type: 'button',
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
    levels.xp = levels.need;
    news.levelUp();
  };
  const openAll = () => {
    levels.skipTo(LAST);
    guide.load([]);
  };
  const finishFarms = () => {
    for (const tile of [walker.tile, ...sphere.within(walker.tile, AROUND)]) {
      while (game.canChange(tile)) game.work(tile);
    }
  };
  return fold('Test tools', [
    h('div.row', {}, give),
    levels.on && h('div.row', {}, button('Next level', { icon: 'up', onclick: levelUp }),
      button('All levels', { icon: 'unlock', onclick: openAll })),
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

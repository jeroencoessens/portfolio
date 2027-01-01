/** Saving, and the automatic parts. */
import { Bot, forecast } from '../../js/sim/bot.js';
import { generateWorld } from '../../js/sim/planet/worldgen.js';
import { packSave, parseSave, SaveStore } from '../../js/sim/save.js';
import { Pace } from '../../js/view/pace.js';
import { equal, ok, sphere, world, econ, newGame, opened, stand } from '../kit.js';

export const tests = [
  ['Saving and loading brings back the same game', () => {
    const a = newGame();
    const bot = new Bot(a, 600);
    bot.play();
    const text = packSave(a);
    const save = parseSave(text);
    ok(save, 'the save must be readable');
    const b = opened(save.data, { world: generateWorld(sphere, save.data.seed, save.data.thresholds) });
    equal(b.toSave(), a.toSave(), 'state after loading');
    ok(
      a.reach.every((v, i) => v === b.reach[i]) && a.advisorReach.every((v, i) => v === b.advisorReach[i]),
      'reach after loading',
    );
    equal(b.income.rates(), a.income.rates(), 'income after loading');
    for (const bad of ['', '{}', 'null', '{"app":"field-of-tiles","version":99,"data":{}}', text.slice(0, 200)]) {
      ok(!parseSave(bad), 'broken saves are refused');
    }
    const memory = new Map();
    const store = new SaveStore({
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => memory.set(k, v),
      removeItem: (k) => memory.delete(k),
    });
    ok(store.read(1) === null && store.write(1, a) && store.read(1).data.freed === a.freed, 'slots');
    ok(!store.importText(2, 'nonsense') && store.importText(2, store.exportText(1)), 'import');
    ok(text.length < 40000, `a save after ten minutes is ${text.length} bytes`);
  }],

  ['Damaged saves do not break the game', () => {
    const save = newGame().toSave();
    const g = opened({
      ...save,
      buildings: [[1e9, 'FOREST'], [save.partners[0].tile + 1, 'CASTLE'], ['x', 'FOREST']],
      partners: [...save.partners, { tile: 5 }, { tile: save.partners[0].tile, reach: 2, resource: 'GOLD' }],
      missions: null,
      wildlife: { atlantis: { s: ['x'] } },
    });
    stand(g, save.partners[0].tile, () => false, 5);
    equal(g.partners.size, 1, 'partners');
    equal([...g.buildings.values()], ['PARTNER'], 'buildings');
  }],

  ['The forecast bot makes steady progress', () => {
    const r = forecast({ sphere, world, econ: econ(), minutes: 20 });
    ok(r.freed > 30, `only ${r.freed} tiles after 20 minutes`);
    ok(Object.values(r.game.resources).every(Number.isFinite), 'resources must stay numbers');
    ok(r.milestones['First Advisor'] < 600, 'an Advisor should be possible within ten minutes');
    const slow = econ();
    slow.farm.hitInterval = 2;
    ok(forecast({ sphere, world, econ: slow, minutes: 20 }).freed < 0.8 * r.freed, 'slow farms mean slow progress');
  }],

  ['Without debt the forecast bot earns its insight first', () => {
    const e = econ();
    e.liberation.allowDebt = false;
    const { samples, freed } = forecast({ sphere, world, econ: e, minutes: 12 });
    ok(samples.every((p) => p.PITY >= 0), 'insight went below zero');
    ok(freed > 40, `freed ${freed}`);
  }],

  ['Automatic graphics: a step that does not help is undone', () => {
    const log = [];
    const pace = new Pace(
      ['pixels', 'shadows'].map((name) => ({ apply: () => log.push(name), undo: () => log.push(`undo ${name}`) })),
    );
    const measure = (ms, times = 1) => {
      for (let i = 0; i < 120 * times; i++) pace.add(ms);
    };
    measure(12, 5);
    equal(log, [], 'fast');
    measure(40);
    measure(20, 3);
    equal(log, ['pixels'], 'the first step helped');
    measure(33);
    measure(33);
    equal(log, ['pixels', 'shadows', 'undo shadows'], 'the second step did not');
    measure(33, 20);
    equal(log.length, 3, 'then it rests');
    measure(33);
    equal(log.at(-1), 'shadows', 'and tries again later');
  }],
];

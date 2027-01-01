/** Names, texts and numbers on screen, and the Economy Lab. */
import { BUILD_ORDER, BUILDINGS, STYLES } from '../../js/config/buildings.js';
import {
  applyChanges, differences, fill, getChanges, getPath, OUR_CHANGES, STANDARD, UNITY_ECONOMY,
} from '../../js/config/economy.js';
import { FACTS, SOURCES, TOPICS } from '../../js/config/facts.js';
import { LAWS } from '../../js/config/laws.js';
import { LESSONS, REGIONS } from '../../js/config/regions.js';
import { HINTS, TUTORIAL } from '../../js/config/texts.js';
import { PRESETS, TUNABLES } from '../../js/config/tunables.js';
import { ICONS } from '../../js/ui/kit/icons.js';
import { makeLink, readChanges, readLink } from '../../js/ui/menus/lab/share.js';
import { equal, ok, econ, newGame, farmInReach } from '../kit.js';

export const tests = [
  ['Economy changes can be exported, imported and rejected', () => {
    const e = econ();
    equal(getChanges(e), {}, 'no changes at first');
    const ignored = applyChanges(
      {
        'farm.hits': 4, 'build.inside.FOREST.cost': 10, 'liberation.allowDebt': false, 'farm.nope': 1, farm: 3,
        'farm.hitInterval': 'x',
      },
      e,
    );
    equal(getChanges(e), { 'farm.hits': 4, 'liberation.allowDebt': false, 'build.inside.FOREST.cost': 10 });
    equal(ignored.sort(), ['farm', 'farm.hitInterval', 'farm.nope']);
    const g = newGame({ e });
    const t = farmInReach(g);
    equal(g.farms.hitsLeft(t), 4, 'the running game uses the new value');
    g.econ.farm.hits = 9;
    equal(g.farms.hitsLeft(t), 9, 'and follows later changes');
    equal(differences(OUR_CHANGES), 0, 'the standard numbers');
    equal(differences({ ...STANDARD, 'farm.hits': -1, 'pity.perTick': -1 }), 2, 'two of your own');
  }],

  ['Every building and fact is complete', () => {
    for (const type of Object.keys(UNITY_ECONOMY.build.inside)) {
      ok(BUILDINGS[type] && BUILD_ORDER.includes(type), `${type} is missing in buildings.js`);
    }
    for (const [type, styles] of Object.entries(STYLES)) {
      equal(styles[0], type, 'the building itself is the first style');
      ok(styles.every((style) => BUILDINGS[style]?.about), `a style of ${type} has no text`);
    }
    for (const f of FACTS) {
      ok(f.source in SOURCES && f.topic in TOPICS, `fact ${f.id} has no source or no subject`);
    }
    const animals = [...new Set(REGIONS.flatMap((r) => r.species))]; // the cat lives in two of them
    equal(new Set(animals.map((s) => s.id)).size, animals.length, 'species ids must be unique');
  }],

  ['The Economy Lab shows every number, and every preset is valid', () => {
    const leaves = [];
    const collect = (o, path = '') => {
      for (const [k, v] of Object.entries(o)) {
        const p = path ? `${path}.${k}` : k;
        if (v && typeof v === 'object') collect(v, p);
        else if (typeof v !== 'string' && k !== 'daily') leaves.push(p);
      }
    };
    collect(UNITY_ECONOMY);
    const items = TUNABLES.flatMap((g) => g.items);
    equal(leaves.filter((p) => !items.some((i) => i[0] === p)), [], 'numbers without a slider');
    equal(items.map((i) => i[0]).filter((p) => !leaves.includes(p)), [], 'sliders without a number');
    equal(new Set(items.map((i) => i[0])).size, items.length, 'unique sliders');
    for (const [path, , min, max] of items) {
      const v = Number(getPath(UNITY_ECONOMY, path));
      ok(v >= min && v <= max, `${path} = ${v} does not fit its slider`);
    }
    for (const p of PRESETS) {
      const target = econ();
      equal(applyChanges(p.changes, target), [], `${p.name}: unknown entries`);
      equal(Object.keys(getChanges(target)).sort(), Object.keys(p.changes).sort(), `${p.name}: entries equal to Unity`);
    }
  }],

  ['Icons in texts exist', () => {
    const texts = JSON.stringify([BUILDINGS, LESSONS, LAWS, HINTS, TUTORIAL]);
    const names = texts.match(/:[A-Za-z]+:/g).map((name) => name.slice(1, -1));
    ok(names.length > 10);
    equal(names.filter((name) => !(name in ICONS)), []);
  }],

  ['Texts show the current numbers', () => {
    const e = econ();
    e.income.interval = 45;
    ok(fill(TUTORIAL.grow.done, e).includes('every 45 seconds'), 'tutorial text');
    const texts = [HINTS, TUTORIAL, LESSONS].flatMap((group) => Object.values(group).flatMap((t) => Object.values(t)));
    for (const t of texts) equal(fill(t, e).match(/\{(?!n\})[^}]*\}/g), null, t);
  }],

  ['Hints and tutorial steps are short on screen and explained in the help menu', () => {
    for (const [id, { title, text }] of Object.entries(HINTS)) {
      ok(title.length <= 26 && text, `hint ${id} fits on one line of a phone and has a text`);
    }
    for (const [id, step] of Object.entries(TUTORIAL)) {
      ok(step.title && step.text, `step ${id} is in the help menu`);
      for (const part of ['go', 'act', 'need', 'done']) {
        ok(fill(step[part] ?? '').replace(/<.*?>/g, '').length <= 36, `${id}.${part} is one line`);
      }
    }
  }],

  ['Links carry an economy and a planet', () => {
    const setup = { changes: { 'farm.hits': 3, 'liberation.allowDebt': false }, seed: -12345, divisions: 75 };
    const url = makeLink(setup, 'https://example.org/game/?a=1#old');
    ok(url.startsWith('https://example.org/game/?a=1#play='), url);
    equal(readLink(url), setup, 'link');
    equal(readChanges(url), setup.changes, 'changes from a link');
    equal(readChanges('{"farm.hits": 4}'), { 'farm.hits': 4 }, 'changes from JSON');
    for (const bad of ['', 'hello', '[1]', '#play=%%', '#play=aGVsbG8']) equal(readChanges(bad), null, `"${bad}"`);
    equal(readLink(makeLink({ changes: [1], seed: 1.5, divisions: 9999 }, 'x')), { changes: {} }, 'nonsense values');
  }],
];

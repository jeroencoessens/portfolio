/** What a day brings: income, nature, friends, somebody to talk with, and a few small things to do. */
import { h, setText } from '../dom.js';
import { duration } from '../format.js';
import { icon } from '../icons.js';
import {
  amounts, iconButton, item, marks, meter, section, setMarks, setMeter, sign, soft, sourceLine,
} from '../parts.js';
import { picture } from '../pictures.js';
import { effect, friendRows, goButton, later, personRow, requestRow } from './rows.js';
import { ACTIONS, BUILDINGS } from '../../config/content.js';
import { GOALS, QUESTIONS, goalText } from '../../config/daily.js';

const NEAR = 12; // steps to a tile for a wild place
const REFRESH = 0.25; // seconds

function away({ days }) {
  if (!days.away || !Object.keys(days.away.gain).length) return null;
  const { seconds, gain } = days.away;
  return h(
    'div.box',
    {},
    h('b', {}, `While you were away for ${duration(seconds)}`),
    h('div.row', {}, amounts(gain, { sign: true })),
    seconds > days.hours * 3600 && soft(`Your land earns for up to ${days.hours} hours.`),
  );
}

/** @param {(() => void)[]} live what has to be called again and again */
function nature(app, live) {
  const { game, walker } = app;
  const { days, econ, wild } = game;
  const rows = [...wild.places.values()].sort((a, b) => wild.left(a) - wild.left(b)).map((place) => {
    const { name } = BUILDINGS[place.type];
    const image = picture('building', place.type);
    if (place.guest) return item(image, name, effect('photo'), { action: goButton(app, place.tile, name, 'go') });
    const bar = meter(), left = h('span.small.soft');
    live.push(() => {
      setText(left, duration(wild.left(place)));
      setMeter(bar, wild.progress(place.tile));
    });
    return item(image, name, bar, { action: left });
  });
  if (wild.room) {
    const site = game.nearest(walker.tile, (t) => game.isSite(t) && game.reach[t] > 0, NEAR);
    rows.push(item(sign('leaf'), 'Leave a tile to nature', null, {
      action: site !== undefined && goButton(app, site, 'a green tile', 'go'),
    }));
  }
  const next = [econ.wild.thirdPlaceDay, econ.wild.fourthPlaceDay].find((day) => day > days.count);
  return section('Wild places', `${wild.places.size} / ${wild.limit}`, rows, next && later(next));
}

/** Who asks for something, and somebody to talk with. */
function people(app) {
  const { requests, talks } = app.game;
  const { visitor } = talks;
  const waiting = [visitor && !visitor.done && visitor, talks.next()].filter(Boolean);
  return section(
    'They wait for you',
    '',
    requests.open.map((o) => requestRow(app, o)),
    waiting.map((who) => personRow(app, who)),
  );
}

const goals = ({ days }) => section('Goals', '', h('div.box', {}, days.goals.map((goal) => {
  const { kind, progress, target } = goal, done = progress >= target;
  return h(
    `div.goalrow${done ? '.done' : ''}`,
    { title: goalText(goal) },
    icon(GOALS[kind].icon),
    h('b', {}, GOALS[kind].name),
    meter(progress / target),
    done ? icon('check') : h('span.small', {}, `${progress} / ${target}`),
  );
})));

function question({ days }) {
  const q = QUESTIONS.find(({ id }) => id === days.question?.id);
  if (!q) return null;
  const { choice } = days.question;
  const open = choice === null;
  const tone = (i) => (open ? '' : i === q.answer ? '.right' : i === choice ? '.wrong' : '');
  return section(
    'What do you think?',
    '',
    h('p', {}, q.ask),
    h('div.answers', {}, q.options.map((text, i) => h(
      `button.btn${tone(i)}`,
      { type: 'button', disabled: !open, onclick: () => days.answer(i) },
      text,
    ))),
    !open && h(
      `div.box.${choice === q.answer ? 'right' : 'almost'}`,
      {},
      h('b', {}, choice === q.answer ? 'Yes!' : 'Almost!'),
      h('p', {}, q.text),
      sourceLine(q.source),
    ),
  );
}

function realLife({ game: { days }, panels }) {
  const acted = marks();
  setMarks(acted, ACTIONS.length, days.acted.size);
  return section(
    'In real life',
    '',
    item(sign('leaf'), 'I ate plant-based', days.meals > 0 && effect('leaf', String(days.meals)), {
      action: days.ate
        ? h('span.passed', { role: 'img', 'aria-label': 'Done' }, icon('check'))
        : iconButton('check', 'I had a plant-based meal today', { tone: 'go', onclick: () => days.eat() }),
    }),
    item(sign('VOTES'), 'Take action', acted, {
      action: iconButton('next', 'Take action', { onclick: () => panels.open('board', { from: { menu: 'today' } }) }),
    }),
  );
}

export function today(app) {
  const { game } = app;
  const { days, requests, talks, wild } = game;
  const { count } = days;
  let held = false; // a finger is on a button, so leave that button where it is
  let live = [], drawn = '', wait = 0;
  const release = () => { held = false; };
  const stack = h('div.stack', {
    onpointerdown: () => { held = true; },
    onpointerup: release,
    onpointercancel: release,
    onpointerleave: release,
  });

  function draw() {
    const pressed = stack.contains(document.activeElement);
    live = [];
    stack.replaceChildren(...[
      away(game),
      goals(game),
      people(app),
      nature(app, live),
      section('Friends', '', friendRows(app, { menu: 'today' })),
      question(game),
      realLife(app),
    ].filter(Boolean));
    if (pressed) stack.closest('.sheet')?.querySelector('h2').focus({ preventScroll: true }); // that button is gone
  }

  function update(dt = 0) {
    wait -= dt;
    if (wait > 0) return;
    wait = REFRESH;
    const state = JSON.stringify([
      [...wild.places.values()].map((p) => [p.tile, Boolean(p.guest)]), wild.limit,
      days.count, [...days.visited], days.goals, days.question, days.ate, days.acted.size,
      requests.open, talks.visitor?.id, talks.count,
    ]);
    if (state !== drawn && !held) {
      drawn = state;
      draw();
    }
    for (const run of live) run();
  }
  update();
  return {
    title: `Day ${count}`,
    body: stack,
    update,
    closed() {
      days.away = null; // read once
    },
  };
}

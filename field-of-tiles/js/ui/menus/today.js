/** What a day brings: income, nature, friends, somebody to talk with, and a few small things to do. */
import { h, button, setText } from '../dom.js';
import { duration } from '../format.js';
import { icon } from '../icons.js';
import { amounts, item, meter, section, setMeter, sign, soft, sourceLine } from '../parts.js';
import { picture } from '../pictures.js';
import { friendRows, personRow } from './rows.js';
import { BUILDINGS } from '../../config/content.js';
import { QUESTIONS, goalText } from '../../config/daily.js';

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
  const { game, trip, walker } = app;
  const { days, econ, wild } = game;
  const rows = [...wild.places.values()].sort((a, b) => wild.left(a) - wild.left(b)).map((place) => {
    const { name } = BUILDINGS[place.type];
    const image = picture('building', place.type);
    if (place.guest) {
      const go = () => trip.guideTo(place.tile);
      return item(image, name, h('p.small', {}, 'Someone moved in!'), {
        action: button('Go', { tone: 'go', 'aria-label': `Go to the ${name}`, onclick: go }),
      });
    }
    const bar = meter(), left = h('span.small.soft');
    live.push(() => {
      setText(left, duration(wild.left(place)));
      setMeter(bar, wild.progress(place.tile));
    });
    return item(image, name, bar, { action: left });
  });
  if (wild.room) {
    const site = game.nearest(walker.tile, (t) => game.isSite(t) && game.reach[t] > 0, NEAR);
    const title = wild.places.size ? 'Room for more' : 'Leave a tile to nature';
    rows.push(item(sign('leaf'), title, soft('Any green tile near a Partner will do.'), {
      action: site !== undefined && button('Show me', { tone: 'go', onclick: () => trip.guideTo(site) }),
    }));
  }
  const next = [econ.wild.thirdPlaceDay, econ.wild.fourthPlaceDay].find((day) => day > days.count);
  const more = next && soft(`Day ${next} brings room for one more.`);
  return section('Wild places', `${wild.places.size} of ${wild.limit}`, rows, more);
}

function people(app) {
  const { talks } = app.game;
  const { visitor } = talks;
  const waiting = [visitor && !visitor.done && visitor, talks.next()].filter(Boolean);
  return section(
    'Someone to talk with',
    `${talks.met} of ${talks.farmers.length}`,
    waiting.map((who) => personRow(app, who)),
    h('div.row', {}, button('Travel', { icon: 'travel', onclick: () => app.panels.open('travel') })),
  );
}

const goals = ({ days }) => section('Goals', '', days.goals.map((goal) => {
  const { progress, target } = goal;
  const done = progress >= target;
  return h(
    `div.goalrow${done ? '.done' : ''}`,
    {},
    h('i', {}, done && icon('check')),
    h('span', {}, goalText(goal)),
    target > 1 && h('span.small.soft', {}, `${progress} / ${target}`),
  );
}));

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
    !open && h('p', {}, choice === q.answer ? 'Yes! ' : 'Not quite. ', q.text),
    !open && sourceLine(q.source),
  );
}

const meal = ({ days }) => section(
  'In real life',
  days.meals > 0 && `${days.meals} so far`,
  h(
    'div.row.between',
    {},
    h('p', {}, 'A plant-based meal today?'),
    days.ate
      ? h('span.row', {}, icon('check'), h('b', {}, 'Lovely'))
      : button('I had one', { tone: 'go', onclick: () => days.eat() }),
  ),
  !days.meals && soft('Nobody checks this. It is up to you.'),
);

export function today(app) {
  const { game } = app;
  const { days, talks, wild } = game;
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
      nature(app, live),
      section('Friends', '', friendRows(app, { menu: 'today' })),
      people(app),
      goals(game),
      question(game),
      meal(game),
    ].filter(Boolean));
    if (pressed) stack.closest('.sheet')?.querySelector('h2').focus({ preventScroll: true }); // that button is gone
  }

  function update(dt = 0) {
    wait -= dt;
    if (wait > 0) return;
    wait = REFRESH;
    const state = JSON.stringify([
      [...wild.places.values()].map((p) => [p.tile, Boolean(p.guest)]), wild.limit,
      days.count, [...days.visited], days.goals, days.question, days.ate, talks.visitor?.id, talks.count,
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
    about: count > 1 ? 'Good to see you again.' : 'Nature also grows while you are away.',
    body: stack,
    update,
    closed() {
      days.away = null; // read once
    },
  };
}

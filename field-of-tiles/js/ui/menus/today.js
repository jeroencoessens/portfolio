/** What a day brings: a few goals, everybody who waits for you, what grows, and something for real life. */
import { h, put } from '../kit/dom.js';
import { duration, full } from '../kit/format.js';
import { icon } from '../kit/icons.js';
import { amount, amounts, card, cards, entry, marks, meter, section, sign, soft } from '../kit/parts.js';
import { picture } from '../kit/pictures.js';
import { closed, friendCard, later, personCard, requestCard, rollCard, wildCard } from './cards.js';
import { GOALS, goalText } from '../../config/daily.js';

const NEAR = 12; // steps to a tile for a wild place
const REFRESH = 0.25; // seconds
const FROM = { menu: 'today' };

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

/** The next star here, which opens the page of the region. */
function nextStar({ game: { atlas, stars }, panels, walker }) {
  const region = atlas.region(walker.tile), next = stars.open && stars.next(region);
  if (!next) return null;
  const { icon: sign, progress, target } = next;
  return h(
    'button.goalrow',
    { title: 'The next star', onclick: () => panels.open('region', { region, from: FROM }) },
    picture('thing', 'STAR'),
    icon(sign),
    meter(progress / target),
    h('span.small', {}, `${full(progress)} / ${full(target)}`),
  );
}

const isDone = ({ progress, target }) => progress >= target;
function goalRow(goal) {
  const { kind, progress, target } = goal, done = isDone(goal);
  return h(
    `div.goalrow${done ? '.done' : ''}`,
    { title: goalText(goal) },
    icon(GOALS[kind].icon),
    h('b', {}, GOALS[kind].name),
    meter(progress / target),
    done ? icon('check') : h('span.small', {}, `${progress} / ${target}`),
  );
}
/** What all of them bring together. */
function prize({ days: { goals }, econ: { daily } }) {
  const done = goals.filter(isDone).length, steps = marks(goals.length, done);
  return h('div.goalrow', { title: 'For all goals of today' }, icon('today'), h('b', {}, 'All'), steps,
    done < goals.length ? amount('CREDITS', daily.goalCredits, { sign: true }) : icon('check'));
}
const goals = (app) => h('div.box', {}, app.game.days.goals.map(goalRow),
  app.game.levels.has('CREDITS') && prize(app.game), nextStar(app));

/** Everybody you can do something for right now. */
function waiting(app) {
  const { game: { days, levels, requests, rolls, talks, wild }, panels } = app;
  const { visitor } = talks, next = levels.has('travel') && talks.next(); // that one lives far away
  const list = [
    rolls.bag.slice(-1).map((roll) => rollCard(app, roll)), // the newest
    requests.open.map((o) => requestCard(app, o)),
    [visitor && !visitor.done && visitor, next].filter(Boolean).map((who) => personCard(app, who)),
    wild.guests.map((place) => wildCard(app, place)),
    days.friends.filter((id) => days.canVisit(id)).map((id) => friendCard(app, id, FROM)),
    days.question?.choice === null && card(sign('help'), 'What do you think?', null, {
      kind: 'waits', sign: 'talk', tone: 'go', onclick: () => panels.open('question', { from: FROM }),
    }),
  ].flat().filter(Boolean);
  return list.length > 0 && section('Waiting for you', '', cards(list));
}

/** @param {(() => void)[]} live what has to be called again and again */
function nature(app, live) {
  const { game, panels, trip, walker: { tile } } = app;
  const { days, econ, wild } = game;
  const growing = [...wild.places.values()].filter((p) => !p.guest).sort((a, b) => wild.left(a) - wild.left(b));
  const list = growing.map((place) => wildCard(app, place, live));
  if (wild.room) {
    const site = game.nearest(tile, (t) => game.buildings.isSite(t) && game.reach[t] > 0, NEAR);
    const go = site === tile ? () => panels.open('build') : () => trip.guideTo(site);
    const plant = { sign: site === tile ? 'build' : 'walk', tone: 'go', onclick: go };
    list.push(card(sign('plus'), 'Leave a tile to nature', null, site === undefined ? {} : plant));
  }
  const next = [econ.wild.thirdPlaceDay, econ.wild.fourthPlaceDay].find((day) => day > days.count);
  if (next) list.push(later(next));
  return section('Wild places', `${wild.places.size} / ${wild.limit}`, cards(list));
}

const realLife = ({ panels }) =>
  section('In real life', '', entry('act', 'Activism', () => panels.open('activism', { from: FROM })));

export function today(app) {
  const { game } = app;
  const { days, levels, requests, rolls, talks, wild } = game;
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
    /** Its own part, or its place until it opens. */
    const part = (id, make) => (levels.has(id) ? make() : levels.soon(id) && closed(app, id, FROM));
    put(stack, away(game), goals(app), waiting(app), part('wild', () => nature(app, live)), realLife(app));
    if (pressed) stack.closest('.sheet')?.querySelector('h2').focus({ preventScroll: true }); // that button is gone
  }

  function update(dt = 0) {
    wait -= dt;
    if (wait > 0) return;
    wait = REFRESH;
    const state = JSON.stringify([
      [...wild.places.values()].map((p) => [p.tile, Boolean(p.guest)]), wild.limit,
      days.count, [...days.visited], days.goals, days.question,
      requests.open, rolls.bag, talks.visitor?.id, talks.count,
    ]);
    if (state !== drawn && !held) {
      drawn = state;
      draw();
    }
    for (const run of live) run();
  }
  update();
  return {
    title: `Day ${days.count}`,
    body: stack,
    update,
    closed() {
      days.away = null; // read once
    },
  };
}

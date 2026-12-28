/** The daily loop in one menu: what came in, what grows, who waits for you, and a few small things to do. */
import { h, button, amount, duration, setText } from './dom.js';
import { icon } from './icons.js';
import { sourceLine } from './source.js';
import { farmerRow } from './talk.js';
import { portrait, closeStudio } from '../view/portraits.js';
import { BUILDINGS } from '../config/content.js';
import { FRIENDS, QUESTIONS, goalText } from '../config/daily.js';

const friendOf = (id) => FRIENDS.find((f) => f.id === id);
/** One heart for every day you visited. */
const hearts = (n, all) => h('span.hearts', { role: 'img', 'aria-label': `${n} of ${all} hearts` }, Array.from({ length: all }, (_, i) => h(i < n ? 'i.on' : 'i', {}, icon('heart'))));

/** Your friends from the farms, in the menus "Today" and "Rescued animals". `from` is that menu. */
export function friendRows(app, from) {
  const { days } = app.game;
  const rows = days.friends.map((id) => {
    const { name, animal, story } = friendOf(id);
    const fresh = days.canVisit(id);
    return h('div.item', {}, h('img', { src: portrait('animal', animal), alt: '' }), h('div', {}, h('b', {}, name), hearts(days.trust[id], story.length)),
      button(fresh ? 'Visit' : 'Again', { tone: fresh ? 'go' : '', 'aria-label': `Visit ${name}`, onclick: () => app.panels.open('friend', { id, from }) }));
  });
  if (days.nextFriend) rows.push(h('p.small.soft', {}, `Someone new arrives on day ${days.count + days.nextFriend}.`));
  return rows;
}

/** A visit: the next part of the story, and something true about animals like this one. */
export function friend(app, { id, from = 'today' }) {
  const { days, econ } = app.game;
  const { name, animal, story } = friendOf(id);
  const first = days.visit(id);
  const known = days.trust[id];
  const { text, fact, source } = story[Math.max(0, known - 1)];
  return {
    title: name,
    brief: true,
    body: [
      h('div.meet', {}, h('img', { src: portrait('animal', animal), alt: '' }), h('div', {}, hearts(known, story.length), first && amount('PITY', econ.daily.visitPity, { sign: true }))),
      h('p', {}, text),
      h('div.box', {}, h('b', {}, 'In real life'), h('p', {}, fact), sourceLine(source)),
      known > 1 && h('details', {}, h('summary', {}, 'The story so far'), h('div.inside', {}, story.slice(0, known - 1).map((s) => h('p.small', {}, s.text, ' ', h('span.soft', {}, s.fact))))),
      h('div.row.between', {}, button('Back', { icon: 'back', onclick: () => app.panels.open(from) }), h('span.small.soft', {}, known < story.length ? 'More tomorrow' : `${name} trusts you`)),
    ],
    closed: closeStudio,
  };
}

export function today(app) {
  const { game } = app;
  const { days, wild, econ } = game;
  let held = false; // a finger is on a button, so leave that button where it is
  const release = () => { held = false; };
  const stack = h('div.stack', { onpointerdown: () => { held = true; }, onpointerup: release, onpointercancel: release, onpointerleave: release });
  let clocks = [];
  let drawn = '', wait = 0;
  const section = (title, note, ...children) => h('section', {}, h('div.row.between', {}, h('h3', {}, title), note && h('span.small.soft', {}, note)), children);

  function away() {
    const gain = Object.entries(days.away?.gain ?? {});
    return gain.length > 0 && h('div.box', {}, h('b', {}, `While you were away for ${duration(days.away.seconds)}`), h('div.row', {}, gain.map(([type, n]) => amount(type, n, { sign: true }))),
      days.away.seconds > days.hours * 3600 && h('p.small.soft', {}, `Your land earns for up to ${days.hours} hours.`));
  }

  function nature() {
    const rows = [...wild.places.values()].sort((a, b) => wild.left(a) - wild.left(b)).map((place) => {
      const { name } = BUILDINGS[place.type];
      const img = h('img', { src: portrait('building', place.type), alt: '' });
      if (place.guest) return h('div.item', {}, img, h('div', {}, h('b', {}, name), h('p.small', {}, 'Someone moved in!')), button('Go', { tone: 'ready', 'aria-label': `Go to the ${name}`, onclick: () => app.goTo(place.tile) }));
      const bar = h('div.progress', {}, h('i')), text = h('span.small.soft');
      clocks.push({ place, bar, text });
      return h('div.item', {}, img, h('div', {}, h('b', {}, name), bar), text);
    });
    if (wild.room) {
      const site = game.nearest(app.walker.tile, (t) => game.isSite(t) && game.reach[t] > 0, 12);
      rows.push(h('div.item', {}, h('span.spot', {}, icon('leaf')), h('div', {}, h('b', {}, wild.places.size ? 'Room for more' : 'Leave a tile to nature'), h('p.small.soft', {}, 'Any freed tile will do.')),
        site !== undefined && button('Show me', { onclick: () => app.goTo(site) })));
    }
    const next = [econ.wild.thirdPlaceDay, econ.wild.fourthPlaceDay].find((day) => day > days.count);
    return section('Wild places', `${wild.places.size} of ${wild.limit}`, rows, next && h('p.small.soft', {}, `Day ${next} brings room for one more.`));
  }

  function farmers() {
    const { talks } = game;
    const next = talks.next();
    return section('Farmers', `${talks.met} of ${talks.farmers.length}`, next && farmerRow(app, next, 'today'), h('div.row', {}, button('Go anywhere', { icon: 'travel', onclick: () => app.panels.open('travel') })));
  }

  function goals() {
    return section('Goals', '', days.goals.map((goal) => {
      const { progress, target } = goal;
      const done = progress >= target;
      return h(`div.goalrow${done ? '.done' : ''}`, {}, h('i', {}, done && icon('check')), h('span', {}, goalText(goal)), target > 1 && h('span.small.soft', {}, `${progress} / ${target}`));
    }));
  }

  function question() {
    const q = QUESTIONS.find(({ id }) => id === days.question?.id);
    if (!q) return null;
    const { choice } = days.question;
    const open = choice === null;
    return section('What do you think?', '', h('p', {}, q.ask),
      h('div.answers', {}, q.options.map((text, i) => h(`button.btn${open ? '' : i === q.answer ? '.go' : i === choice ? '.wrong' : ''}`, { type: 'button', disabled: !open, onclick: () => days.answer(i) }, text))),
      !open && h('div', {}, h('p', {}, choice === q.answer ? 'Yes! ' : 'Not quite. ', q.text), sourceLine(q.source)));
  }

  function meal() {
    return section('In real life', days.meals > 0 && `${days.meals} so far`, h('div.row.between', {}, h('p', {}, 'A plant-based meal today?'),
      days.ate ? h('span.row', {}, icon('check'), h('b', {}, 'Lovely')) : button('I had one', { tone: 'gold', onclick: () => days.eat() })), !days.meals && h('p.small.soft', {}, 'Nobody checks this. It is up to you.'));
  }

  function draw() {
    clocks = [];
    stack.replaceChildren(...[away(), nature(), section('Friends', '', friendRows(app, 'today')), farmers(), goals(), question(), meal()].filter(Boolean));
  }

  function update(dt = 0) {
    wait -= dt;
    if (wait > 0) return;
    wait = 0.25;
    const state = JSON.stringify([[...wild.places.values()].map((p) => [p.tile, Boolean(p.guest)]), wild.limit, days.count, [...days.visited], days.goals, days.question, days.ate]);
    if (state !== drawn && !held) {
      const typing = stack.contains(document.activeElement);
      drawn = state;
      draw();
      if (typing) stack.closest('.sheet')?.querySelector('h2').focus({ preventScroll: true }); // the button you pressed is gone
    }
    for (const { place, bar, text } of clocks) {
      setText(text, duration(wild.left(place)));
      bar.firstChild.style.width = `${Math.round(100 * wild.progress(place.tile))}%`;
    }
  }
  update();
  return {
    title: `Day ${days.count}`,
    about: days.count > 1 ? 'Good to see you again.' : 'Nature also grows while you are away.',
    body: stack,
    update,
    closed() {
      days.away = null; // read once
      closeStudio();
    },
  };
}

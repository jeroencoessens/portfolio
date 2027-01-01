/** One region: how much of it is free, its stars, who and what you find there, and its laws. */
import { h, button, put } from '../kit/dom.js';
import { full } from '../kit/format.js';
import { icon } from '../kit/icons.js';
import {
  amounts, cards, choice, fold, hero, iconButton, meter, priceButton, section,
} from '../kit/parts.js';
import { fromSpace, picture } from '../kit/pictures.js';
import { closed, guardianCard, lessonRow, personCard } from './cards.js';
import { laws as lawPart } from './laws.js';
import { REGIONS } from '../../config/regions.js';
import { LAWS } from '../../config/laws.js';

const PARTNERS = 5; // of your own, the largest first
const SPACE = 320; // pixels of the picture

/** Medals to look at one by one: what it takes, and what it brings. */
function starPart({ game: { econ, stars } }, id) {
  const box = h('div.box');
  function tell(star) {
    const { earned, goal, done, progress, target } = star;
    const text = (earned ? done : goal).replace('{n}', full(target));
    put(
      box,
      h('div.row.between', {}, h('b', {}, text), earned
        ? h('span.passed', { role: 'img', 'aria-label': 'Done' }, icon('check'))
        : h('span.small', {}, `${full(progress)} / ${full(target)}`)),
      !earned && meter(progress / target),
      !earned && h('div.row', {}, amounts({ CREDITS: econ.stars.credits }, { sign: true })),
    );
  }
  const all = stars.of(id), first = stars.next(id) ?? all[0];
  const medals = all.map((star) => ({
    id: star.id,
    name: [picture('thing', star.earned ? 'STAR' : 'NO_STAR', star.earned ? 'Earned' : 'Not yet'), icon(star.icon)],
  }));
  tell(first);
  const pick = (chosen) => tell(all.find((s) => s.id === chosen));
  return [choice('Stars', medals, first.id, pick, 'pictures.medals'), box];
}

/** Your home, the cities and your largest Partners: a tap takes you there. */
function placeButtons({ game: { atlas, tutorial }, trip }, id) {
  const inHere = (tile) => atlas.region(tile) === id;
  const place = (name, sign, tile) =>
    button(name, { icon: sign, 'aria-label': `Go to ${name}`, onclick: () => trip.goTo(tile) });
  return h('div.places', {}, [
    inHere(tutorial.home) && place('Home', 'home', tutorial.home),
    atlas.cities.filter((c) => c.region === id).map((c) => place(c.name, 'travel', c.tile)),
    atlas.partners.filter((p) => inHere(p.tile)).slice(0, PARTNERS)
      .map((p) => place(atlas.where(p.tile), 'partner', p.tile)),
  ]);
}

/**
 * The laws, and what stands at the bottom of the page: go there, or pass the chosen law.
 * @param {{name:string, tile:number}|false|undefined} goal where to fly to
 */
function lawsAndFoot(app, id, goal) {
  const { game: { laws, resources }, trip } = app;
  const isPassed = (law) => laws.in(id).includes(law);
  let chosen = laws.ready(id) ? LAWS.find((l) => !isPassed(l.id)).id : null, buy = null;
  const foot = h('div');
  const part = lawPart(app, id, chosen, (picked) => {
    chosen = picked;
    draw();
  });

  function pass() {
    if (!laws.pass(id, chosen)) return;
    part.draw(chosen); // now with a tick
    draw();
    foot.closest('.sheet')?.querySelector('.box.fact')?.scrollIntoView({ block: 'nearest' });
  }
  function draw() {
    buy = null;
    if (chosen && laws.regions.includes(id) && !isPassed(chosen)) {
      const { name, image } = LAWS.find((l) => l.id === chosen);
      buy = priceButton(`Pass “${name}”`, pass, { lines: [picture(...image), 'Pass'] });
    }
    const title = goal && `Fly to ${goal.name}`, onclick = () => trip.goTo(goal.tile);
    put(foot, goal && (buy ? iconButton('plane', title, { onclick })
      : button(title, { tone: 'go', icon: 'plane', onclick })), buy?.el);
    update();
  }
  function update() {
    if (!buy) return;
    const price = laws.price(id);
    buy.set({ VOTES: price }, resources, resources.VOTES >= price);
  }
  draw();
  return { tally: part.tally, lawList: part.body, foot, update };
}

/** @param {{region:string}} o */
export function region(app, { region: id }) {
  const { game: { atlas, guardians, laws, levels, lessons, regions, stars, talks }, view, walker } = app;
  const from = { menu: 'region', region: id };
  const people = talks.people.filter((who) => (who.region ?? atlas.region(who.tile)) === id);
  const found = levels.has('guardians') ? guardians.list.filter((g) => g.region === id) : [];
  const goal = atlas.region(walker.tile) !== id &&
    (people.find((who) => talks.waits(who)) ?? atlas.cities.find((c) => c.region === id));
  const { tally, lawList, foot, update } = lawsAndFoot(app, id, goal);
  const freed = regions.freed[id], all = regions.farms(id);
  const lawful = laws.ready(id); // otherwise they are for later
  return {
    title: REGIONS.find((r) => r.id === id).name,
    from: { menu: 'travel', at: id },
    body: [
      h(
        'div.box.space',
        {},
        fromSpace(view, regions.view(id), SPACE),
        h('div', {}, hero(full(freed), `/ ${full(all)}`, { icon: 'liberate', title: 'Tiles freed' }),
          meter(all ? freed / all : 0)),
      ),
      stars.open && h('section', {}, starPart(app, id)),
      lawful && section('Laws', tally, lawList),
      (people.length > 0 || found.length > 0) && section('Who lives here', '', cards(
        people.map((who) => personCard(app, who, { from })), found.map((g) => guardianCard(app, g)),
      )),
      section('Places', '', placeButtons(app, id)),
      !lawful && levels.has('laws') && fold(['Laws', tally], lawList),
      ['laws', 'stars'].filter((what) => levels.soon(what)).map((what) => closed(app, what, from)),
      lessonRow(app.game, id, !lessons.known.has(id) && 'Talk with a farmer here'),
    ],
    foot,
    update,
  };
}

/** One region: how much of it is free, its stars, who and what you find there, and its laws. */
import { h, button } from '../dom.js';
import { full } from '../format.js';
import { icon } from '../icons.js';
import {
  amounts, cards, choice, fold, hero, iconButton, meter, priceButton, section,
} from '../parts.js';
import { fromSpace, picture } from '../pictures.js';
import { closed, guardianCard, lessonRow, personCard } from './cards.js';
import { laws as lawPart } from './laws.js';
import { REGIONS } from '../../config/content.js';
import { LAWS } from '../../config/laws.js';

const PARTNERS = 5; // of your own, the largest first
const SPACE = 320; // pixels of the picture

/** Medals to look at one by one: what it takes, and what it brings. */
function starPart({ game: { econ, stars } }, id) {
  const box = h('div.box.aim');
  function tell(star) {
    const { earned, goal, done, progress, target } = star;
    const text = (earned ? done : goal).replace('{n}', full(target));
    box.replaceChildren(...[
      h('div.row.between', {}, h('b', {}, text), earned
        ? h('span.passed', { role: 'img', 'aria-label': 'Done' }, icon('check'))
        : h('span.small', {}, `${full(progress)} / ${full(target)}`)),
      !earned && meter(progress / target),
      !earned && h('div.row', {}, amounts({ CREDITS: econ.stars.credits }, { sign: true })),
    ].filter(Boolean));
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

/** @param {{region:string, law?:string}} o */
export function region(app, { region: id, law }) {
  const { game, trip, view, walker } = app;
  const { atlas, guardians, laws, lessons, levels, regions, resources, stars, talks, tutorial } = game;
  const { name } = REGIONS.find((r) => r.id === id);
  const here = atlas.region(walker.tile) === id;
  const inHere = (tile) => atlas.region(tile) === id;
  const from = { menu: 'region', region: id };

  // ── Who and what is there ─────────────────────────────────────────────

  const people = talks.people.filter((who) => (who.region ?? atlas.region(who.tile)) === id);
  const found = levels.has('guardians') ? guardians.list.filter((g) => g.region === id) : [];
  const place = (what, sign, tile) =>
    button(what, { icon: sign, 'aria-label': `Go to ${what}`, onclick: () => trip.goTo(tile) });
  const places = [
    inHere(tutorial.home) && place('Home', 'home', tutorial.home),
    ...atlas.cities.filter((c) => c.region === id).map((c) => place(c.name, 'travel', c.tile)),
    ...atlas.partners.filter((p) => inHere(p.tile)).slice(0, PARTNERS)
      .map((p) => place(atlas.where(p.tile), 'partner', p.tile)),
  ].filter(Boolean);
  const city = atlas.cities.find((c) => c.region === id);
  const { name: goal, tile } = people.find((who) => talks.waits(who)) ?? city ?? {};

  // ── Laws, and the button at the bottom ────────────────────────────────

  const partner = laws.regions.includes(id);
  const open = LAWS.find((l) => !laws.in(id).includes(l.id));
  let chosen = law ?? (laws.ready(id) ? open.id : null);
  let buy = null;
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
    if (chosen && partner && !laws.in(id).includes(chosen)) {
      const { name: what, image } = LAWS.find((l) => l.id === chosen);
      buy = priceButton(`Pass “${what}”`, pass, { lines: [picture(...image), 'Pass'] });
    }
    const fly = !here && tile !== undefined && (buy
      ? iconButton('plane', `Fly to ${goal}`, { onclick: () => trip.goTo(tile) })
      : button(`Fly to ${goal}`, { tone: 'go', icon: 'plane', onclick: () => trip.goTo(tile) }));
    foot.replaceChildren(...[fly, buy?.el].filter(Boolean));
    update();
  }
  function update() {
    const price = buy && laws.price(id);
    buy?.set({ VOTES: price }, resources, resources.VOTES >= price);
  }
  draw();

  const freed = regions.freed[id], all = regions.farms(id);
  const lawful = laws.ready(id) || Boolean(law); // otherwise they are for later
  return {
    title: name,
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
      lawful && section('Laws', part.tally, part.body),
      (people.length > 0 || found.length > 0) && section('Who lives here', '', cards(
        people.map((who) => personCard(app, who, { from })), found.map((g) => guardianCard(app, g)),
      )),
      section('Places', '', h('div.places', {}, places)),
      !lawful && levels.has('laws') && fold(['Laws', part.tally], part.body),
      ['laws', 'stars'].filter((what) => levels.soon(what)).map((what) => closed(app, what, from)),
      lessonRow(game, id, !lessons.known.has(id) && 'Talk with a farmer here'),
    ],
    foot,
    update,
  };
}

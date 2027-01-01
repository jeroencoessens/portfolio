/** Who wants to talk with you, and every region. The one place to travel from. */
import { h, button } from '../kit/dom.js';
import { icon } from '../kit/icons.js';
import { cards, fold, marked, section } from '../kit/parts.js';
import { personCard, regionCard } from './cards.js';
import { REGIONS } from '../../config/regions.js';

const MOST = 3; // who want to talk. The others are in their region
const HERE = 1.6; // steps

/** @param {{at?:string}} o somebody or a region to scroll to */
export function travel(app, { at }) {
  const { game: { atlas, levels, stars, talks, tutorial }, trip, walker } = app;
  const { known, visitor } = talks;
  const next = talks.next(), here = atlas.region(walker.tile);
  const waiting = [visitor && !visitor.done && visitor, next, ...talks.farmers.filter((f) => !f.done && f !== next)];
  const people = levels.has('people') ? waiting.filter(Boolean).slice(0, MOST) : [];
  const lands = REGIONS.filter((r) => r.land).sort((a, b) => (b.id === here) - (a.id === here));
  const go = (name, sign, tile) => tile >= 0 && trip.steps(tile) > HERE &&
    button(name, { icon: sign, onclick: () => trip.goTo(tile) });
  const ways = [
    go('Home', 'home', tutorial.home), trip.last !== tutorial.home && go('Fly back', 'plane', trip.last),
  ].filter(Boolean);
  return {
    title: 'Travel',
    note: h('span.effect', {}, icon('travel'), atlas.where(walker.tile)),
    about: 'You can go anywhere, for free. The people are made up. “In real life” is not.',
    body: [
      ways.length > 0 && h('div.halves', {}, ways),
      people.length > 0 && section('Want to talk', '', cards(people.map((who) => personCard(app, who)))),
      section('Regions', stars.open && marked('star', `${stars.count} / ${stars.total}`),
        cards(lands.map((region) => regionCard(app, region, region.id === here)))),
      known.length > 0 && fold(
        ['You talked with', h('span.tally', {}, String(known.length))],
        cards(known.map((who) => personCard(app, who, { from: { menu: 'travel' } }))),
        { open: known.some((who) => who.id === at) },
      ),
    ],
    opened: (el) => at && el.querySelector(`#who-${at}, #region-${at}`)?.scrollIntoView({ block: 'center' }),
  };
}

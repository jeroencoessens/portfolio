/**
 * The menu "People and places": everyone you can talk with, what you talked about before, and every
 * place on the planet you can go to. It is the one place to travel from. What you press always asks
 * first, see trip.js.
 */
import { h, button, plural, tabs } from './dom.js';
import { icon } from './icons.js';
import { picture } from './pictures.js';
import { lessonRow, personRow } from './talk.js';
import { REGIONS, VEHICLES } from '../config/content.js';

const PARTNERS = 8; // of your own in each region, the largest first
const DEGREES = 180 / Math.PI;

/** The button that brings you to a place. It says how: by plane, or following the arrow when it is close by. */
function goButton(app, tile, name, tone = '') {
  const close = app.trip.isClose(tile);
  return button(close ? 'Show me' : 'Fly there', { tone, 'aria-label': close ? `Show me the way to ${name}` : `Fly to ${name}`, onclick: () => (close ? app.guideTo(tile) : app.goTo(tile)) });
}

/** A vehicle, and what it takes to get it. */
export const guardianRow = (app, { name, vehicle, claimed, left, tile }) => h('div.item', {}, picture('vehicle', vehicle),
  h('div', {}, h('b', {}, VEHICLES[vehicle].name), h('p.small.soft', {}, claimed ? 'Yours' : left ? `Free ${plural(left, 'more farm')} around the ${name}` : `The ${name} has it for you`)),
  !claimed && goButton(app, tile, `the ${name}`));

/** @param {{tab?:'people'|'places', region?:string, at?:string}} o `region` is unfolded, otherwise the one you are in or look at. `at` is somebody to scroll to */
export function travel(app, { tab = 'people', region, at } = {}) {
  const { game, sphere, walker, view: { rig } } = app;
  const { atlas, guardians, lessons, talks, tutorial } = game;
  const lands = REGIONS.filter((r) => r.land);
  let shown = region ?? atlas.region(rig.globe ? sphere.tileAtLatLon(rig.lat * DEGREES, rig.lon * DEGREES) : walker.tile);

  function people() {
    const { visitor, known } = talks;
    const first = talks.next();
    const waiting = [visitor && !visitor.done && visitor, first, ...talks.farmers.filter((f) => !f.done && f !== first)].filter(Boolean);
    return [
      waiting.length > 0 && h('section', {}, h('h3', {}, 'Want to talk'), waiting.map((who) => personRow(app, who))),
      known.length > 0 && h('section', {}, h('h3', {}, 'You talked with'), known.map((who) => personRow(app, who, { from: { menu: 'travel' } }))),
      h('p.small.soft', {}, 'These people are made up. What it says under “In real life” is not: it links to its source.'),
    ];
  }

  const chips = (title, list) => list.length > 0 && h('div', {}, h('p.small.soft', {}, title), h('div.places', {}, list.map(([name, tile]) => button(name, { 'aria-label': `Go to ${name}`, onclick: () => app.goTo(tile) }))));
  const spot = (name, tile, where, sign) => h('div.item', {}, h('span.spot.sign', {}, icon(sign)), h('div', {}, h('b', {}, name), h('p.small.soft', {}, where)), goButton(app, tile, where));

  const content = (id) => [
    lessonRow(game, id, lessons.known.has(id) ? 'Works everywhere' : 'Talk with a farmer here, and it works everywhere.'),
    ...talks.farmers.filter((f) => f.region === id).map((who) => personRow(app, who, { from: { menu: 'travel', region: id }, teaches: false })),
    ...guardians.list.filter((g) => g.region === id).map((g) => guardianRow(app, g)),
    chips('Big cities', atlas.cities.filter((c) => c.region === id).map((c) => [c.name, c.tile])),
    chips('Your Partners', atlas.partners.filter((p) => atlas.region(p.tile) === id).slice(0, PARTNERS).map((p) => [atlas.where(p.tile), p.tile])),
  ].filter(Boolean);

  function places() {
    const start = shown;
    const regions = [...lands].sort((a, b) => (b.id === start) - (a.id === start)).map(({ id, name, lat, lon }) => {
      const inside = h('div.inside');
      const unfold = () => {
        if (!inside.firstChild) inside.append(...content(id)); // made when you unfold it
        if (id === shown) return; // open from the start
        shown = id;
        if (rig.globe) rig.face(lat, lon);
        el.firstChild.scrollIntoView({ block: 'nearest' }); // another one folded in, maybe above this one
      };
      const el = h('details', { name: 'region', open: id === start, ontoggle: () => el.open && unfold() }, h('summary', {}, name, lessons.known.has(id) && h('span.learned', { role: 'img', 'aria-label': 'You learned from this region' }, icon('check'))), inside);
      if (id === start) inside.append(...content(id));
      return el;
    });
    const here = (tile) => app.trip.steps(tile) < 1.6;
    const { last } = app;
    return [
      h('section', {}, h('p', {}, 'You are here: ', h('b', {}, atlas.where(walker.tile))),
        last >= 0 && last !== tutorial.home && !here(last) && spot('Back to where you were', last, atlas.where(last), 'back'),
        !here(tutorial.home) && spot('Home', tutorial.home, atlas.where(tutorial.home), 'home')),
      h('div.row.between', {}, h('h3', {}, 'Regions'), h('span.small.soft', {}, `You learned from ${lessons.known.size} of ${regions.length}`)),
      ...regions,
    ];
  }

  return {
    title: 'People and places',
    about: 'The whole planet is open, and every flight is free.',
    body: tabs([{ id: 'people', name: 'People', make: people }, { id: 'places', name: 'Places', make: places }], region ? 'places' : tab),
    opened: () => at && document.getElementById(`who-${at}`)?.scrollIntoView({ block: 'center' }),
  };
}

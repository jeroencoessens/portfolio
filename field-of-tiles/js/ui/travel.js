/** The menu "Go anywhere": the whole planet by region, with what it teaches, who lives there and every place you can fly to. */
import { h, button, plural } from './dom.js';
import { icon } from './icons.js';
import { farmerRow, lessonRow } from './talk.js';
import { portrait, closeStudio } from '../view/portraits.js';
import { REGIONS, VEHICLES } from '../config/content.js';

const PARTNERS = 8; // of your own in each region, the largest first
const DEGREES = 180 / Math.PI;

/** A vehicle, and what it takes to get it. */
export const guardianRow = (app, { name, vehicle, claimed, left, tile }) => h('div.item', {}, h('img', { src: portrait('vehicle', vehicle), alt: '' }),
  h('div', {}, h('b', {}, VEHICLES[vehicle].name), h('p.small.soft', {}, claimed ? 'Yours' : left ? `Free ${plural(left, 'more farm')} around the ${name}` : `The ${name} has it for you`)),
  !claimed && button('Visit', { 'aria-label': `Visit the ${name}`, onclick: () => app.visit(tile) }));

/** @param {string} [shown] the region that is unfolded. Without it that is the one you are in, or look at on the globe */
export function travel(app, shown) {
  const { game, sphere, walker, view: { rig } } = app;
  const { atlas, guardians, lessons, talks, tutorial } = game;
  shown ??= atlas.region(rig.globe ? sphere.tileAtLatLon(rig.lat * DEGREES, rig.lon * DEGREES) : walker.tile);

  const places = (title, list) => list.length > 0 && h('div', {}, h('p.small.soft', {}, title), h('div.places', {}, list.map(([name, tile]) => button(name, { onclick: () => app.visit(tile) }))));

  /** Made when you unfold it, because the pictures take a moment. */
  const content = (id) => [
    lessonRow(game, id, lessons.known.has(id) ? 'Works everywhere' : 'Talk with a farmer here, and it works everywhere.'),
    ...talks.farmers.filter((f) => f.region === id).map((who) => farmerRow(app, who, 'travel')),
    ...guardians.list.filter((g) => g.region === id).map((g) => guardianRow(app, g)),
    places('Big cities', atlas.cities.filter((c) => c.region === id).map((c) => [c.name, c.tile])),
    places('Your Partners', atlas.partners.filter((p) => atlas.region(p.tile) === id).slice(0, PARTNERS).map((p) => [atlas.where(p.tile), p.tile])),
  ].filter(Boolean);

  const regions = REGIONS.filter((r) => r.land).sort((a, b) => (b.id === shown) - (a.id === shown)).map(({ id, name, lat, lon }) => {
    const inside = h('div.inside');
    const unfold = () => {
      if (!inside.firstChild) inside.append(...content(id));
      closeStudio();
      if (id === shown) return; // open from the start
      shown = id;
      if (rig.globe) rig.face(lat, lon);
      el.firstChild.scrollIntoView({ block: 'nearest' }); // another one folded in, maybe above this one
    };
    const el = h('details', { name: 'region', open: id === shown, ontoggle: () => el.open && unfold() }, h('summary', {}, name, lessons.known.has(id) && h('span.learned', { role: 'img', 'aria-label': 'You learned from this region' }, icon('check'))), inside);
    return el;
  });

  return {
    title: 'Go anywhere',
    about: 'The whole planet is open, and every flight is free.',
    body: [
      h('div.item', {}, h('span.spot', {}, icon('home')), h('div', {}, h('b', {}, 'Home'), h('p.small.soft', {}, atlas.where(tutorial.home))), button('Go', { 'aria-label': 'Go home', onclick: () => app.visit(tutorial.home) })),
      h('div.row.between', {}, h('h3', {}, 'Regions'), h('span.small.soft', {}, `You learned from ${lessons.known.size} of ${regions.length}`)),
      ...regions,
      h('p.small.soft', {}, 'These people are made up. What it says under “In real life” is not: it links to its source.'),
    ],
    closed: closeStudio,
  };
}

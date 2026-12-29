/** Everyone you can talk with or did before, and every place you can go to. The one place to travel from. */
import { h, button } from '../dom.js';
import { icon } from '../icons.js';
import { fold, item, section, sign, soft, tabs } from '../parts.js';
import { goButton, guardianRow, lessonRow, personRow } from './rows.js';
import { REGIONS } from '../../config/content.js';

const PARTNERS = 8; // of your own in each region, the largest first
const HERE = 1.6; // steps
const DEGREES = 180 / Math.PI;

/** Whoever waits for you comes first, then the others in the order in which you would meet them. */
function people(app) {
  const { talks } = app.game;
  const { known, visitor } = talks;
  const next = talks.next();
  const waiting = [visitor && !visitor.done && visitor, next, ...talks.farmers.filter((f) => !f.done && f !== next)];
  const from = { menu: 'travel' };
  return [
    next && section('Want to talk', '', waiting.filter(Boolean).map((who) => personRow(app, who))),
    known.length > 0 && section('You talked with', '', known.map((who) => personRow(app, who, { from }))),
    soft('These people are made up. What it says under “In real life” is not: it links to its source.'),
  ];
}

/** Everything about one region. */
function inRegion(app, id) {
  const { atlas, guardians, lessons, talks } = app.game;
  const chips = (title, list) => list.length > 0 && h(
    'div',
    {},
    soft(title),
    h('div.places', {}, list.map(({ name, tile }) =>
      button(name, { 'aria-label': `Go to ${name}`, onclick: () => app.trip.goTo(tile) }))),
  );
  const partners = atlas.partners.filter((p) => atlas.region(p.tile) === id).slice(0, PARTNERS);
  const options = { from: { menu: 'travel', region: id }, teaches: false };
  return [
    lessonRow(app.game, id, lessons.known.has(id)
      ? 'Works everywhere'
      : 'Talk with a farmer here, and it works everywhere.'),
    talks.farmers.filter((f) => f.region === id).map((who) => personRow(app, who, options)),
    guardians.list.filter((g) => g.region === id).map((g) => guardianRow(app, g)),
    chips('Big cities', atlas.cities.filter((c) => c.region === id)),
    chips('Your Partners', partners.map(({ tile }) => ({ name: atlas.where(tile), tile }))),
  ].flat().filter(Boolean);
}

/** @param {string} first the region that is unfolded */
function places(app, first) {
  const { game: { atlas, lessons, tutorial }, trip, view: { rig }, walker } = app;
  let shown = first;

  function region({ id, name, lat, lon }) {
    const learned = lessons.known.has(id) &&
      h('span.learned', { role: 'img', 'aria-label': 'You learned from this region' }, icon('check'));
    const el = fold([name, learned], id === first && inRegion(app, id), {
      name: 'region', // unfolding one folds the others
      open: id === first,
      ontoggle() {
        if (!el.open || id === shown) return;
        shown = id;
        if (!el.lastChild.firstChild) el.lastChild.append(...inRegion(app, id));
        if (rig.globe) rig.face(lat, lon);
        el.firstChild.scrollIntoView({ block: 'nearest' }); // the one that folded may have been above it
      },
    });
    return el;
  }

  const spot = (name, tile, image) => trip.steps(tile) > HERE &&
    item(sign(image), name, soft(atlas.where(tile)), { action: goButton(app, tile, atlas.where(tile)) });
  const lands = REGIONS.filter((r) => r.land).sort((a, b) => (b.id === first) - (a.id === first));
  return [
    h('p', {}, 'You are here: ', h('b', {}, atlas.where(walker.tile))),
    trip.last >= 0 && trip.last !== tutorial.home && spot('Back to where you were', trip.last, 'back'),
    spot('Home', tutorial.home, 'home'),
    section('Regions', `You learned from ${lessons.known.size} of ${lands.length}`, lands.map(region)),
  ];
}

/**
 * @param {{tab?:'people'|'places', region?:string, at?:string}} o `region` is unfolded, otherwise the one you are in
 *   or look at. `at` is somebody to scroll to
 */
export function travel(app, { tab = 'people', region, at }) {
  const { game: { atlas }, sphere, view: { rig }, walker } = app;
  const middle = () => (rig.globe ? sphere.tileAtLatLon(rig.lat * DEGREES, rig.lon * DEGREES) : walker.tile);
  return {
    title: 'Travel',
    about: 'The whole planet is open, and every flight is free.',
    body: tabs([
      { id: 'people', name: 'People', make: () => people(app) },
      { id: 'places', name: 'Places', make: () => places(app, region ?? atlas.region(middle())) },
    ], region ? 'places' : tab),
    opened: () => at && document.getElementById(`who-${at}`)?.scrollIntoView({ block: 'center' }),
  };
}

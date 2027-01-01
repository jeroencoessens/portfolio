/** People, animals, vehicles and places as cards, the same in every menu. */
import { h, setText } from '../kit/dom.js';
import { duration } from '../kit/format.js';
import { placeOf, pouch, themeOf } from '../film/pieces.js';
import { icon } from '../kit/icons.js';
import { badge, card, meter, rich, setMeter, sign, soft } from '../kit/parts.js';
import { fromSpace, picture } from '../kit/pictures.js';
import { BUILDINGS } from '../../config/buildings.js';
import { VEHICLES } from '../../config/guardians.js';
import { LESSONS } from '../../config/regions.js';
import { FRIENDS } from '../../config/daily.js';
import { UNLOCKS, levelOf } from '../../config/levels.js';

const NEAR = 6; // steps

/** An icon and what it stands for. */
export const effect = (name, ...text) => h('p.effect', {}, icon(name), h('span', {}, text));

/** A tap brings you to a place: with the arrow when it is close by, otherwise by plane. */
export const going = ({ game: { levels }, trip }, tile, name) => (trip.isClose(tile) || !levels.has('travel')
  ? { sign: 'walk', title: `Walk to ${name}`, onclick: () => trip.guideTo(tile) }
  : { sign: 'plane', title: `Fly to ${name}`, onclick: () => trip.goTo(tile) });

/** One of these lessons is about it. */
const calls = ({ guide }, ...ids) => (ids.includes(guide.active) ? '.calls' : '');

/** Something more comes on a later day. */
export const later = (day) => card(sign('lock'), `Day ${day}`, null, { kind: 'later' });

/** What opens a few levels from now has its place already. A tap tells more. @param {{menu:string}} from */
export function closed({ panels }, id, from) {
  const { icon: name, name: title } = UNLOCKS.find((o) => o.id === id);
  const onclick = () => panels.open('level', { from });
  return h('button.item.entry.closed', { onclick }, sign(name), h('b', {}, title), badge(levelOf(id)));
}

// ── People ────────────────────────────────────────────────────────────────

/** Somebody you can talk with, or did before. @param {{from?:{menu:string}}} o the menu to come back to */
export function personCard(app, who, { from } = {}) {
  const { id, name, place, tile, done, look } = who;
  const read = () => app.panels.open('talk', { id, from: from && { ...from, at: id } });
  const talk = { sign: 'talk', tone: 'go', title: `Talk with ${name}`, onclick: () => app.talk(who) };
  const action = done
    ? { sign: 'talk', title: `Read again what ${name} told you`, onclick: read }
    : app.canTalk(who) ? talk : going(app, tile, name);
  return card(picture('person', look), name, soft(place), {
    kind: done ? 'person' : 'person.waits', id: `who-${id}`, ...action,
  });
}

/** Who asks for something: their name, and a picture. */
export function asker({ requests }, who) {
  const farmer = requests.farmer(who);
  return {
    name: farmer?.name ?? requests.species(who).name,
    image: farmer ? picture('person', farmer.look) : picture('animal', who),
  };
}
/** What they ask for. */
export function wish({ requests }, { who, progress }) {
  const { build, free } = requests.about(who);
  return build ? effect('build', BUILDINGS[build].name) : effect('liberate', `${progress} / ${free}`);
}
export function requestCard(app, request) {
  const { game, panels, walker: { tile } } = app, { reach, requests } = game, { who } = request;
  const { build } = requests.about(who), { name, image } = asker(game, who);
  const helps = (t) => requests.fits(who, t) &&
    (build ? reach[t] > 0 && game.buildings.isSite(t) : game.farms.canChange(t));
  const action = build && helps(tile)
    ? { sign: 'build', tone: 'go', title: `Build it here for ${name}`, onclick: () => panels.open('build') }
    : going(app, game.nearest(tile, helps, NEAR) ?? requests.place(who), name);
  return card(image, name, wish(game, request), { kind: 'person.waits', ...action });
}

/** What a region teaches. */
export function lessonRow({ lessons, levels }, region, note) {
  const { about, title } = LESSONS[region], known = lessons.known.has(region);
  return h(known ? 'div.item.lesson.known' : 'div.item.lesson', {}, sign(known ? 'check' : 'gift'), h(
    'div', {}, h('b', {}, title), levels.has(about) && h('p', {}, rich(lessons.text(region))), note && soft(note),
  ));
}

// ── Animals ───────────────────────────────────────────────────────────────

/** A closed film roll. A tap opens it. */
export const rollCard = ({ film }, roll) => card(pouch(roll), themeOf(roll).roll, h('span.soft', {}, placeOf(roll)), {
  kind: 'roll', title: 'Open this film roll', onclick: () => film.tear(roll),
});

export const friendOf = (id) => FRIENDS.find((f) => f.id === id);

/** A row of signs, of which some are there already. @param {boolean[]} on */
const score = (name, mark, on) => h(
  `span.${name}`,
  { role: 'img', 'aria-label': `${on.filter(Boolean).length} of ${on.length} ${name}` },
  on.map((there) => h(there ? 'i.on' : 'i', {}, icon(mark))),
);
/** One heart for every day you visited. */
export const hearts = (n, all) => score('hearts', 'heart', Array.from({ length: all }, (_, i) => i < n));

/** A friend from the farms. @param {{menu:string}} from the menu to come back to */
export function friendCard({ game: { days }, panels }, id, from) {
  const { name, animal, story } = friendOf(id), fresh = days.canVisit(id);
  return card(picture('animal', animal), name, hearts(days.trust[id], story.length), {
    kind: fresh && 'waits', sign: 'heart', tone: fresh && 'go', title: `Visit ${name}`,
    onclick: () => panels.open('friend', { id, from }),
  });
}

// ── Places and vehicles ───────────────────────────────────────────────────

/** A region from space. Its ring is gold when you can pass a law or fetch a vehicle there. */
export function regionCard({ game, panels, view }, { id, name }, here) {
  const { guardians, laws, levels, regions, stars } = game;
  const gift = levels.has('guardians') && guardians.list.some((g) => g.region === id && !g.claimed && !g.left);
  const lesson = here ? calls(game, 'guardians', 'laws', 'stars') : '';
  const medals = stars.open && score('stars', 'star', stars.of(id).map(({ earned }) => earned));
  return card(fromSpace(view, regions.view(id)), name, medals, {
    id: `region-${id}`, kind: `region${gift || laws.ready(id) ? '.waits' : ''}${lesson}`, sign: here && 'travel',
    onclick: () => panels.open('region', { region: id }),
  });
}

/** Land that grows wild, or where an animal waits. @param {(() => void)[]} live what has to be called all the time */
export function wildCard(app, place, live) {
  const { wild } = app.game, { tile, type, guest } = place, { name } = BUILDINGS[type];
  const image = picture('building', type);
  if (guest) return card(image, name, effect('photo'), { kind: 'waits', ...going(app, tile, name) });
  const left = h('span.soft'), bar = meter();
  live.push(() => {
    setText(left, duration(wild.left(place)));
    setMeter(bar, wild.progress(tile));
  });
  return card(image, name, [left, bar]);
}

/** A vehicle, and the farms that are left until its guardian gives it to you. */
export function guardianCard(app, { name, vehicle, claimed, left, tile }) {
  const lines = claimed ? null : left ? effect('liberate', String(left)) : effect('gift');
  return card(picture('vehicle', vehicle), VEHICLES[vehicle].name, lines, claimed
    ? { sign: 'check', tone: 'go' }
    : { kind: (left ? 'ahead' : 'waits') + calls(app.game, 'guardians'), ...going(app, tile, `the ${name}`) });
}

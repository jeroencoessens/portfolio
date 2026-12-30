/** People, animals and vehicles as rows in a list. */
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { iconButton, item, rich, sign, soft } from '../parts.js';
import { picture } from '../pictures.js';
import { BUILDINGS, LESSONS, VEHICLES } from '../../config/content.js';
import { FRIENDS } from '../../config/daily.js';

/** The button that brings you to a place: by plane, or following the arrow when it is close by. */
export const goButton = (app, tile, name, tone) => (app.trip.isClose(tile)
  ? iconButton('walk', `Show me the way to ${name}`, { tone, onclick: () => app.trip.guideTo(tile) })
  : iconButton('plane', `Fly to ${name}`, { tone, onclick: () => app.trip.goTo(tile) }));

/** An icon and what it stands for. */
export const effect = (name, ...text) => h('p.effect', {}, icon(name), h('span', {}, text));

/** What a region teaches. */
export const lessonRow = ({ lessons }, region, note) => item(
  sign(lessons.known.has(region) ? 'check' : 'globe'),
  LESSONS[region].title,
  [h('p', {}, rich(lessons.text(region))), note && soft(note)],
  { kind: lessons.known.has(region) ? 'lesson.known' : 'lesson' },
);

/**
 * Somebody you can talk with, or did before.
 * @param {{from?:{menu:string}, teaches?:boolean}} o the menu to come back to, and whether to say what you can learn
 */
export function personRow(app, who, { from, teaches = true } = {}) {
  const { id, name, place, region, tile, done, look } = who;
  const { lessons } = app.game;
  const lesson = teaches && !done && region && !lessons.known.has(region) && lessons.text(region);
  const read = () => app.panels.open('talk', { id, from: from && { ...from, at: id } });
  const action = done
    ? iconButton('next', `Read again what ${name} told you`, { onclick: read })
    : app.canTalk(who)
      ? iconButton('talk', `Talk with ${name}`, { tone: 'go', onclick: () => app.talk(who) })
      : goButton(app, tile, name, 'go');
  const lines = [soft(place), lesson && effect('gift', rich(lesson))];
  return item(picture('person', look), name, lines, { kind: done ? 'person.done' : 'person', action, id: `who-${id}` });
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
export function requestRow(app, request) {
  const { game, panels, walker: { tile } } = app, { who } = request;
  const { name, image } = asker(game, who);
  const here = game.requests.fits(who, tile);
  return item(image, name, wish(game, request), {
    kind: 'person',
    action: here && game.isSite(tile)
      ? iconButton('build', `Build it here for ${name}`, { tone: 'go', onclick: () => panels.open('build') })
      : !here && goButton(app, game.requests.place(who), name, 'go'),
  });
}

/** A vehicle, and what it takes to get it. */
export function guardianRow(app, { name, vehicle, claimed, left, tile }) {
  const state = claimed ? effect('check') : left ? effect('liberate', String(left)) : effect('gift');
  return item(picture('vehicle', vehicle), VEHICLES[vehicle].name, [state, soft(name)], {
    action: !claimed && goButton(app, tile, `the ${name}`, !left && 'go'),
  });
}

export const friendOf = (id) => FRIENDS.find((f) => f.id === id);

/** One heart for every day you visited. */
export const hearts = (n, all) => h(
  'span.hearts',
  { role: 'img', 'aria-label': `${n} of ${all} hearts` },
  Array.from({ length: all }, (_, i) => h(i < n ? 'i.on' : 'i', {}, icon('heart'))),
);

/** Your friends from the farms. @param {{menu:string}} from the menu to come back to */
export function friendRows(app, from) {
  const { days } = app.game;
  const rows = days.friends.map((id) => {
    const { name, animal, story } = friendOf(id);
    const fresh = days.canVisit(id);
    return item(picture('animal', animal), name, hearts(days.trust[id], story.length), {
      action: iconButton('next', `Visit ${name}`, {
        tone: fresh ? 'go' : '',
        onclick: () => app.panels.open('friend', { id, from }),
      }),
    });
  });
  if (days.nextFriend) rows.push(later(days.count + days.nextFriend));
  return rows;
}

/** Something more comes on a later day. */
export const later = (day) => h('p.effect.soft', {}, icon('lock'), `Day ${day}`);

/** People, animals and vehicles as rows in a list. */
import { h, button } from '../dom.js';
import { plural } from '../format.js';
import { icon } from '../icons.js';
import { item, sign, soft } from '../parts.js';
import { picture } from '../pictures.js';
import { LESSONS, VEHICLES } from '../../config/content.js';
import { FRIENDS } from '../../config/daily.js';

/** The button that brings you to a place: by plane, or following the arrow when it is close by. */
export const goButton = (app, tile, name, tone) => (app.trip.isClose(tile)
  ? button('Show me', { tone, 'aria-label': `Show me the way to ${name}`, onclick: () => app.trip.guideTo(tile) })
  : button('Fly there', { tone, 'aria-label': `Fly to ${name}`, onclick: () => app.trip.goTo(tile) }));

/** What a region teaches, and how that stands. */
export const lessonRow = ({ lessons }, region, note) => item(
  sign(lessons.known.has(region) ? 'check' : 'globe'),
  LESSONS[region].title,
  [h('p', {}, lessons.text(region)), soft(note)],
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
    ? button('Read again', { 'aria-label': `Read again what ${name} told you`, onclick: read })
    : app.canTalk(who)
      ? button('Talk', { tone: 'go', 'aria-label': `Talk with ${name}`, onclick: () => app.talk(who) })
      : goButton(app, tile, name, 'go');
  const lines = [soft(place), lesson && h('p.small', {}, `Teaches you: ${lesson[0].toLowerCase()}${lesson.slice(1)}`)];
  return item(picture('person', look), name, lines, { kind: done ? 'person.done' : 'person', action, id: `who-${id}` });
}

/** A vehicle, and what it takes to get it. */
export function guardianRow(app, { name, vehicle, claimed, left, tile }) {
  const state = claimed
    ? 'Yours'
    : left ? `Free ${plural(left, 'more farm')} around the ${name}` : `The ${name} has it for you`;
  return item(picture('vehicle', vehicle), VEHICLES[vehicle].name, soft(state), {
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
      action: button(fresh ? 'Visit' : 'Again', {
        tone: fresh && 'go',
        'aria-label': `Visit ${name}`,
        onclick: () => app.panels.open('friend', { id, from }),
      }),
    });
  });
  if (days.nextFriend) rows.push(soft(`Someone new arrives on day ${days.count + days.nextFriend}.`));
  return rows;
}

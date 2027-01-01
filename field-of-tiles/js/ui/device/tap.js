/** What a tap on the world means: somebody first, then an animal, then the tile itself. */
import { STATE } from '../../sim/planet/states.js';

export const REACH = 6; // steps away from you that you can still tap
const HEAD = 2.7; // height of a person

export function tap(app, x, y) {
  const { game, globe, layout, panels, playing, start, trip, view, walker } = app;
  if (!playing) return start.tap(x, y);
  if (panels.content?.crown) return;
  if (panels.name && !layout.wide) return panels.close();
  if (globe.open) return;
  const person = personAt(app, x, y);
  if (person) return app.talk(person);
  const tile = view.pick(x, y);
  if (tile < 0) return;
  const { guardians, state, talks, wild, wildlife: { subject } } = game;
  if (subject && [subject.tile, ...game.sphere.neighboursOf(subject.tile)].includes(tile)) return app.act('photo');
  if (walker.flying || trip.steps(tile) > REACH + 0.5) return;
  const guardian = guardians.readyAt(tile), who = talks.at(tile);
  if (wild.places.get(tile)?.guest) app.meet(tile);
  else if (who) app.talk(who);
  else if (guardian?.tile === tile) guardians.claim(guardian);
  else if (state[tile] === STATE.READY) game.farms.liberate([tile]);
  else if (state[tile] === STATE.FARMED) game.farms.work(tile);
}

/** People are taller than their tile, so this looks at the screen instead of the ground. */
function personAt(app, x, y) {
  const { game, view } = app;
  return game.talks.people.find((who) => {
    if (!app.canTalk(who)) return false;
    const [feet, head] = [0, HEAD].map((height) => view.project(view.characters.at(who, height)));
    const size = Math.hypot(feet.x - head.x, feet.y - head.y);
    return feet.visible && Math.hypot(x - (feet.x + head.x) / 2, y - (feet.y + head.y) / 2) < size * 0.6;
  });
}

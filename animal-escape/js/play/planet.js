/** Building the places, and what happens when all of them are ready: the farm closes, and there is another planet. */
import { PLACES, STEPS } from '../config/economy.js';
import { look } from '../config/planets.js';
import { HINTS, PLACES as WORDS } from '../config/words.js';
import { Building } from '../ui/building.js';
import { alongOf } from '../view/route.js';
import { SHED_SITES } from '../view/sites.js';

const MIDDLE = 7; // the tile in front when a planet is free: there is most of what you built
const STAND = [2.4, 1.8, 3]; // where stars come from: units to the sides, up, and to the front
const MANY = 5; // with so many times the hearts for a step you can build a lot

/** The panel at the bottom, with the camera at the place you choose. @param {import('./stage.js').Stage} stage */
export async function buildPlaces(stage) {
  const { game, world, hud, sheets, sound, settings } = stage, { hearts } = game.state;
  if (game.done) return freePlanet(stage);
  // Something to know: what it is all for, and later how to build a lot at once.
  const cheapest = Math.min(...game.state.places.map((_, i) => game.cost(i) ?? Infinity));
  const lesson = !settings.seen.goal ? 'goal' : !settings.seen.more && hearts > cheapest * MANY ? 'more' : null;
  hud.quiet(true);
  await new Building(sheets, game, {
    note: lesson && HINTS[lesson],
    look: (i) => stage.lookAt(world.places.sites[i], 0.9),
    build: (i) => raise(stage, i),
    lacks: () => {
      sound.no();
      hud.lack('hearts');
    },
    held: () => stage.learned('more'),
  }).open();
  if (lesson === 'goal') stage.learned(lesson);
  hud.quiet(false);
  if (game.done) return freePlanet(stage);
  stage.follow();
}

/** One more step of a place. It grows at once, so you can go on, and then you see what it brings. */
function raise(stage, i) {
  const { game, world, hud, sound } = stage, { particles, look: own } = world, { x, along, high } = world.places.sites[i];
  const cost = game.cost(i), { step, repaired } = game.build(i), ready = step === STEPS.length, { id, bonus } = PLACES[i];
  stage.save();
  stage.learned('build');
  hud.spend('hearts', cost, stage.pixels({ x, h: high * 0.5, along }));
  sound.build(repaired ? 1 : step);
  stage.buzz(ready ? [20, 50, 20, 50, 40] : 20);
  stage.shake(0.13);
  particles.puff({ x, h: 0.3, along: along - 1 }, 12);
  stage.sync();
  stage.wait(0.3).then(() => {
    for (const side of [-1, 1]) particles.stars({ x: x + side * STAND[0], h: STAND[1], along: along - STAND[2] }, ready ? 20 : 8);
    if (ready) {
      particles.petals({ x, h: high + 1.4, along: along - 1 }, own.flower, 26);
      sound.home();
    }
    stage.say(`+${Math.round(bonus * step * 100)}%`, { x, h: high, along }, { sign: WORDS[id].sign, up: 1.2, alone: true });
  });
}

/** Everybody comes out of the sheds, and the whole planet is theirs. */
export async function freePlanet(stage) {
  const { game, world, hud, sheets, sound } = stage, { view, particles, props, motions, look: own } = world;
  hud.show(false);
  sound.finished();
  stage.buzz([30, 60, 30, 60, 90]);
  particles.petalsToo = own.flower;
  const { kinds } = stage, freed = game.finish(); // the kinds of this planet, not of the next
  const came = freed.filter(({ type }) => type === 'friend').map(({ who }) => game.friend(...who)), { ended } = freed.at(-1);
  const dice = freed.reduce((all, event) => all + (event.dice ?? 0), 0);
  stage.save();
  // At the shed nearby the doors go open, one last time.
  const site = SHED_SITES[1];
  stage.lookAt({ ...site, high: 1.8 }, 1.3, { near: 0.95 });
  await stage.wait(1.1);
  sound.creak();
  await motions.run(0.5, (t) => SHED_SITES.forEach((_, i) => props.openShed(i, t)));
  sound.free(4);
  const out = { x: site.x + Math.sin(site.turn) * 1.7, along: site.along - Math.cos(site.turn) * 1.7, turn: site.turn };
  stage.burst(out, 12, { gap: 0.11, kinds });
  await stage.wait(1.9);
  view.spin = alongOf(MIDDLE) - view.along;
  view.to({ kind: 'ball' }, 2.6);
  sound.fly();
  await stage.wait(1.9);
  sound.together();
  await sheets.free({ freed: game.state.freed, came, dice, ended });
  particles.petalsToo = null;
  await stage.trip.moveIn();
  await nextPlanet(stage);
}

/** The planet goes, and the next one comes. */
async function nextPlanet(stage) {
  const { game, world, hud, trip } = stage, { planet } = game.state;
  await trip.change(planet, 1.5);
  world.view.to({ kind: 'ball' }, 1.7);
  const leave = stage.banner(look(planet).name);
  await stage.wait(2.1);
  leave();
  await land(stage);
  hud.show(true);
}

/** The planet of the game, with everybody on it. */
export function settle(stage) {
  const { game, world, hud } = stage;
  world.setPlanet(game.state.planet);
  stage.gather();
  world.view.runner = { ...stage.me };
  world.view.jump(stage.me.along);
  stage.sync(true);
  hud.sync(game);
}

/** From space down to your animal. */
export async function land(stage, seconds = 2.4) {
  stage.follow(seconds);
  await stage.wait(seconds * 0.86);
  stage.world.view.spin = 0;
}

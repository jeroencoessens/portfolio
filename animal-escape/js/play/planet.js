/** Building the places, and what happens when all of them are ready: the farm closes, and there is another planet. */
import { look } from '../config/planets.js';
import { friend } from '../sim/game.js';
import { el } from '../ui/dom.js';
import { alongOf } from '../view/route.js';
import { SHED_SITES } from '../view/sites.js';

const FAR = 9; // so far away you hardly see that it is another planet
const SUNNY = 7; // the tile in the middle of the day side, with most of what you built
const STAND = [2.4, 1.8, 3]; // where stars come from: units to the sides, up, and to the front

/** The bar at the bottom, with the camera at the place you choose. @param {import('./stage.js').Stage} stage */
export async function buildPlaces(stage, first = null) {
  const { game, world, hud, sheets, sound } = stage;
  hud.quiet(true);
  await sheets.build(game, {
    first,
    choose: (i) => stage.lookAt(world.places.sites[i], 1.1),
    build: async (i) => {
      const { step, repaired, done } = game.build(i), { x, along } = world.places.sites[i];
      stage.save();
      stage.learned('build');
      hud.sync(game);
      sound.build(repaired ? 1 : step);
      stage.buzz([15, 110, 15, 110, 30]);
      world.particles.puff({ x, h: 0.3, along: along - 1 }, 14);
      await stage.wait(0.36);
      stage.sync();
      stage.shake(0.14);
      await stage.wait(0.34);
      for (const side of [-1, 1]) world.particles.stars({ x: x + side * STAND[0], h: STAND[1], along: along - STAND[2] }, step === 5 ? 20 : 9);
      await stage.wait(done ? 0.9 : 0.3);
      if (done) sheets.open.close(null);
      return !done;
    },
  });
  hud.quiet(false);
  if (game.done) await freePlanet(stage);
  else stage.follow();
}

/** Everybody comes out of the sheds, and the whole planet is theirs. */
export async function freePlanet(stage) {
  const { game, world, hud, sheets, sound } = stage, { view, particles, props, motions, look: own } = world;
  hud.show(false);
  sound.finished();
  stage.buzz([30, 60, 30, 60, 90]);
  particles.petalsToo = own.flower;
  const { kinds } = stage, freed = game.finish(); // the kinds of this planet, not of the next
  const came = freed.filter(({ type }) => type === 'friend').map(({ who }) => friend(...who)), { ended } = freed.at(-1);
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
  view.spin = alongOf(SUNNY) - view.along;
  view.to({ kind: 'ball' }, 2.6);
  sound.fly();
  await stage.wait(1.9);
  sound.together();
  await sheets.free({ freed: game.state.freed, came, dice, ended });
  particles.petalsToo = null;
  await nextPlanet(stage);
}

/** The planet goes, and the next one comes. */
async function nextPlanet(stage) {
  const { game, world, hud, sound } = stage, { view } = world;
  sound.fly();
  view.to({ kind: 'ball', near: FAR }, 1.5);
  await stage.wait(1.5);
  settle(stage);
  view.spin = 0;
  view.to({ kind: 'ball', near: FAR }, 0);
  await stage.wait(0.05);
  view.to({ kind: 'ball' }, 1.7);
  const name = el('div.name', {}, el('h1', {}, look(game.state.planet).name));
  stage.root.append(name);
  await stage.wait(2.1);
  name.classList.add('leaves');
  setTimeout(() => name.remove(), 600);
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

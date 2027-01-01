/** A shed at night. You open hatches until the second lamp goes on. */
import { NOTES } from '../config/words.js';
import { SHED } from '../config/economy.js';
import { SHED_SITES } from '../view/sites.js';
import { EASE } from '../view/motions.js';

const FRONT = 1.7; // units from the middle of a shed to just outside its doors

/**
 * @param {import('./stage.js').Stage} stage @param {number} tile where you landed
 * @returns {Promise<object[]>} what happened then
 */
export async function visitShed(stage, tile) {
  const { game, world, hud, inside, sound } = stage, { shed } = world, { waiting } = game.state;
  hud.show(false);
  sound.creak();
  await stage.close();
  world.inside = true;
  shed.enter({ me: game.runner, along: stage.along(waiting.times), kinds: stage.kinds, opened: waiting.opened });
  inside.place(shed.places);
  inside.start(waiting);
  inside.show(true);
  await stage.open();
  stage.teach('shed');

  let result = null;
  while (!result?.events) {
    const door = await inside.choose();
    result = game.open(door);
    stage.save();
    stage.learned('shed');
    sound.creak();
    const { found, out, lamps } = result, shown = shed.show(door, found);
    stage.wait(0.22).then(() => {
      if (found === 'lamp') {
        sound.lamp();
        stage.buzz(lamps >= SHED.run ? [40, 60, 90] : 40);
      } else {
        sound.free(Math.min(6, out - 1));
        stage.buzz(12);
      }
      inside.count(out, lamps);
    });
    await (result.events ? shown : stage.wait(0.34)); // the next hatch need not wait
  }
  const { out, lamps } = result;
  await stage.wait(lamps >= SHED.run ? 0.25 : 0.7);
  sound.run();
  const gone = shed.leave();
  await stage.wait(0.55);
  await stage.close();
  await gone;
  inside.show(false);
  world.inside = false;
  shed.close();
  hud.show(true);

  // Outside, they come out of the door behind you.
  const i = SHED_SITES.findIndex((site) => Math.abs(site.tile - tile) < 1);
  if (out && i >= 0) {
    const { x, along, turn } = SHED_SITES[i], doors = (open) => world.props.openShed(i, open);
    doors(1);
    stage.burst({ x: x + Math.sin(turn) * FRONT, along: along - Math.cos(turn) * FRONT, turn }, Math.min(7, out * waiting.times))
      .then(() => world.motions.run(0.8, (t) => doors(1 - t), EASE.calm));
  }
  await stage.open();
  if (!out) stage.say(NOTES.nobody, stage.me);
  return result.events;
}

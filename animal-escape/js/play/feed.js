/** In the sanctuary: looking at a home, and at somebody who gets something to eat. */
import { FLOWERS } from '../config/economy.js';
import { LOOKS } from '../config/planets.js';
import { CARDS } from '../config/words.js';
import { BITES, CRUMBS, likes } from '../view/food.js';
import { partOf } from '../view/sanctuary.js';
import { YARDS, bedsOf, sideOf } from '../view/sites.js';

const BITE = 0.44; // seconds
const { max, min } = Math;

/** The whole yard, above the panel. */
export function lookAtHome(stage, home, seconds = 0.9) {
  const { world } = stage;
  world.visit(home);
  world.sanctuary.residents.still = null;
  stage.lookAt({ ...YARDS[home], high: world.view.tall ? 0.1 : 1.2 }, seconds, { near: 0.92 });
}
/** And somebody in it, where they are or where they go. @param {{planet:number, n:number}} who @param {{x:number, along:number}} [place] */
export function lookAtSomebody(stage, who, place = null, seconds = 0.8) {
  const { world } = stage, { residents } = world.sanctuary, one = residents.find(who);
  if (!one) return;
  residents.still = one;
  const { beast, home } = one, { x, along } = place ?? beast;
  stage.lookAt({ x, along, from: sideOf(YARDS[home]), high: world.view.tall ? 0.4 : 1.1 }, seconds, { near: max(0.44, min(0.68, 0.36 + beast.size * 0.2)) });
}

/** Somebody has all flowers, and wears them. The first time you read what that means. */
async function crown(stage, { beast, who }, { dice }) {
  const { world, hud, sound, sheets, settings } = stage, { x, h, along, size } = beast;
  beast.crowned = true;
  sound.together();
  world.particles.stars({ x, h: h + 1.5 * size, along }, 18);
  hud.gain('dice', dice, null); // the button with the dice is not in sight here
  await beast.cheer(2, 0.5);
  if (settings.seen.wreath) return stage.say(`+${dice}`, { x, h, along }, { sign: 5, up: 2 });
  stage.learned('wreath');
  await sheets.card({ picture: sheets.picture({ ...who, crowned: true }), ...CARDS.wreath, gains: { dice }, over: true });
}

/**
 * Somebody gets something to eat, and a flower grows.
 * @param {{home:number, who:{planet:number, n:number}, family:() => object, families:() => (object | null)[]}} o who lives there, as it is then
 */
export async function feed(stage, { home, who: { planet, n }, family, families }) {
  const { game, world, hud, sound, sheets } = stage, { particles, sanctuary, motions } = world, { residents, food } = sanctuary;
  const event = game.feed(planet, n);
  if (!event) return null;
  stage.save();
  stage.learned('feed');
  hud.pay('treats', event.cost);
  const one = residents.find({ planet, n }), { beast } = one, { size } = beast, kind = likes(beast.kind), at = residents.table(home), seat = residents.seat(one);
  lookAtSomebody(stage, { planet, n }, { x: (at.x + seat.x) / 2, along: (at.along + seat.along) / 2 }, 0.7);
  const serve = food.serve(kind, at, 0.4 + size * 0.36);
  for (let i = 0; i < BITES; i++) stage.wait(0.1 + i * 0.07).then(() => motions.run(0.3, (t) => serve(i, t)));
  sound.tap();
  await residents.come(one);
  beast.eats = true;
  await stage.wait(0.34);
  for (let i = 0; i < BITES; i++) {
    sound.munch();
    particles.burst({ ...at, h: at.h + 0.35 }, { count: 9, shape: 0, colors: CRUMBS[kind], size: 0.1, speed: 1.5, up: 1.6, falls: 7, seconds: 0.6, wide: 0.25 });
    motions.run(BITE * 0.7, (t) => serve(i, 1 - t));
    await stage.wait(BITE);
  }
  beast.eats = false;
  food.clear();
  // And it shows.
  const { flowers, members } = family();
  if (event.grown) {
    sanctuary.set(families());
    particles.petals({ ...bedsOf(home)[flowers - 1], h: 0.5 }, LOOKS[partOf(home)].flower, 16);
    sound.grow();
  }
  particles.hearts({ x: beast.x, h: beast.h + 1.4 * size, along: beast.along }, 6);
  stage.gain('hearts', event.hearts, { x: beast.x, h: beast.h, along: beast.along });
  beast.cheer(2, 0.4);
  await stage.wait(0.55);
  if (event.grown && event.flowers === FLOWERS) await crown(stage, one, event);
  if (event.grown && flowers % 4 === 0) {
    // Something new stands next to the house.
    lookAtHome(stage, home, 0.9);
    await stage.wait(0.35);
    sound.build(flowers / 4);
    particles.stars({ ...YARDS[home], h: 2.2 }, 20);
    await stage.wait(0.9);
  }
  if (event.full) {
    for (const { beast: other } of residents.of(home)) other.cheer(4, 0.5);
    sound.finished();
    await stage.wait(0.7);
    await sheets.card({ picture: sheets.family(members.map((m) => game.friend(planet, m))), ...(event.all ? CARDS.everybody : CARDS.happy), kind: 'together', over: true });
  }
  return event;
}

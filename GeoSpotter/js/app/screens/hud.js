// What the HUD tells about the game (ui/screens/hud.js draws it): the sign at the bottom, only when something is in reach (or while you run
// or bike, what still counts), and on the bag how many things wait in it. Your buddy on the profile button: app/walking/buddy.js; the
// XP, pollen and film you have: app/progress/rewards.js.

import { CONFIG, kindOf } from '../../config.js';
import { dotsOf } from '../../core/wildlife/clearing.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { say } from '../../ui/base/format.js';
import { PAIRS } from '../../data/wildlife/pairs.js';
import { care, collection, game, hud, inventory, movement, pairs, progress } from '../app.js';
import { rescueWaiting } from '../care/care.js';
import { thingInReach } from '../map/in-reach.js';
import { fastHint } from '../walking/walking.js';
import { zoneStatus } from '../wildlife/clearing.js';
import { tooFast } from '../world/avatar.js';

const W = WORDS.hud;

const FAST = {
  run: { art: 'ui:footprints', hue: 'leaf', name: W.run },
  bike: { art: 'ui:bike', hue: 'river', name: W.bike },
  vehicle: { art: 'ui:hourglass', hue: 'heather', name: W.vehicle },
};

/** The sign at the bottom. Called a few times a second. */
export function updateInteraction() {
  // Running or biking for a while: wildlife waits for walking pace, so say what still counts.
  const fast = fastHint();
  if (fast) return hud.setInteraction({ key: `fast:${fast}`, ...FAST[fast] });
  const poi = thingInReach();
  if (!poi) return hud.setInteraction(null);
  hud.setInteraction({ key: poi.id, ...(poi.spawn ? wildlife(poi) : place(poi)) });
}

/** An animal or a plant: take its picture, if you have film and don't rush by. Its colour is its look's, like its ring on the map. */
function wildlife({ name, spawn }) {
  const film = inventory.filmTotal;
  const act = !film ? W.noFilm : tooFast() ? W.slowDown : W.photograph;
  const can = act === W.photograph;
  const cost = can && film <= CONFIG.FILM.LOW ? { icon: 'ui:film', text: String(film) } : undefined;
  return { art: `art:${spawn.entry.art}`, own: spawn.tint || spawn.entry.tint, name, rarity: spawn.entry.rarity, act, can, cost };
}

/** A place: visit it, free who's there, or wait until it's ready again. */
function place(poi) {
  const k = kindOf(poi);
  const state = progress.stateOf(poi);
  const heart = rescueWaiting(poi) ? { icon: 'ui:hand-heart' } : undefined;
  const zone = k.nature && zoneStatus(poi);
  const it = {
    art: k.icon,
    hue: HUE_OF.kind[poi.kind],
    name: k.symbolic ? say(W.symbol, poi.name) : poi.name,
    dots: zone ? dotsOf(zone, CONFIG.CLEAR) : [],
  };
  if (state === 'open') return { ...it, act: k.action, can: true, cost: heart };
  if (state === 'cooldown') return { ...it, act: say(W.minutes, progress.minutesLeft(poi)) };
  if (state !== 'ready') return it;
  // One tap per stop. With several in reach, show how many are waiting.
  const waiting = [...game.nearIds].map((id) => game.pois.get(id)).filter((q) => !q.spawn && progress.stateOf(q) === 'ready').length;
  return { ...it, act: W.visit, can: true, cost: heart || (waiting > 1 ? { text: `×${waiting}` } : undefined) };
}

/** What waits in your bag: animals that can go home, rolls to open, and pairs to put together. */
const drawTodo = () => hud.setTodo(care.readyCount + inventory.count('roll') + pairs.ready(PAIRS, collection).length);
for (const save of [movement, inventory, collection, pairs]) save.on('changed', drawTodo);
drawTodo();

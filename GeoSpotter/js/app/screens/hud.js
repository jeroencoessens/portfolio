// What the HUD says about the game: the sign at the bottom, and how many things wait in your bag.

import { CONFIG, kindOf } from '../../config.js';
import { waitingIn } from '../../core/progress/inventory.js';
import { dotsOf } from '../../core/wildlife/clearing.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { say } from '../../ui/base/format.js';
import { PAIRS } from '../../data/wildlife/pairs.js';
import { FAST_ICON } from '../../data/world/world-labels.js';
import { care, collection, game, hud, inventory, movement, pairs, progress } from '../app.js';
import { rescueWaiting } from '../care/care.js';
import { thingInReach } from '../map/in-reach.js';
import { fastHint } from '../walking/walking.js';
import { zoneStatus } from '../wildlife/clearing.js';
import { tooFast } from '../world/avatar.js';

const W = WORDS.hud;

/** The sign at the bottom. */
export function updateInteraction() {
  // Wildlife waits for walking pace: say what still counts.
  const fast = fastHint();
  if (fast) return hud.setInteraction({ key: `fast:${fast}`, art: FAST_ICON[fast], hue: HUE_OF.fast[fast], name: W[fast] });
  const poi = thingInReach();
  if (!poi) return hud.setInteraction(null);
  hud.setInteraction({ key: poi.id, ...(poi.spawn ? wildlife(poi) : place(poi)) });
}

/** An animal or a plant, in the colour of its look. */
function wildlife({ name, spawn }) {
  const film = inventory.filmTotal;
  const can = film > 0 && !tooFast();
  const act = can ? W.photograph : film ? W.slowDown : W.noFilm;
  const more = film && !can ? { text: W.slowDown } : film <= CONFIG.FILM.LOW ? { icon: 'ui:film', text: String(film) } : undefined;
  return { art: `art:${spawn.entry.art}`, own: spawn.tint || spawn.entry.tint, name, rarity: spawn.entry.rarity, act, sign: 'ui:camera', can, more };
}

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
  if (state === 'open') return { ...it, act: k.action, sign: k.act.icon, can: true, more: heart };
  if (state === 'cooldown') {
    const act = say(W.minutes, progress.minutesLeft(poi));
    return { ...it, act, sign: 'ui:hourglass', more: { text: act } };
  }
  if (state !== 'ready') return it;
  // One tap for each stop: with several in reach, show how many wait.
  const waiting = [...game.nearIds].map((id) => game.pois.get(id)).filter((q) => !q.spawn && progress.stateOf(q) === 'ready').length;
  return { ...it, act: W.visit, sign: 'ui:gift', can: true, more: heart || (waiting > 1 ? { text: `×${waiting}` } : undefined) };
}

/** What waits in your bag, by its page. */
export const waiting = () => waitingIn({ inventory, pairs, collection, care }, PAIRS);
const drawTodo = () => hud.setTodo(Object.values(waiting()).reduce((sum, n) => sum + n, 0));
for (const save of [movement, inventory, collection, pairs]) save.on('changed', drawTodo);
drawTodo();

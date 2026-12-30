// Claiming a place: at once with the sign on the map, or on its card, where you spin the disc or press and hold.
// All it gives is paid and saved at once; then comes the show, which nothing waits for.

import { CONFIG, kindOf, madeUp } from '../../config.js';
import { takeDrops } from '../../core/places/places.js';
import { rollDrops } from '../../core/progress/inventory.js';
import { dotsOf } from '../../core/wildlife/clearing.js';
import { CRAYONS, HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { km, say, timeLeft } from '../../ui/base/format.js';
import { setViewTopColor } from '../../ui/base/status-bar.js';
import { app, care, catalogReady, game, placeCard, progress } from '../app.js';
import { rescue, rescueWaiting, showRescue } from '../care/care.js';
import { screenPointOf } from '../map/points.js';
import { pay, rewardFlow } from '../progress/rewards.js';
import { checkClears, zoneStatus } from '../wildlife/clearing.js';
import { stampPlace } from './stamps.js';

const W = WORDS.place;

/** Claim a place: all it gives, or null if there's nothing to do here now. */
function claim(poi) {
  const state = progress.stateOf(poi);
  if (state !== 'open' && state !== 'ready') return null;
  const k = kindOf(poi);
  const animalWaits = rescueWaiting(poi); // before the place counts as done
  const xp = state === 'open' ? progress.act(poi) : progress.visit(poi);
  const items = pay(rollDrops(takeDrops(poi.kind, CONFIG.POI_KINDS, care)));
  const newStamp = stampPlace(poi);
  const rescued = animalWaits ? rescue(k.rescue, poi) : null;
  return { xp, items, newStamp, rescued };
}

/** …and the show of it. from: a point on the screen */
function showClaim({ xp, items, newStamp, rescued }, from) {
  rewardFlow(from, xp, items, { stamp: newStamp });
  if (rescued) showRescue(rescued);
  checkClears();
}

export async function claimQuick(poi) {
  await catalogReady; // who waits here comes from the catalogue
  const got = claim(poi);
  if (got) showClaim(got, screenPointOf(poi.id));
}

/** What to do now, or what keeps you from it. */
function statusOf(poi, state, inReach) {
  if (state === 'done') return { text: kindOf(poi).act.done };
  if (state === 'cooldown') return { icon: 'ui:hourglass', title: W.again, text: say(WORDS.hud.minutes, progress.minutesLeft(poi)) };
  if (!inReach) return { icon: 'ui:footprints', text: km(game.distances.get(poi.id)) };
  return { icon: 'ui:hand', text: state === 'open' ? W.hold : W.spin };
}

const factsOf = (poi, zone, dots) => [
  rescueWaiting(poi) && kindOf(poi).stop && { icon: 'ui:hand-heart', text: W.waits },
  poi.expiresAt && { icon: 'ui:hourglass', text: say(W.stays, timeLeft(poi.expiresAt - Date.now())) },
  zone?.cleared && { icon: 'ui:paw-print', text: W.cleared },
  dots.length > 0 && { icon: 'ui:camera', text: W.area },
].filter(Boolean);

/** The card of a place, in reach or not. */
export async function openPlace(poi) {
  await catalogReady;
  const k = kindOf(poi);
  const state = progress.stateOf(poi);
  const inReach = game.isNear(poi.id);
  const canAct = inReach && progress.canAct(poi);
  const zone = k.nature ? zoneStatus(poi) : null;
  const dots = zone ? dotsOf(zone, CONFIG.CLEAR) : []; // the area to clear
  const hue = HUE_OF.kind[poi.kind];
  let got = null;
  setViewTopColor('place', CRAYONS[hue].bright);
  const disc = await placeCard.open({
    name: poi.name,
    hue,
    icon: state === 'done' ? k.act.icon : k.icon,
    doneIcon: k.act?.icon,
    kind: madeUp(poi)?.LABEL ?? k.label,
    mode: canAct ? (state === 'open' ? 'hold' : 'spin') : 'idle',
    status: statusOf(poi, state, inReach),
    about: [state === 'open' && k.act.open, madeUp(poi)?.NOTE].filter(Boolean),
    facts: factsOf(poi, zone, dots),
    dots,
    claimedText: k.act?.claimed || W.visited,
    visited: progress.visitedFraction(poi),
    onClaim: () => (got = claim(poi)),
    onWalk:
      !inReach && app.mode === 'sim'
        ? () => {
            app.sim.walkTo(poi.lat, poi.lng);
            placeCard.close();
          }
        : null,
  });
  setViewTopColor('place', null);
  if (got) showClaim(got, disc); // however the card was closed
}

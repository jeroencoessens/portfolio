// Claiming places: visiting a stop, rescuing at a captive place, a farm or a symbolic scene, bearing witness.
//   • quick: the sign at the bottom of the map claims the place in reach right away (one per tap)
//   • physical: tap a place on the map and its card opens (ui/places/place-card.js): spin the disc to
//     visit, press and hold to rescue. Out of reach it says how far.
// Everything a claim gives (XP, items, the stamp, the rescued animal) is paid and saved at once; only then comes the show, which
// nothing waits for: it flies to your bag and profile, and the animal's card follows when all is quiet.

import { CONFIG, kindOf } from '../../config.js';
import { dropsHere } from '../../core/places/places.js';
import { dotsOf } from '../../core/wildlife/clearing.js';
import { CRAYONS, HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { away, say, timeLeft } from '../../ui/base/format.js';
import { setViewTopColor } from '../../ui/base/status-bar.js';
import { app, care, catalogReady, game, inventory, placeCard, progress } from '../app.js';
import { rescue, rescueWaiting, showRescue } from '../care/care.js';
import { screenPointOf } from '../map/points.js';
import { dropsFor, rewardFlow } from '../progress/rewards.js';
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
  const items = inventory.add(dropsFor(dropsHere(poi.kind, CONFIG.POI_KINDS, care)));
  const newStamp = stampPlace(poi);
  const rescued = animalWaits ? rescue(k.rescue, poi) : null;
  return { xp, items, newStamp, rescued };
}

/** …and the show that goes with it. from: a point on screen. */
function showClaim({ xp, items, newStamp, rescued }, from) {
  rewardFlow(from, xp, items, { stamp: newStamp });
  if (rescued) showRescue(rescued);
  checkClears();
}

/** The sign, with a place in reach. */
export async function claimQuick(poi) {
  await catalogReady; // who waits here comes from the catalogue
  const got = claim(poi);
  if (got) showClaim(got, screenPointOf(poi.id));
}

/** What to do now, or what keeps you from it. */
function statusOf(poi, state, inReach) {
  if (state === 'done') return kindOf(poi).act.done;
  if (state === 'cooldown') return say(W.again, progress.minutesLeft(poi));
  if (!inReach) return away(game.distances.get(poi.id));
  return state === 'open' ? W.hold : W.spin;
}

/** What else there is to know: an animal that waits, how long a scene stays, what you get for photographing the whole area. */
const factsOf = (poi, zone, dots) => [
  rescueWaiting(poi) && kindOf(poi).stop && { icon: 'ui:hand-heart', text: W.waits },
  poi.expiresAt && { icon: 'ui:hourglass', text: say(W.stays, timeLeft(poi.expiresAt - Date.now())) },
  zone?.cleared && { icon: 'ui:paw-print', text: W.cleared },
  dots.length > 0 && { icon: 'ui:camera', text: W.area },
].filter(Boolean);

/** The place card: in reach or not; spin to visit, press and hold to rescue. */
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
  setViewTopColor(CRAYONS[hue].bright);
  const disc = await placeCard.open({
    name: poi.name,
    hue,
    icon: state === 'done' ? k.act.icon : k.icon,
    doneIcon: k.act?.icon,
    kind: k.symbolic ? CONFIG.SCENES.LABEL : k.label,
    mode: canAct ? (state === 'open' ? 'hold' : 'spin') : 'idle',
    status: statusOf(poi, state, inReach),
    about: [state === 'open' && k.act.open, k.symbolic && CONFIG.SCENES.NOTE].filter(Boolean),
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
  setViewTopColor(null);
  if (got) showClaim(got, disc); // however the card was closed
}

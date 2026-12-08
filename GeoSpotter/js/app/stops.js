// Claiming places: visiting a stop, liberating a captive place or bearing witness.
//   • quick: the action button claims the place in reach right away (one per tap)
//   • physical: tap a place on the map and its card opens (ui/place-card.js): spin the disc to
//     visit, press and hold to liberate. Out of reach it says how far.
// After a claim: reward bubbles, the place's stamp, a rescued animal (rescue places), and maybe
// a cleared area.

import { CONFIG } from '../config.js';
import { km } from '../ui/format.js';
import { app, game, inventory, placeCard, progress } from './app.js';
import { kindOf } from './places.js';
import { setViewTopColor } from './environment.js';
import { checkClears, zoneStatus } from './clearing.js';
import { maybeRescue, rescueWaiting } from './care.js';
import { stampPlace } from './stamps.js';
import { dropsFor, rewardFlow, screenPointOf } from './rewards.js';

/** Visit a stop or act at a bad place: XP + items now (no animation). null if there's nothing to do. */
function applyClaim(poi) {
  const k = kindOf(poi);
  const state = progress.stateOf(poi);
  if (state === 'open') return { xp: progress.act(poi), items: inventory.add(dropsFor(k.drops)) };
  if (state === 'ready') return { xp: progress.visit(poi), items: inventory.add(dropsFor(k.drops)) };
  return null;
}

/** Bubbles from the place, then what follows a claim. */
async function afterClaim(poi, { xp, items }) {
  await rewardFlow(screenPointOf(poi.id), xp, items);
  await stampPlace(poi);
  const k = kindOf(poi);
  if (k.rescue) await maybeRescue(k.rescue, poi); // the zoo's animal / the sanctuary's of the day
  checkClears();
}

/** The action button on a place in reach. */
export async function claimQuick(poi) {
  const res = applyClaim(poi);
  if (res) await afterClaim(poi, res);
}


/** The place card: in reach or not; spin to visit, press and hold to liberate. */
export async function openPlace(poi) {
  const k = kindOf(poi);
  const state = progress.stateOf(poi);
  const inReach = game.isNear(poi.id);
  const d = game.distances.get(poi.id) ?? Infinity;
  const canAct = inReach && (state === 'ready' || state === 'open');
  let status;
  if (!inReach) status = `Out of reach · ${km(d)} away. Walk closer.`;
  else if (state === 'cooldown') status = `Visited. Ready again in ${Math.ceil(progress.cooldownLeft(poi) / 60000)} min.`;
  else if (state === 'open' || state === 'done') status = k.act?.[state] || '';
  else if (state === 'ready') status = 'Swipe across the disc to visit';
  else status = 'Nothing to collect here. A good spot for wildlife, though.';

  // Under the status: why this place matters (a rescue, a cleared area, the area's dots).
  const badges = [];
  let dots;
  if (rescueWaiting(poi)) badges.push({ icon: 'ui:hand-heart', text: k.alignment === 'bad' ? 'An animal here needs rescuing' : 'An animal here needs a walk today' });
  if (k.nature) {
    const z = zoneStatus(poi);
    if (z.cleared) badges.push({ icon: 'ui:paw-print', text: 'Area cleared: animals are out' });
    else if (z.spawns.length) dots = [z.visited, ...z.spawns].slice(0, 9);
  }

  let res = null;
  setViewTopColor('#0d1f16'); // the card's dark edge, for the status bar
  const result = await placeCard.open({
    name: poi.name,
    kind: k,
    icon: k.icon || 'ui:map-pin',
    mode: canAct ? (state === 'open' ? 'hold' : 'spin') : 'idle',
    status,
    claimedText: k.act?.claimed || 'Done!',
    visited: progress.visitedFraction(poi),
    spent: progress.isSpent(poi),
    badges,
    dots,
    walkThere: !inReach && app.mode === 'sim',
    itemIcon: (id) => CONFIG.ITEMS[id],
    onClaim: () => (res = applyClaim(poi)),
    onWalk: () => {
      app.sim?.walkTo(poi.lat, poi.lng);
      placeCard.close();
    },
  });
  setViewTopColor(null);
  if (result === 'claimed' && res) await afterClaim(poi, res);
}

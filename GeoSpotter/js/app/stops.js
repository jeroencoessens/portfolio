// Claiming places: visiting a stop, rescuing at a captive place, a farm or a symbolic scene, bearing witness.
//   • quick: the action button claims the place in reach right away (one per tap)
//   • physical: tap a place on the map and its card opens (ui/place-card.js): spin the disc to
//     visit, press and hold to rescue. Out of reach it says how far.
// Everything a claim gives (XP, items, the stamp, the rescued animal) is paid and saved at once; only then
// comes the show: reward bubbles, the stamp, the animal's card, and maybe a cleared area.

import { CONFIG } from '../config.js';
import { km, timeLeft } from '../ui/format.js';
import { app, catalogReady, game, inventory, placeCard, progress } from './app.js';
import { kindOf, refreshVisualState } from './places.js';
import { setViewTopColor } from './environment.js';
import { checkClears, zoneStatus } from './clearing.js';
import { rescue, rescueWaiting, showRescue } from './care.js';
import { showStamp, stampPlace } from './stamps.js';
import { dropsFor, rewardFlow, screenPointOf } from './rewards.js';

/** Claim a place: all it gives, or null if there's nothing to do here now. */
function claim(poi) {
  const state = progress.stateOf(poi);
  if (state !== 'open' && state !== 'ready') return null;
  const k = kindOf(poi);
  const animalWaits = rescueWaiting(poi); // before the place counts as done
  const xp = state === 'open' ? progress.act(poi) : progress.visit(poi);
  const items = inventory.add(dropsFor(k.drops));
  const newStamp = stampPlace(poi);
  const rescued = animalWaits ? rescue(k.rescue, poi) : null;
  refreshVisualState(poi); // its beam goes out
  return { xp, items, newStamp, rescued };
}

/** …and the show that goes with it. */
async function showClaim(poi, { xp, items, newStamp, rescued }) {
  await rewardFlow(screenPointOf(poi.id), xp, items);
  if (newStamp) await showStamp(poi);
  if (rescued) showRescue(rescued);
  checkClears();
}

/** The action button on a place in reach. */
export async function claimQuick(poi) {
  await catalogReady; // who waits here comes from the catalogue
  const got = claim(poi);
  if (got) await showClaim(poi, got);
}

/** What the card says under the disc. */
function statusOf(poi, state, inReach) {
  const k = kindOf(poi);
  if (!inReach) return `Out of reach · ${km(game.distances.get(poi.id) ?? Infinity)} away. Walk closer.`;
  if (state === 'cooldown') return `Visited. Ready again in ${Math.ceil(progress.cooldownLeft(poi) / 60000)} min.`;
  if (state === 'ready') return 'Swipe across the disc to visit';
  return k.act?.[state] || 'Nothing to collect here. A good spot for wildlife, though.';
}

/** Why this place matters: a rescue, how long a scene stays, a cleared area. */
function badgesOf(poi, zone) {
  const badges = [];
  if (rescueWaiting(poi)) badges.push({ icon: 'ui:hand-heart', text: kindOf(poi).rescue === 'sanctuary' ? 'An animal here needs a walk today' : 'An animal here needs rescuing' });
  if (poi.expiresAt) badges.push({ icon: 'ui:hourglass', text: `Here for another ${timeLeft(poi.expiresAt - Date.now())}` });
  if (zone?.cleared) badges.push({ icon: 'ui:paw-print', text: 'Area cleared: animals are out' });
  return badges;
}

/** The place card: in reach or not; spin to visit, press and hold to rescue. */
export async function openPlace(poi) {
  await catalogReady;
  const k = kindOf(poi);
  const state = progress.stateOf(poi);
  const inReach = game.isNear(poi.id);
  const canAct = inReach && progress.canAct(poi);
  const zone = k.nature ? zoneStatus(poi) : null;
  let got = null;
  setViewTopColor('#0d1f16'); // the card's dark edge, for the status bar
  await placeCard.open({
    name: poi.name,
    color: k.color,
    icon: k.icon,
    label: k.symbolic ? CONFIG.SCENES.LABEL : k.label,
    note: k.symbolic ? CONFIG.SCENES.NOTE : '',
    mode: canAct ? (state === 'open' ? 'hold' : 'spin') : 'idle',
    status: statusOf(poi, state, inReach),
    claimedText: k.act?.claimed || 'Visited!',
    visited: progress.visitedFraction(poi),
    spent: progress.isSpent(poi),
    badges: badgesOf(poi, zone),
    dots: zone && !zone.cleared && zone.spawns.length ? [zone.visited, ...zone.spawns].slice(0, 9) : [], // the area to clear
    itemIcon: (id) => CONFIG.ITEMS[id],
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
  if (got) await showClaim(poi, got); // however the card was closed
}

// Rescue & recovery: animals that need care come from rescue places, recover with your km, and then go
// back to the wild, or to a sanctuary if they're farm animals. The rules are in core/rescue.js (who, where,
// what it pays) and core/movement.js (patients, slots, recovery); this runs and shows it. Rescue places
// are landmarks on the map (big, with a light beam while an animal waits).

import { CONFIG } from '../config.js';
import { bearingDeg, haversineM } from '../core/geo.js';
import { groupHas } from '../core/groups.js';
import { patientFor, releaseRewards, rescueWaiting as waitingAt, takeIn } from '../core/rescue.js';
import { PATIENT_FROM } from '../data/world-labels.js';
import { showMoment } from '../ui/moment.js';
import { buzz } from '../ui/bubbles.js';
import { km } from '../ui/format.js';
import { wait } from '../ui/motion.js';
import { app, bubbles, collection, game, hud, inventory, menus, movement, progress, world } from './app.js';
import { kindOf } from './places.js';
import { refreshBadges } from './hud.js';
import { later } from './feedback-queue.js';
import { avatarPoint, rewardFlow, rewardIcons } from './rewards.js';

const C = CONFIG.MOVEMENT.CARE;
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const xpIcon = (xp) => ({ icon: 'ui:star', color: '#3ccf6b', count: `+${xp} XP` });
const isFarmed = (entry) => groupHas(CONFIG.GROUPS, entry, 'farmed');

/** Is an animal waiting to be rescued here? (Captive places, farms and scenes until you free it; sanctuaries once a day.) */
export function rescueWaiting(poi) {
  if (poi.spawn) return false;
  const kind = kindOf(poi);
  return waitingAt(kind, { done: progress.stateOf(poi) !== 'open', sanctuaryReady: kind.rescue === 'sanctuary' && movement.sanctuaryReady(poi.id) });
}

/**
 * Take in the animal of a place (or, without one, any of the region): who it is, and where it goes.
 * @param {'liberated'|'sanctuary'|'cleared'|'test'} source
 * @returns {{source:string, entry:object, patient:object|null, xp:number}|null}  for showRescue(); null = nobody lives here
 */
export function rescue(source, poi = null) {
  const from = poi ? CONFIG.FARMS.TYPES[poi.farm] || kindOf(poi) : undefined;
  const entry = patientFor({ catalog: app.catalog, realm: world.ctx?.realm, groups: CONFIG.GROUPS, rarityWeight: CONFIG.SPAWNS.RARITY_WEIGHT, source, from, placeId: poi?.id });
  if (!entry) return null;
  const { patient, xp } = takeIn(movement, entry, { source, placeId: poi?.id, care: C });
  if (xp) progress.grant(null, xp, 'rescued');
  return { source, entry, patient, xp };
}

/** Its card, when nothing else is going on. */
export function showRescue({ source, entry: e, patient, xp }) {
  later(async () => {
    if (!patient && !xp) return hud.toast('Your care is full. This animal waits at the sanctuary until you have room.', { icon: 'ui:hand-heart', ms: 5000 });
    await showMoment({
      art: `art:${e.art}`,
      tint: e.tint,
      kicker: PATIENT_FROM[source],
      title: e.name,
      sub: !patient ? 'Your care is full, so a sanctuary takes it in.' : patient.slot ? `It needs ${km(patient.needM)} of walking with you to recover.` : 'It waits for a free care slot.',
      rewards: xp ? [xpIcon(xp)] : [],
      button: patient ? 'Take care of it' : 'Wave goodbye',
    });
    if (patient) await bubbles.burst(avatarPoint(), [{ icon: 'ui:hand-heart', color: '#ff6f91', count: 1, target: 'bag' }]);
    else await rewardFlow(avatarPoint(), xp);
  });
}

/** The goodbye: rewards, a mark in the sticker book, and off it goes. */
export async function release(uid) {
  const patient = movement.release(uid);
  const e = patient && app.byId.get(patient.speciesId);
  if (!e) return;
  menus.close();
  const { xp, items: loot } = releaseRewards(e, C);
  const items = inventory.add(loot);
  collection.markReleased(e, world.biome || null, world.ctx || {});
  progress.grant(null, xp, 'released');
  await showMoment({
    art: `art:${e.art}`,
    tint: e.tint,
    kicker: isFarmed(e) ? 'Off to a sanctuary' : 'Back to the wild',
    title: e.name,
    release: true,
    rewards: [xpIcon(xp), ...rewardIcons(items)],
    button: isFarmed(e) ? 'Say goodbye' : 'Let it go',
  });
  app.layer?.companions.release(e);
  await wait(900);
  await rewardFlow(avatarPoint(), xp, items);
  refreshBadges();
}

/** The nearest places with an animal waiting, for the Care tab ("640 m NE"). */
function rescuePlaces(max = 6) {
  const p = game.player;
  if (!p.hasFix) return [];
  return [...game.pois.values()]
    .filter(rescueWaiting)
    .map((poi) => ({ poi, d: game.distances.get(poi.id) ?? haversineM(p.lat, p.lng, poi.lat, poi.lng) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map(({ poi, d }) => ({ name: poi.name, kind: poi.kind, distanceM: d, direction: COMPASS[Math.round(bearingDeg(p.lat, p.lng, poi.lat, poi.lng) / 45) % 8] }));
}

movement.on('recovered', ({ patient }) => {
  const e = app.byId.get(patient.speciesId);
  const next = e && isFarmed(e) ? 'A sanctuary has room for it: open your bag.' : 'Let it go from your bag!';
  hud.toast(`${e?.name || 'Your patient'} has recovered. ${next}`, { icon: 'ui:hand-heart', ms: 5000 });
  buzz([20, 30, 20]);
  refreshBadges();
});

menus.on({ release, rescuePlaces });

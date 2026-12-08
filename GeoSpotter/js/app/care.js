// Rescue & recovery: animals that need care come from rescue places, recover with your km, and go
// back to the wild in a release ceremony. The rules are in core/rescue.js (who, where, what it
// pays) and core/movement.js (patients, slots, recovery); this shows it. Rescue places are
// landmarks on the map (big, with a light beam while an animal waits).

import { CONFIG } from '../config.js';
import { bearingDeg, haversineM } from '../core/geo.js';
import { patientFor, releaseRewards, rescueHappens, rescueWaiting as waitingAt } from '../core/rescue.js';
import { showMoment } from '../ui/moment.js';
import { buzz } from '../ui/bubbles.js';
import { km } from '../ui/format.js';
import { app, bubbles, catalogReady, collection, game, hud, inventory, menus, movement, progress, world } from './app.js';
import { refreshVisualStates } from './places.js';
import { refreshBadges } from './hud.js';
import { later, wait } from './feedback-queue.js';
import { avatarPoint, rewardFlow, rewardIcons } from './rewards.js';

const C = CONFIG.MOVEMENT.CARE;
const RESCUE_KICKER = { liberated: 'Rescued', sanctuary: 'A patient from the sanctuary', cleared: 'Found hurt nearby', test: 'Test patient' };
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/** Is an animal waiting to be rescued here? (Captive places until liberated; sanctuaries once a day.) */
export function rescueWaiting(poi) {
  const kind = CONFIG.POI_KINDS[poi.kind];
  if (!kind?.rescue) return false;
  return waitingAt(kind, { done: progress.stateOf(poi) !== 'open', sanctuaryReady: movement.sanctuaryReady(poi.id) });
}

/** After a claim or a cleared area: take in a patient if this source has one. */
export async function maybeRescue(source, poi) {
  if (source === 'sanctuary') {
    if (!movement.sanctuaryReady(poi.id)) return;
    if (await rescue(source, poi)) movement.markSanctuary(poi.id);
    refreshVisualStates(); // its beacon dims until tomorrow
    return;
  }
  if (rescueHappens(source, C)) await rescue(source, poi);
}

/** Take in an animal from the region that needs a walk to recover. Returns the patient, or null. */
export async function rescue(source, poi = null) {
  await catalogReady;
  const entry = patientFor({ catalog: app.catalog, realm: world.ctx?.realm, groups: CONFIG.GROUPS, rarityWeight: CONFIG.SPAWNS.RARITY_WEIGHT, source, placeId: poi?.id });
  if (!entry) return null;
  const patient = movement.admit(entry, source);
  if (!patient) {
    hud.toast('Your care slots are full. Walk to help your patients recover first.', { icon: 'ui:hand-heart', warn: true });
    return null;
  }
  later(async () => {
    await showMoment({
      art: `art:${entry.art}`,
      tint: entry.tint,
      kicker: RESCUE_KICKER[source] || 'Rescued',
      title: entry.name,
      sub: patient.slot ? `It needs ${km(patient.needM)} of walking with you to recover.` : 'It waits for a free care slot.',
      button: 'Take care of it',
    });
    await bubbles.burst(avatarPoint(), [{ icon: 'ui:hand-heart', color: '#ff6f91', count: 1, target: 'bag' }]);
  });
  return patient;
}

/** The release ceremony: rewards, a "released" mark in the sticker book, and off it runs. */
export async function release(uid) {
  const patient = movement.release(uid);
  const e = patient && app.byId.get(patient.speciesId);
  if (!e) return;
  menus.close();
  const { xp, items: loot } = releaseRewards(e, C);
  const items = inventory.add(loot);
  collection.markReleased(e, world.biome || null, world.ctx || {});
  progress.grant(null, xp, 'Released', 'release');
  await showMoment({
    art: `art:${e.art}`,
    tint: e.tint,
    kicker: 'Back to the wild',
    title: e.name,
    release: true,
    rewards: [{ icon: 'ui:star', color: '#3ccf6b', count: `+${xp} XP` }, ...rewardIcons(items)],
    button: 'Let it go',
  });
  app.layer?.releaseAnimal(e);
  await wait(900);
  await rewardFlow(avatarPoint(), xp, items);
  refreshBadges();
}

/** The nearest places with an animal waiting, for the Care tab ("640 m NE"). */
function rescuePlaces(max = 5) {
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
  hud.toast(`${e?.name || 'Your patient'} has recovered. Release it from your bag!`, { icon: 'ui:hand-heart', ms: 5000 });
  buzz([20, 30, 20]);
  refreshBadges();
});

menus.on({ release, rescuePlaces });

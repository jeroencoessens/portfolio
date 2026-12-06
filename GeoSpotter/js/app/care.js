// Rescue & recovery: animals that need care come from rescue places (core/movement.js keeps the
// patients and slots), recover with your km, and go back to the wild in a release ceremony.
//   • liberating a captive place: always (the same animal for everyone at that place)
//   • a sanctuary: its one animal of the day, on your first visit
//   • a cleared area: sometimes (CARE.CLEAR_CHANCE)
// Rescue places are landmarks on the map (big, with a light beam while an animal waits).

import { CONFIG } from '../config.js';
import { bearingDeg, haversineM } from '../core/geo.js';
import { hash32, hashString, pickWeighted, unit } from '../core/spawns.js';
import { showMoment } from '../ui/moment.js';
import { buzz } from '../ui/bubbles.js';
import { km } from '../ui/format.js';
import { app, bubbles, catalogReady, collection, game, hud, inventory, menus, movement, progress, world } from './app.js';
import { refreshVisualStates } from './places.js';
import { refreshBadges } from './hud.js';
import { later, wait } from './feedback-queue.js';
import { avatarPoint, rewardFlow, rewardIcons } from './rewards.js';

const C = CONFIG.MOVEMENT.CARE;
const PATIENT_GROUPS = ['bird', 'mammal', 'reptile', 'amphibian'];
const RESCUE_KICKER = { liberated: 'Rescued', sanctuary: 'A patient from the sanctuary', cleared: 'Found hurt nearby', test: 'Test patient' };
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/** Is an animal waiting to be rescued here? (Captive places until liberated; sanctuaries once a day.) */
export function rescueWaiting(poi) {
  if (!CONFIG.POI_KINDS[poi.kind]?.rescue) return false;
  return poi.kind === 'sanctuary' ? movement.sanctuaryReady(poi.id) : progress.stateOf(poi) === 'open';
}

/** After a claim or a cleared area: take in a patient if this source has one. */
export async function maybeRescue(source, poi) {
  if (source === 'sanctuary') {
    if (!movement.sanctuaryReady(poi.id)) return;
    if (await rescue(source, poi)) movement.markSanctuary(poi.id);
    refreshVisualStates(); // its beacon dims until tomorrow
    return;
  }
  if (source === 'cleared' && Math.random() >= C.CLEAR_CHANCE) return;
  await rescue(source, poi);
}

/** Take in an animal from the region that needs a walk to recover. Returns the patient, or null. */
export async function rescue(source, poi = null) {
  await catalogReady;
  const realm = world.ctx?.realm;
  const pool = app.catalog.filter((e) => PATIENT_GROUPS.includes(e.group) && (e.realms.includes('*') || e.realms.includes(realm)));
  if (!pool.length) return null;
  const weights = pool.map((e) => CONFIG.SPAWNS.RARITY_WEIGHT[e.rarity] || 1);
  // A liberated place always hands over the same animal (seeded by the place); the rest is a surprise.
  const u = source === 'liberated' && poi ? unit(hash32(hashString(poi.id), 7)) : Math.random();
  const entry = pickWeighted(pool, weights, u);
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
  const xp = C.RELEASE_XP[e.rarity] || 100;
  const loot = { pollen: C.RELEASE_POLLEN[e.rarity] || 100 };
  if (Math.random() < C.RELEASE_SEED_CHANCE) loot.seed = 1;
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

// Rescue & recovery: animals that need care come from rescue places, recover with your km, and then go back to the wild, or to a
// sanctuary if they're farm animals. A meal helps them along. The rules are in core/care/ (rescue.js:
// who, where, what it pays; care.js: patients and how they recover); this runs and shows it. Rescue places are landmarks on the map (big, with a
// light beam while an animal waits).

import { CONFIG, kindOf } from '../../config.js';
import { bearingDeg } from '../../core/base/geo.js';
import { groupHas } from '../../core/wildlife/groups.js';
import { regionsAt } from '../../core/world/regions.js';
import { patientFor, releaseRewards, rescueWaiting as waitingAt, takeIn } from '../../core/care/rescue.js';
import { REGIONS } from '../../data/world/regions.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { PATIENT_FROM } from '../../data/world/world-labels.js';
import { showMoment } from '../../ui/screens/moment.js';
import { km, say } from '../../ui/base/format.js';
import { buzz, wait } from '../../ui/base/motion.js';
import { app, care, collection, game, hud, inventory, menus, progress, world } from '../app.js';
import { later } from '../base/one-at-a-time.js';
import { avatarPoint } from '../map/points.js';
import { rewardFlow, rewardIcons, xpIcon } from '../progress/rewards.js';

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const W = WORDS.moment;
const isFarmed = (entry) => groupHas(CONFIG.GROUPS, entry, 'farmed');

/** Is an animal waiting to be rescued here? (Captive places, farms and scenes until you free it; sanctuaries once a day.) */
export function rescueWaiting(poi) {
  if (poi.spawn) return false;
  const kind = kindOf(poi);
  return waitingAt(kind, { done: progress.stateOf(poi) !== 'open', sanctuaryReady: kind.rescue === 'sanctuary' && care.hasToday(poi.id) });
}

/**
 * Take in the animal of a place (or, without one, any that lives where you are): who it is, and where it goes.
 * @param {'liberated'|'sanctuary'|'cleared'|'test'} source
 * @returns {{source:string, entry:object, patient:object|null, xp:number}|null}  for showRescue(); null = nobody lives here
 */
export function rescue(source, poi = null) {
  const from = poi ? CONFIG.FARMS.TYPES[poi.farm] || kindOf(poi) : undefined;
  const regions = poi ? regionsAt(poi.lat, poi.lng, REGIONS) : world.ctx?.regions ?? [];
  const entry = patientFor({ catalog: app.catalog, regions, groups: CONFIG.GROUPS, spawns: CONFIG.SPAWNS, source, from, placeId: poi?.id });
  if (!entry) return null;
  const { patient, xp } = takeIn(care, entry, { source, placeId: poi?.id });
  if (xp) progress.grant(null, xp, 'rescued');
  return { source, entry, patient, xp };
}

/** Its card, when nothing else is going on. */
export function showRescue({ source, entry: e, patient, xp }) {
  later(async () => {
    if (!patient && !xp) return hud.toast(WORDS.toast.careFull, { icon: 'ui:hand-heart', ms: 5000 });
    await showMoment({
      art: `art:${e.art}`,
      tint: e.tint,
      hue: HUE_OF.page.care,
      title: e.name,
      sub: `${PATIENT_FROM[source]}. ${!patient ? W.toSanctuary : !patient.slot ? W.waits : W.toCare}`,
      rewards: patient ? [{ icon: 'ui:footprints', count: say(W.walkFor, km(patient.needM)) }] : [xpIcon(xp)],
      button: patient ? W.care : W.wave,
    });
    return rewardFlow(avatarPoint(), xp, {}, { more: patient ? [{ icon: 'ui:hand-heart', count: 1, target: 'bag' }] : [] });
  });
}

/** Give a patient something to eat: it's better sooner (core/care/care.js). Only in care: a wild animal finds its own. */
function feed(uid) {
  if (!inventory.count('meal') || !care.feed(uid)) return;
  inventory.use('meal');
  buzz(20);
}

/** The goodbye: rewards, a mark in the collection, and off it goes. */
export async function release(uid) {
  const patient = care.release(uid);
  const e = patient && app.byId.get(patient.speciesId);
  if (!e) return;
  menus.close();
  const { xp, items: loot } = releaseRewards(e, CONFIG.MOVEMENT.CARE);
  const items = inventory.add(loot);
  collection.markReleased(e, world.biome || null, world.ctx || {});
  progress.grant(null, xp, 'released');
  await showMoment({
    art: `art:${e.art}`,
    tint: e.tint,
    hue: HUE_OF.page.care,
    title: isFarmed(e) ? W.home : W.wild,
    sub: e.name,
    eager: true,
    rewards: [xpIcon(xp), ...rewardIcons(items)],
    button: isFarmed(e) ? W.wave : W.letGo,
  });
  app.layer?.companions.release(e);
  await wait(900);
  rewardFlow(avatarPoint(), xp, items);
}

/** The nearest places with an animal waiting, for the Care tab ("640 m NE"). */
function rescuePlaces() {
  const { lat, lng } = game.player;
  return game
    .nearestOf(rescueWaiting, 6)
    .map(({ poi, distanceM }) => ({ name: poi.name, kind: poi.kind, distanceM, direction: COMPASS[Math.round(bearingDeg(lat, lng, poi.lat, poi.lng) / 45) % 8] }));
}

care.on('recovered', ({ patient }) => {
  const e = app.byId.get(patient.speciesId);
  if (!e) return;
  later(() => {
    buzz([20, 30, 20]);
    return hud.toast(say(WORDS.toast.ready, e.name), { icon: 'ui:hand-heart', ms: 5000 });
  });
});

menus.on({ release, feed, rescuePlaces });

// Rescue and recovery: who you take in, their cards, and letting them go when they're well. The rules: core/care/.

import { CONFIG, kindOf } from '../../config.js';
import { groupHas } from '../../core/wildlife/groups.js';
import { regionsAt } from '../../core/world/regions.js';
import { patientFor, releaseRewards, rescueWaiting as waitingAt, takeIn } from '../../core/care/rescue.js';
import { REGIONS } from '../../data/world/regions.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { PATIENT_FROM } from '../../data/world/world-labels.js';
import { km, say } from '../../ui/base/format.js';
import { buzz, wait } from '../../ui/base/motion.js';
import { app, care, collection, game, hud, inventory, menus, moment, progress, world } from '../app.js';
import { exclusive, later } from '../base/one-at-a-time.js';
import { avatarPoint } from '../map/points.js';
import { pay, rewardFlow, rewardIcons, xpIcon } from '../progress/rewards.js';

const W = WORDS.moment;
const isFarmed = (entry) => groupHas(CONFIG.GROUPS, entry, 'farmed');

export function rescueWaiting(poi) {
  if (poi.spawn) return false;
  const kind = kindOf(poi);
  return waitingAt(kind, { done: progress.stateOf(poi) !== 'open', sanctuaryReady: kind.rescue === 'sanctuary' && care.hasToday(poi.id) });
}

/**
 * Take in the animal of a place, or, without one, any that lives where you are.
 * @param {'liberated'|'sanctuary'|'cleared'|'test'} source
 * @returns {{source:string, entry:object, patient:object|null, xp:number}|null}  for showRescue(). patient: null = no room for it; null = nobody lives here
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
    const far = patient && km(patient.needM);
    await moment.open({
      art: `art:${e.art}`,
      tint: e.tint,
      hue: HUE_OF.page.care,
      title: e.name,
      sub: patient ? PATIENT_FROM[source] : W.toSanctuary,
      ...(patient ? { walk: { far, to: isFarmed(e) ? 'ui:house' : 'ui:free', words: say(W.toCare, far) } } : { rewards: [xpIcon(xp)] }),
      button: patient ? W.care : W.wave,
    });
    return rewardFlow(avatarPoint(), xp, {}, { more: patient ? [{ icon: 'ui:hand-heart', count: 1, target: 'bag' }] : [] });
  });
}

function feed(uid) {
  if (!inventory.count('meal') || !care.feed(uid)) return;
  inventory.use('meal');
  buzz(20);
}

export function release(uid) {
  menus.close();
  return exclusive(() => letGo(uid));
}

async function letGo(uid) {
  const patient = care.release(uid);
  const e = patient && app.byId.get(patient.speciesId);
  if (!e) return;
  const { xp, items: loot } = releaseRewards(e, CONFIG.MOVEMENT.CARE);
  const items = pay(loot);
  collection.markReleased(e);
  progress.grant(null, xp, 'released');
  await moment.open({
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

const rescuePlaces = () => game.nearestOf(rescueWaiting, 6).map(({ poi: { id, name, kind }, distanceM }) => ({ id, name, kind, distanceM }));

care.on('recovered', ({ patient }) => {
  const e = app.byId.get(patient.speciesId);
  if (!e) return;
  later(() => {
    buzz([20, 30, 20]);
    return hud.toast(say(WORDS.toast.ready, e.name), { icon: 'ui:hand-heart', ms: 5000 });
  });
});

menus.on({ release, feed, rescuePlaces });

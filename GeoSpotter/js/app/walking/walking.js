// Walks: what counts as walked is credited, and what that earns is paid and shown.

import { CONFIG } from '../../config.js';
import { DistanceTracker } from '../../core/walking/distance.js';
import { markerDrops } from '../../core/walking/movement.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { say } from '../../ui/base/format.js';
import { buzz, wait } from '../../ui/base/motion.js';
import { app, game, hud, moment, movement, world } from '../app.js';
import { later } from '../base/one-at-a-time.js';
import { avatarPoint, objectPoint } from '../map/points.js';
import { pay, rewardFlow, rewardIcons } from '../progress/rewards.js';
import { speedNow } from '../world/avatar.js';
import { buddyEntry, buddyInfo, updateMood } from './buddy.js';

const M = CONFIG.MOVEMENT;
const tracker = new DistanceTracker(M);

/** For every frame. now: its performance.now() */
export function trackMovement(now) {
  const p = game.player;
  const speed = speedNow();
  updateMood(now, speed, world.biome);
  const step = tracker.update(p.lat, p.lng, speed, now);
  if (step) movement.credit(step.metres, { band: step.band, biome: world.biome || null, buddy: buddyInfo() });
}

/** 'run' | 'bike' | 'vehicle' once you go that fast for a while, else null. */
export const fastHint = (now = performance.now()) => tracker.fastHint(now);

/** For testing: as if you walked this far. favourite: in your buddy's favourite biome */
export function creditTest(metres, { favourite = false } = {}) {
  const biome = favourite ? buddyEntry()?.biomes[0] || 'park' : world.biome || 'park';
  movement.credit(metres, { band: 'walk', biome, buddy: buddyInfo() });
}

// --- what a km earns ---

// Paid at once, because the save already has the milestone; only the show waits.
movement.on('marker', ({ km: k }) => {
  const items = pay(markerDrops(k, M));
  later(async () => {
    const post = app.layer?.companions.popSignpost();
    buzz(30);
    await wait(500); // let it pop up first
    await rewardFlow(objectPoint(post), 0, items);
    if (items.roll) hud.toast(WORDS.toast.roll, { icon: 'ui:canister', ms: 5000 });
  });
});

movement.on('weekly', ({ km: k }) => {
  const items = pay(M.WEEKLY_REWARDS[k], { gift: true });
  later(async () => {
    await moment.open({
      icon: 'ui:route',
      hue: HUE_OF.page.walks,
      title: say(WORDS.moment.week, k),
      sub: WORDS.moment.weekSub,
      dots: M.WEEKLY_KM.map((g) => movement.weekReached().includes(g)),
      rewards: rewardIcons(items),
    });
    await rewardFlow(avatarPoint(), 0, items);
  });
});

movement.on('badge', ({ km: k, biome }) => {
  const { icon, label } = CONFIG.BIOMES[biome] || { icon: 'ui:medal' };
  later(() => hud.toast(label ? say(WORDS.toast.badgeOf, k, label.toLowerCase()) : say(WORDS.toast.badge, k), { icon, ms: 4500 }));
});

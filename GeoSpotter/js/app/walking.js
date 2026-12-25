// Walks (movement rewards, web phase; docs/MOVEMENT-REWARDS.md): feeds positions to
// core/distance.js (which movement counts as walked) and the credit to core/movement.js, and
// shows what it earns: a signpost with a reward every km, weekly goals, badges. The buddy
// (app/buddy.js) and patients (app/care.js) use the same credited distance. Also the
// sign that says how fast you go.

import { CONFIG } from '../config.js';
import { DistanceTracker } from '../core/distance.js';
import { markerDrops } from '../core/movement.js';
import { HUE_OF } from '../data/theme.js';
import { WORDS } from '../data/words.js';
import { showMoment } from '../ui/moment.js';
import { buzz } from '../ui/device.js';
import { say } from '../ui/format.js';
import { wait } from '../ui/motion.js';
import { app, game, hud, inventory, menus, movement, world } from './app.js';
import { buddyEntry, buddyInfo, updateMood } from './buddy.js';
import { refreshBadges } from './hud.js';
import { later } from './feedback-queue.js';
import { speedNow } from './location.js';
import { avatarPoint, objectPoint, payGift, rewardFlow } from './rewards.js';

const M = CONFIG.MOVEMENT;
const tracker = new DistanceTracker(M);

/** Every frame (now = the frame's performance.now()): credit what counts as walked, update the buddy's mood. */
export function trackMovement(now) {
  const p = game.player;
  const speed = speedNow();
  updateMood(now, speed, world.biome);
  const step = tracker.update(p.lat, p.lng, speed, now);
  if (step) movement.credit(step.metres, { band: step.band, biome: world.biome || null, buddy: buddyInfo() });
}

/** 'run' | 'bike' | 'vehicle' after FAST_HINT_S above walking pace, else null (the sign at the bottom). */
export const fastHint = (now = performance.now()) => tracker.fastHint(now);

/** Debug: credit distance as if walked (in the buddy's favourite biome if asked). */
export function creditTest(metres, { favourite = false } = {}) {
  const biome = favourite ? buddyEntry()?.biomes[0] || 'park' : world.biome || 'park';
  movement.credit(metres, { band: 'walk', biome, buddy: buddyInfo() });
}

// --- what a km earns ------------------------------------------------------------------------------

// Rewards are paid at once (the save already has the milestone); only the show waits for a quiet moment.
movement.on('marker', ({ km: k }) => {
  const items = inventory.add(markerDrops(k, M));
  later(async () => {
    const post = app.layer?.companions.popSignpost();
    buzz(30);
    await wait(500); // let it pop up first
    await rewardFlow(objectPoint(post), 0, items);
    if (items.roll) hud.toast(WORDS.toast.roll, { icon: 'ui:canister', ms: 5000 });
  });
});

movement.on('weekly', ({ km: k }) => {
  const { items, icons } = payGift(M.WEEKLY_REWARDS[k]);
  later(async () => {
    await showMoment({
      icon: 'ui:route',
      hue: HUE_OF.page.walks,
      title: say(WORDS.moment.week, k),
      sub: WORDS.moment.weekSub,
      dots: M.WEEKLY_KM.map((g) => movement.weekReached().includes(g)),
      rewards: icons,
    });
    await rewardFlow(avatarPoint(), 0, items);
  });
});

movement.on('badge', ({ km: k, biome }) => {
  const { icon, label } = CONFIG.BIOMES[biome] || { icon: 'ui:medal' };
  later(() => hud.toast(label ? say(WORDS.toast.badgeOf, k, label.toLowerCase()) : say(WORDS.toast.badge, k), { icon, ms: 4500 }));
});

movement.on('changed', () => {
  refreshBadges();
  menus.refresh();
});

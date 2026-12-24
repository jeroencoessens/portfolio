// Walks (movement rewards, web phase; docs/MOVEMENT-REWARDS.md): feeds positions to
// core/distance.js (which movement counts as walked) and the credit to core/movement.js, and
// shows what it earns: a signpost with a reward every km, weekly goals, badges. The buddy
// (app/buddy.js) and patients (app/care.js) use the same credited distance. Also the
// "running / biking" pill.

import { CONFIG } from '../config.js';
import { DistanceTracker } from '../core/distance.js';
import { markerDrops, weeklyRewards } from '../core/movement.js';
import { showMoment } from '../ui/moment.js';
import { buzz } from '../ui/bubbles.js';
import { wait } from '../ui/motion.js';
import { FOSTER_LOOK } from '../ui/format.js';
import { app, game, hud, inventory, menus, movement, world } from './app.js';
import { buddyEntry, buddyInfo, updateMood } from './buddy.js';
import { refreshBadges } from './hud.js';
import { later } from './feedback-queue.js';
import { speedNow } from './location.js';
import { avatarPoint, objectPoint, rewardFlow, rewardIcons } from './rewards.js';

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

/** 'run' | 'bike' | 'vehicle' after FAST_HINT_S above walking pace, else null (the bottom pill). */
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
    if (items.roll) hud.toast('Somebody lost a roll of film here! Open it in your bag.', { icon: 'ui:canister', ms: 5000 });
  });
});

movement.on('weekly', ({ km: k }) => {
  const { foster, items: gift } = weeklyRewards(k, M);
  const items = inventory.add(gift);
  if (foster) movement.addFosterSlot();
  later(async () => {
    await showMoment({
      icon: 'ui:route',
      tint: 'var(--violet)',
      kicker: 'Weekly goal',
      title: `${k} km this week`,
      pips: M.WEEKLY_KM.map((g) => movement.weekReached().includes(g)),
      rewards: [...rewardIcons(items), ...(foster ? [{ ...FOSTER_LOOK, count: '+1 care slot' }] : [])],
    });
    await rewardFlow(avatarPoint(), 0, items);
  });
});

movement.on('badge', ({ km: k, biome }) => {
  const where = biome ? ` in ${CONFIG.BIOMES[biome].label.toLowerCase()}` : '';
  later(() => hud.toast(`${k} km walked${where}: new badge!`, { icon: 'ui:medal', ms: 4500 }));
});

movement.on('changed', () => {
  refreshBadges();
  menus.refresh();
});

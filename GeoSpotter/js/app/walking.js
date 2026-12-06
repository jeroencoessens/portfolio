// Walks (movement rewards, web phase; docs/MOVEMENT-REWARDS.md): turns distance moved with the
// game open into credit for core/movement.js, and shows what it earns: a signpost with a reward
// every km, weekly goals, badges. The buddy (app/buddy.js) and patients (app/care.js) use the
// same credited distance. Also the "running / biking" pill.

import { CONFIG } from '../config.js';
import { haversineM } from '../core/geo.js';
import { speedBand } from '../core/movement.js';
import { showMoment } from '../ui/moment.js';
import { buzz } from '../ui/bubbles.js';
import { app, filter, game, hud, inventory, menus, movement, world } from './app.js';
import { buddyEntry, buddyInfo, updateMood } from './buddy.js';
import { refreshBadges } from './hud.js';
import { later, wait } from './feedback-queue.js';
import { avatarPoint, objectPoint, rewardFlow, rewardIcons } from './rewards.js';

const M = CONFIG.MOVEMENT;
const track = { from: null, at: 0, fastSince: 0, fastBand: null };

/**
 * Every frame. Credits real movement in steps of STEP_M; ignores GPS drift (too slow), jumps
 * and teleports (too far in one go). Also feeds the buddy's mood and the fast pill.
 */
export function trackMovement(now) {
  const p = game.player;
  const speed = app.mode === 'gps' ? filter.speedMps : p.speedMps || 0;

  // Faster than a walk for a while → the running / biking pill.
  const band = speedBand(speed, M.BANDS);
  if (band === 'walk') track.fastSince = 0;
  else if (!track.fastSince || band !== track.fastBand) track.fastSince = now;
  track.fastBand = band;
  updateMood(now, speed, world.biome);

  if (!track.from) {
    track.from = { lat: p.lat, lng: p.lng };
    track.at = now;
    return;
  }
  const d = haversineM(track.from.lat, track.from.lng, p.lat, p.lng);
  if (d < M.STEP_M) return;
  const secs = Math.max(0.001, (now - track.at) / 1000);
  track.from = { lat: p.lat, lng: p.lng };
  track.at = now;
  if (d >= M.JUMP_M) return; // GPS jump, teleport, or the page was hidden: not walked
  const avg = d / secs;
  if (avg < M.MIN_SPEED_MPS) return; // drift while standing still
  movement.credit(d, { band: speedBand(avg, M.BANDS), biome: world.biome || null, buddy: buddyInfo() });
}

/** 'run' | 'bike' | 'vehicle' after FAST_HINT_S above walking pace, else null. */
export function fastHint(now = performance.now()) {
  return track.fastSince && now - track.fastSince > M.FAST_HINT_S * 1000 ? track.fastBand : null;
}

/** Debug: credit distance as if walked (in the buddy's favourite biome if asked). */
export function creditTest(metres, { favourite = false } = {}) {
  const biome = favourite ? buddyEntry()?.biomes[0] || 'park' : world.biome || 'park';
  movement.credit(metres, { band: 'walk', biome, buddy: buddyInfo() });
}

// --- what a km earns ------------------------------------------------------------------------------

movement.on('marker', ({ km: k }) =>
  later(async () => {
    const items = inventory.add(M.MARKER_DROPS[(k - 1) % M.MARKER_DROPS.length]);
    const post = app.layer?.popSignpost();
    buzz(30);
    await wait(500); // let it pop up first
    await rewardFlow(objectPoint(post), 0, items);
  })
);

movement.on('weekly', ({ km: k }) =>
  later(async () => {
    const { foster, ...rest } = M.WEEKLY_REWARDS[k] || {};
    const items = inventory.add(rest);
    if (foster) movement.addFosterSlot();
    await showMoment({
      icon: 'ui:route',
      tint: '#6c63ff',
      kicker: 'Weekly goal',
      title: `${k} km this week`,
      pips: M.WEEKLY_KM.map((g) => movement.weekReached.includes(g)),
      rewards: [...rewardIcons(items), ...(foster ? [{ icon: 'ui:hand-heart', color: '#ff6f91', count: '+1 care slot' }] : [])],
    });
    await rewardFlow(avatarPoint(), 0, items);
  })
);

movement.on('badge', ({ km: k, biome }) => {
  const where = biome ? ` in ${(CONFIG.BIOMES[biome]?.label || biome).toLowerCase()}` : '';
  hud.toast(`${k} km walked${where}: new badge!`, { icon: 'ui:medal', ms: 4500 });
});

movement.on('changed', () => {
  refreshBadges();
  menus.refresh();
});

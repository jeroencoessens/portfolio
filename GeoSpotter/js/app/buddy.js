// Your walking buddy: an animal from the sticker book that follows the avatar (ThreeLayer), grows
// its bond with every km (core/movement.js), and brings perks per bond level:
//   1 gifts every 2 km · 2 senses its kind within 60 m · 3 its kind stays calmer · 4 best friends
// Moods without text: happy (hops) in its favourite biome, sleepy after standing still.

import { CONFIG } from '../config.js';
import { app, bubbles, catalogReady, game, hud, inventory, menus, movement } from './app.js';
import { actionable, refreshVisualStates } from './places.js';
import { refreshBadges } from './hud.js';
import { later } from './feedback-queue.js';
import { buddyPoint, dropsFor, rewardFlow } from './rewards.js';
import { showMoment } from '../ui/moment.js';

const B = CONFIG.MOVEMENT.BUDDY;
let mood = 'calm';
let stillSince = 0;

/** Your buddy's catalogue entry, or null (none chosen, or the catalogue isn't loaded yet). */
export const buddyEntry = () => app.byId.get(movement.data.buddyId) || null;

/** What core/movement.js needs to credit bond hearts. */
export const buddyInfo = () => {
  const e = buddyEntry();
  return e ? { rarity: e.rarity, favourite: e.biomes[0] } : null;
};

export const buddyMood = () => mood;

/** Show the buddy (or nobody) on the map. Called when the map or the catalogue becomes ready. */
export function syncBuddy() {
  app.layer?.setBuddy(buddyEntry());
  app.layer?.setBuddyMood(mood);
  refreshBadges();
}

export function chooseBuddy(id) {
  if (id === movement.data.buddyId) return;
  movement.setBuddy(id);
  syncBuddy();
  refreshVisualStates(); // the shimmer follows the buddy's kind
  const e = buddyEntry();
  if (e) hud.toast(`${e.name} is walking with you now.`, { icon: 'ui:paw-print' });
}

/** Every frame: sleepy after standing still a while, happy in its favourite biome. */
export function updateMood(now, speedMps, biome) {
  if (speedMps > 0.4 || !stillSince) stillSince = now;
  const e = buddyEntry();
  const next = now - stillSince > B.SLEEPY_AFTER_S * 1000 ? 'sleepy' : e && biome === e.biomes[0] ? 'happy' : 'calm';
  if (next === mood) return;
  mood = next;
  app.layer?.setBuddyMood(mood);
  refreshBadges();
}

/** Bond level 2: wildlife of the buddy's kind within SENSE_RADIUS_M shimmers, even out of reach. */
export function isSensed(poi) {
  if (!poi.spawn || movement.buddyLevel < 2) return false;
  const e = buddyEntry();
  if (!e || poi.spawn.entry.group !== e.group) return false;
  return (game.distances.get(poi.id) ?? Infinity) <= B.SENSE_RADIUS_M && actionable(poi);
}

/** Bond level 3: animals of the buddy's kind are less likely to dart out of frame. */
export function calmFactor(entry) {
  const e = buddyEntry();
  return e && movement.buddyLevel >= 3 && entry.group === e.group ? B.ESCAPE_FACTOR : 1;
}

/** Bond level 4: every species you photograph together gets a heart frame in the sticker book. */
export const bestFriends = () => !!buddyEntry() && movement.buddyLevel >= 4;

// --- bond feedback ---------------------------------------------------------------------------------

movement.on('heart', ({ level, levelUp }) =>
  later(async () => {
    await bubbles.burst(buddyPoint(), [{ icon: 'ui:heart', color: '#ff6f91', count: 1, target: 'profile' }]);
    const e = buddyEntry();
    if (levelUp && e) {
      await showMoment({ art: `art:${e.art}`, tint: e.tint, kicker: `Bond level ${level}`, title: e.name, sub: B.PERKS[level - 1]?.label });
      refreshVisualStates();
    }
  })
);

movement.on('gift', () =>
  later(async () => {
    const items = inventory.add(dropsFor(B.GIFT_DROPS));
    await rewardFlow(buddyPoint(), 0, items);
  })
);

menus.on({ chooseBuddy });
catalogReady.then(syncBuddy);

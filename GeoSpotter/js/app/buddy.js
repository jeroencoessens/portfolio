// Your walking buddy: an animal from your collection that follows the avatar (ThreeLayer), grows
// its bond with every km (core/movement.js), and brings perks per bond level (core/buddy.js):
//   1 gifts · 2 senses its kind nearby · 3 its kind stays calmer · 4 best friends (CONFIG.MOVEMENT.BUDDY)
// Moods without text: happy (hops) in its favourite biome, sleepy after standing still.

import { CONFIG } from '../config.js';
import { BuddyMood, bestFriends as friendsAt, buddyInfo as infoOf, calmFactor as calmAt, senses } from '../core/buddy.js';
import { app, catalogReady, game, hud, inventory, menus, movement } from './app.js';
import { actionable, refreshVisualStates } from './places.js';
import { refreshBadges } from './hud.js';
import { later } from './feedback-queue.js';
import { buddyPoint, dropsFor, rewardFlow } from './rewards.js';
import { showMoment } from '../ui/moment.js';
import { HUE_OF } from '../data/theme.js';
import { WORDS } from '../data/words.js';
import { perkLabel, say } from '../ui/format.js';

const B = CONFIG.MOVEMENT.BUDDY;
const moods = new BuddyMood(B);
let mood = 'calm';

/** Your buddy's catalogue entry, or null (none chosen, or the catalogue isn't loaded yet). */
export const buddyEntry = () => app.byId.get(movement.data.buddyId) || null;

/** What core/movement.js needs to credit bond hearts. */
export const buddyInfo = () => infoOf(buddyEntry());

export const buddyMood = () => mood;

/** Show the buddy (or nobody) on the map. Called when the map or the catalogue becomes ready. */
export function syncBuddy() {
  app.layer?.companions.setBuddy(buddyEntry());
  app.layer?.companions.setMood(mood);
  refreshBadges();
}

export function chooseBuddy(id) {
  if (id === movement.data.buddyId) return;
  movement.setBuddy(id);
  syncBuddy();
  refreshVisualStates(); // the shimmer follows the buddy's kind
  const e = buddyEntry();
  if (e) hud.toast(say(WORDS.toast.buddy, e.name), { icon: 'ui:paw-print' });
}

/** Every frame: sleepy after standing still a while, happy in its favourite biome. */
export function updateMood(now, speedMps, biome) {
  const next = moods.update(now, speedMps, biome, buddyEntry());
  if (next === mood) return;
  mood = next;
  app.layer?.companions.setMood(mood);
  refreshBadges();
}

/** Bond level 2: wildlife of the buddy's kind within SENSE_RADIUS_M shimmers, even out of reach. */
export function isSensed(poi) {
  if (!poi.spawn) return false;
  const sensed = senses({ level: movement.buddyLevel, buddy: buddyEntry(), entry: poi.spawn.entry, distanceM: game.distances.get(poi.id) ?? Infinity }, B);
  return sensed && actionable(poi);
}

/** Bond level 3: animals of the buddy's kind are less likely to startle. */
export const calmFactor = (entry) => calmAt({ level: movement.buddyLevel, buddy: buddyEntry(), entry }, B);

/** Bond level 4: every species you photograph together gets a heart in the collection. */
export const bestFriends = () => friendsAt(movement.buddyLevel, buddyEntry());

// --- bond feedback ---------------------------------------------------------------------------------

movement.on('heart', ({ speciesId, level, levelUp }) =>
  later(async () => {
    await rewardFlow(buddyPoint(), 0, {}, { more: [{ icon: 'ui:heart', count: 1, target: 'profile' }] });
    const e = app.byId.get(speciesId); // you may have chosen another one by now
    if (levelUp && e) {
      const perk = B.PERKS[level - 1];
      await showMoment({ art: `art:${e.art}`, tint: e.tint, hue: HUE_OF.page.buddy, title: say(WORDS.moment.bond, level), sub: perk ? `${e.name}: ${perkLabel(B, perk)}` : e.name });
      refreshVisualStates();
    }
  })
);

movement.on('gift', () => {
  const items = inventory.add(dropsFor(B.GIFT_DROPS)); // paid now; the show waits for a quiet moment
  later(() => rewardFlow(buddyPoint(), 0, items));
});

menus.on({ chooseBuddy });
catalogReady.then(syncBuddy);

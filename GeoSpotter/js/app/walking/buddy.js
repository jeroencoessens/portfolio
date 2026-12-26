// Your walking buddy: an animal from your collection that follows you on the map and sits on your profile button, grows its bond with every
// km (core/walking/movement.js), and brings perks per bond level (core/walking/buddy.js):
//   1 gifts · 2 senses its kind and its other half nearby · 3 its kind stays calmer · 4 best friends (CONFIG.MOVEMENT.BUDDY)
// Moods without text: happy (hops) in its favourite biome, sleepy after standing still.

import { CONFIG } from '../../config.js';
import { BuddyMood, bestFriends as friendsAt, buddyInfo as infoOf, calmFactor as calmAt, senses } from '../../core/walking/buddy.js';
import { pairsOf } from '../../core/collection/pairs.js';
import { PAIRS } from '../../data/wildlife/pairs.js';
import { app, catalogReady, hud, inventory, menus, movement } from '../app.js';
import { later } from '../base/one-at-a-time.js';
import { mapReady } from '../map/map.js';
import { buddyPoint } from '../map/points.js';
import { dropsFor, rewardFlow } from '../progress/rewards.js';
import { showMoment } from '../../ui/screens/moment.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { say } from '../../ui/base/format.js';
import { perkLabel } from '../../ui/walking/buddy.js';

const B = CONFIG.MOVEMENT.BUDDY;
const moods = new BuddyMood(B);
let mood = 'calm';

/** Your buddy's catalogue entry, or null (none chosen, or the catalogue isn't loaded yet). */
export const buddyEntry = () => app.byId.get(movement.data.buddyId) || null;

/** What core/walking/movement.js needs to credit bond hearts. */
export const buddyInfo = () => infoOf(buddyEntry());

export const buddyMood = () => mood;

function drawMood() {
  const e = buddyEntry();
  app.layer?.companions.setMood(mood);
  hud.setBuddy(e && { art: e.art, mood });
}

/** Show the buddy (or nobody), on the map and on your profile button. */
export function drawBuddy() {
  app.layer?.companions.setBuddy(buddyEntry());
  drawMood();
}

export function chooseBuddy(id) {
  if (id === movement.data.buddyId) return;
  movement.setBuddy(id);
  drawBuddy();
}

/** Every frame: sleepy after standing still a while, happy in its favourite biome. */
export function updateMood(now, speedMps, biome) {
  const next = moods.update(now, speedMps, biome, buddyEntry());
  if (next === mood) return;
  mood = next;
  drawMood();
}

/** Bond level 2: wildlife of the buddy's kind, and the other half of its pair, shimmers within SENSE_RADIUS_M, even out of reach. */
export const buddySenses = (entry, distanceM = Infinity) =>
  senses({ level: movement.buddyLevel, buddy: buddyEntry(), entry, distanceM, paired: pairsOf(pairsOf(PAIRS, movement.data.buddyId), entry.id).length > 0 }, B);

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
      await showMoment({ art: `art:${e.art}`, tint: e.tint, hue: HUE_OF.page.buddy, title: say(WORDS.moment.bond, level), sub: perk ? `${e.name}: ${perkLabel(perk)}` : e.name });
    }
  })
);

movement.on('gift', () => {
  const items = inventory.add(dropsFor(B.GIFT_DROPS)); // paid now; the show waits for a quiet moment
  later(() => rewardFlow(buddyPoint(), 0, items));
});

menus.on({ chooseBuddy });
mapReady.then(drawBuddy);
catalogReady.then(drawBuddy);

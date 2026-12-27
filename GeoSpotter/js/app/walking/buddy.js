// Your walking buddy: on the map and on your profile button, and what its bond brings (core/walking/buddy.js).

import { CONFIG } from '../../config.js';
import { BuddyMood, buddyInfo as infoOf, calmFactor as calmAt, senses } from '../../core/walking/buddy.js';
import { pairsOf } from '../../core/collection/pairs.js';
import { rollDrops } from '../../core/progress/inventory.js';
import { PAIRS } from '../../data/wildlife/pairs.js';
import { app, catalogReady, hud, menus, moment, movement } from '../app.js';
import { later } from '../base/one-at-a-time.js';
import { mapReady } from '../map/map.js';
import { buddyPoint } from '../map/points.js';
import { pay, rewardFlow } from '../progress/rewards.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { say } from '../../ui/base/format.js';
import { perkLabel } from '../../ui/walking/buddy.js';

const B = CONFIG.MOVEMENT.BUDDY;
const moods = new BuddyMood(B);
let mood = 'calm';

/** Your buddy's catalogue entry, or null (none chosen, or the catalogue isn't loaded yet). */
export const buddyEntry = () => app.byId.get(movement.data.buddyId) || null;

/** For movement.credit(). */
export const buddyInfo = () => infoOf(buddyEntry());

export const buddyMood = () => mood;

function drawMood() {
  const e = buddyEntry();
  app.layer?.companions.setMood(mood);
  hud.setBuddy(e && { art: e.art, mood });
}

/** Your buddy, or nobody. */
export function drawBuddy() {
  app.layer?.companions.setBuddy(buddyEntry());
  drawMood();
}

export function chooseBuddy(id) {
  if (id === movement.data.buddyId) return;
  movement.setBuddy(id);
  drawBuddy();
}

/** For every frame. */
export function updateMood(now, speedMps, biome) {
  const next = moods.update(now, speedMps, biome, buddyEntry());
  if (next === mood) return;
  mood = next;
  drawMood();
}

/** Does it notice this animal, also out of reach? */
export const buddySenses = (entry, distanceM = Infinity) =>
  senses({ level: movement.buddyLevel, buddy: buddyEntry(), entry, distanceM, paired: pairsOf(pairsOf(PAIRS, movement.data.buddyId), entry.id).length > 0 }, B);

/** How many times surer a photo of this animal is with it around; 1 = it makes no difference. */
export const calmFactor = (entry) => calmAt({ level: movement.buddyLevel, buddy: buddyEntry(), entry }, B);

// --- what the bond brings ---

movement.on('heart', ({ speciesId, level, levelUp }) =>
  later(async () => {
    await rewardFlow(buddyPoint(), 0, {}, { more: [{ icon: 'ui:heart', count: 1, target: 'profile' }] });
    const e = app.byId.get(speciesId); // you may have chosen another one by now
    if (levelUp && e) {
      const perk = B.PERKS[level - 1];
      await moment.open({ art: `art:${e.art}`, tint: e.tint, hue: HUE_OF.page.buddy, title: say(WORDS.moment.bond, level), sub: perk ? `${e.name}: ${perkLabel(perk)}` : e.name });
    }
  })
);

movement.on('gift', () => {
  const items = pay(rollDrops(B.GIFT_DROPS));
  later(() => rewardFlow(buddyPoint(), 0, items));
});

menus.on({ chooseBuddy });
mapReady.then(drawBuddy);
catalogReady.then(drawBuddy);

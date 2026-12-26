// Pairs (core/collection/pairs.js) in the game: you put one together on its page (ui/collection/pairs.js), and it pays once. After a photo of a
// species you hadn't met, the card says what that means for its pairs.

import { CONFIG } from '../../config.js';
import { pairList, pairsOf, pairXp } from '../../core/collection/pairs.js';
import { PAIRS } from '../../data/wildlife/pairs.js';
import { app, collection, menus, pairs, progress, world } from '../app.js';
import { payGift } from '../progress/rewards.js';

/** Of the pairs a species is in, the one to tell about: you have both now, or its other half lives here. {id, title, ready}, or null. */
export function pairNews(species) {
  const { ready, half } = pairList(pairsOf(PAIRS, species), { saved: pairs, collection, byId: app.byId, regions: world.ctx.regions, groups: CONFIG.GROUPS });
  const [pair] = [...ready, ...half];
  return pair ? { id: pair.id, title: pair.title, ready: pair === ready[0] } : null;
}

menus.on({
  joinPair(id) {
    const pair = PAIRS.find((p) => p.id === id);
    if (!pairs.make(pair, collection)) return;
    progress.grant(null, pairXp(pair, app.byId, CONFIG.PAIRS), 'paired');
    payGift(CONFIG.PAIRS.GIFT);
  },
});
pairs.on('changed', () => menus.refresh());

// Pairs in the game: putting one together pays once. And what there is to tell about the pairs of a species you just met.

import { CONFIG } from '../../config.js';
import { pairList, pairsOf, pairXp } from '../../core/collection/pairs.js';
import { PAIRS } from '../../data/wildlife/pairs.js';
import { app, collection, menus, pairs, progress, world } from '../app.js';
import { pay } from '../progress/rewards.js';

/** The pair to tell about: one you can put together now, else one whose other half lives here. {id, title, ready}, or null. */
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
    pay(CONFIG.PAIRS.GIFT, { gift: true });
  },
});
pairs.on('changed', () => menus.refresh());

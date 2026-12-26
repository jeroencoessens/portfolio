// Debug only: photos nobody took, to see what a full collection looks like without walking for weeks. They go in the way real
// ones do, so the only way to get rid of them is "Reset collection" (which takes your own photos with it).

import { CONFIG } from '../../config.js';
import { viewOf } from '../../core/collection/collection.js';
import { guideEntries } from '../../core/collection/field-guide.js';
import { groupHas } from '../../core/wildlife/groups.js';
import { hashString } from '../../core/base/hash.js';
import { sizeOf } from '../../core/wildlife/size.js';
import { SHINY, allLooks } from '../../core/wildlife/skins.js';
import { PAIRS } from '../../data/wildlife/pairs.js';
import { kindSun } from '../collection/album.js';
import { app, areaNames, collection, game, spawnService, world } from '../app.js';

const DAY_MS = 24 * 3600 * 1000;
const FAVOURITES = 6; // species you'd have most looks of

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const some = (list, chance) => list.filter(() => Math.random() < chance);

/** Add photos of what lives in this region, spread over the last `days` days: also both halves of a pair, so there's one to put together. */
export async function addSamplePhotos(count = 60, days = 60) {
  const { GROUPS, ITEMS, SKINS, SNAP } = CONFIG;
  const { ctx } = world;
  const wild = guideEntries({ scope: 'region', catalog: app.catalog, groups: GROUPS, collection, ctx, regions: ctx.regions }).filter((e) => !groupHas(GROUPS, e, 'farmed'));
  const favourites = Array.from({ length: FAVOURITES }, () => pick(wild));
  const halves = PAIRS.map(({ a, b }) => wild.filter(({ id }) => id === a || id === b)).filter((both) => both.length === 2);
  const pair = halves.length ? pick(halves) : [];
  const area = await areaNames.areaAt(game.player.lat, game.player.lng);
  for (let i = 0; i < count; i++) {
    const at = Date.now() - ((count - i) * days * DAY_MS) / count;
    const instance = `sample:${i}:${at}`;
    const entry = pair[i] ?? pick(Math.random() < 0.4 ? favourites : wild);
    const look = pick(allLooks(SKINS));
    const daylight = pick(entry.time);
    const facing = Math.random() * 360;
    const yaw = facing + (Math.random() - 0.5) * 120; // you walked around it a little
    const kept = collection.observe(
      entry,
      { instance, biome: pick(entry.biomes), skin: look, shiny: look === SHINY, ...sizeOf(spawnService.seed, instance) },
      { realm: ctx.realm, season: pick(entry.seasons), daylight, weather: pick(['clear', 'cloudy', 'rain', 'fog']), tempC: Math.floor(Math.random() * 25) },
      {
        tier: pick(Object.keys(SNAP.TIERS)),
        bonuses: some(Object.keys(SNAP.BONUSES), 0.3),
        film: pick(Object.keys(ITEMS).filter((id) => ITEMS[id].film)),
        view: viewOf({ facing, yaw, zoom: Math.random() * 0.8, seed: hashString(instance), zone: 'temperate', sun: kindSun(yaw, daylight) }),
      },
      at
    );
    if (kept?.kept) collection.setArea(entry.id, look, at, area, at);
  }
  spawnService.invalidate(); // what you've met has a name on the map now
}

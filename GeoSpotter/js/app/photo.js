// Observing wildlife: the photo game (ui/photo/photo-game.js) with the animal in its look, its biome and the real sun.
// A photo goes in the sticker book and pays (rarity, shot, bonuses) as soon as it's taken; the reveal card and the
// reward bubbles only show it.

import { CONFIG } from '../config.js';
import { hashString } from '../core/hash.js';
import { photoRewards } from '../core/photo.js';
import { isShiny, skinById, skinTint } from '../core/skins.js';
import { sunPositionDeg } from '../core/world.js';
import { DAYLIGHT_ICON, SEASON_ICON } from '../data/world-labels.js';
import { cap } from '../ui/format.js';
import { app, collection, game, hud, inventory, photoGame, progress, spawnService, world } from './app.js';
import { bestFriends, calmFactor } from './buddy.js';
import { checkClears, refreshRoamers } from './clearing.js';
import { paletteNow, setViewTopColor } from './environment.js';
import { tooFast } from './hud.js';
import { rewardFlow, screenPointOf } from './rewards.js';
import { playerSeed } from './saves.js';
import { documentSpecies } from './stamps.js';

const DEBUG_SUN = { day: 40, twilight: 3, night: -20 }; // degrees: the debug panel's "time of day" moves the photo's sun too

/** The world around the animal, for the scene (render/photo/viewfinder.js open). */
function photoEnvironment({ biome }) {
  const { ground, daylight, weather, season, zone } = world.ctx;
  const { sky, horizon, water } = paletteNow();
  const sun = sunPositionDeg(new Date(), game.player.lat, game.player.lng);
  if (world.overrides.daylight) sun.altitude = DEBUG_SUN[world.overrides.daylight];
  return { biome, season, zone, daylight, weather, night: daylight === 'night', snowy: ground === 'snow', frosty: ground === 'frost', sky, horizon, water, sun };
}

/** Debug: force the next encounter's look, e.g. {shiny: true} or {skin: 'ember'} (window.geospotter.forceLook). */
export const lookOverride = { next: null };

/**
 * How this encounter looks to this player (core/skins.js): its seeded skin, or this player's shiny. Reopening it
 * shows the same. name: the skin's ("Dusky look"), '' for the usual one.
 */
function lookOf({ entry, skin: seeded, instance }) {
  const S = CONFIG.SKINS;
  const { skin = seeded, shiny = isShiny(playerSeed, instance, S) } = lookOverride.next || {};
  lookOverride.next = null;
  const [usual] = S.LIST;
  return {
    skin,
    shiny,
    tint: skinTint(entry.tint, skin, shiny, S),
    skinTint: skinTint(entry.tint, skin, false, S),
    name: skin === usual.id ? '' : `${skinById(skin, S).label} look`,
    isNew: !collection.skinsOf(entry.id).includes(skin),
  };
}

/** Put the photo in the sticker book and pay for it. Returns what the reveal card shows, and what it paid. */
function keepPhoto(poi, look, { tier, bonuses, photo }) {
  const { entry } = poi.spawn;
  const { ctx } = world;
  const bestBefore = collection.record(entry.id)?.best?.score || 0;
  const record = collection.observe(entry, { ...poi.spawn, skin: look.skin, shiny: look.shiny }, ctx, { tier, bonuses });
  if (!record) return null; // already photographed
  if (bestFriends()) collection.tagWithBuddy(entry.id);
  documentSpecies(entry, poi);

  const first = record.count === 1;
  const { SNAP, SPAWNS, ITEMS, BIOMES } = CONFIG;
  const { base, xp, pollen } = photoRewards({ rarity: entry.rarity, first, tier, bonuses }, SNAP, SPAWNS.POINTS[entry.rarity]);
  inventory.add({ pollen });
  progress.grant(poi, xp, 'observed');

  const shot = SNAP.TIERS[tier];
  const biome = BIOMES[poi.spawn.biome];
  const card = {
    entry,
    count: record.count,
    first,
    newBest: !first && (record.best?.score || 0) > bestBefore,
    tier,
    photo,
    look,
    rewards: [
      { icon: 'ui:star', label: first ? 'New species (×2)' : 'Observation', value: `+${base} XP`, color: '#3ccf6b' },
      { icon: 'ui:camera', label: shot.label, value: `+${shot.xp} XP`, color: shot.color },
      ...bonuses.map((b) => ({ icon: SNAP.BONUSES[b].icon, label: SNAP.BONUSES[b].label, value: `+${SNAP.BONUSES[b].xp} XP`, color: '#e7a800' })),
      { icon: ITEMS.pollen.icon, label: ITEMS.pollen.label, value: `+${pollen}`, color: ITEMS.pollen.color },
    ],
    chips: [
      biome && { icon: biome.icon, label: biome.label },
      { icon: SEASON_ICON[ctx.season], label: cap(ctx.season) },
      { icon: DAYLIGHT_ICON[ctx.daylight], label: cap(ctx.daylight) },
    ].filter(Boolean),
  };
  return { card, xp, pollen };
}

/** Observe an animal or plant in reach. */
export async function observe(poi) {
  if (tooFast()) return hud.toast('Slow down to a walk to observe.', { icon: 'ui:footprints', warn: true });
  if (!inventory.filmTotal) return hud.toast('No film. Visit a stop for more.', { icon: 'ui:film', warn: true });
  const { entry, known, biome } = poi.spawn;
  const look = lookOf(poi.spawn);
  const env = photoEnvironment(poi.spawn);
  let kept = null;
  setViewTopColor(env.sky); // the status bar matches the photo's sky while it's open
  try {
    const shot = await photoGame.open({
      entry,
      known,
      biomeLabel: CONFIG.BIOMES[biome]?.label || 'wild',
      calm: calmFactor(entry),
      yawDeg: app.mapView?.bearing ?? 0,
      seed: hashString(poi.id),
      photos: progress.stats.observed || 0,
      tint: look.tint,
      shiny: look.shiny,
      env,
    });
    if (shot.result === 'observed') kept = keepPhoto(poi, look, shot);
    if (kept) {
      const closed = photoGame.reveal(kept.card);
      spawnService.invalidate(); // take it off the map, and name the others of its species
      refreshRoamers();
      await closed;
    }
  } catch (err) {
    console.error('[photo]', err);
    hud.toast("The camera didn't open. Try again.", { icon: 'ui:camera', warn: true });
  } finally {
    photoGame.close(); // whatever happened, it never stays open
    setViewTopColor(null);
  }
  if (!kept) return;
  await rewardFlow(screenPointOf(poi.id), kept.xp, { pollen: kept.pollen });
  checkClears();
}

// Observing wildlife: the photo game (ui/photo/photo-game.js) with the animal in its look and size, its biome and the real
// sun. A photo goes in the collection and pays (rarity, shot, bonuses) as soon as it's taken; the reveal card and the
// reward bubbles only show it.

import { CONFIG } from '../config.js';
import { viewOf } from '../core/collection.js';
import { hashString } from '../core/hash.js';
import { photoRewards } from '../core/photo.js';
import { bestFinish } from '../core/rolls.js';
import { SHINY, coatOf, isShiny, lookName, lookOf, lookTint, usualLook } from '../core/skins.js';
import { measure, sizeClass, sizeOf } from '../core/size.js';
import { sunPositionDeg } from '../core/world.js';
import { DAYLIGHT_ICON, SEASON_ICON } from '../data/world-labels.js';
import { cap } from '../ui/format.js';
import { keepPicture, sceneWorld } from './album.js';
import { app, collection, game, hud, inventory, photoGame, progress, spawnService, world } from './app.js';
import { bestFriends, buddyEntry, calmFactor } from './buddy.js';
import { checkClears, refreshRoamers } from './clearing.js';
import { setViewTopColor } from './environment.js';
import { tooFast } from './hud.js';
import { rewardFlow, screenPointOf } from './rewards.js';
import { playerSeed } from './saves.js';
import { documentSpecies } from './stamps.js';

/** Where the sun really is, seen from here. The debug panel's "time of day" moves it too. */
function sunNow() {
  const sun = sunPositionDeg(new Date(), game.player.lat, game.player.lng);
  if (world.overrides.daylight) sun.altitude = CONFIG.SNAP.SUN_ALTITUDE[world.overrides.daylight];
  return sun;
}

/** Debug: force the next encounter's look, e.g. {shiny: true} or {skin: 'ember'} (window.geospotter.forceLook). */
export const lookOverride = { next: null };

/**
 * How this encounter looks to this player (core/skins.js): its seeded skin, or this player's shiny. Reopening it
 * shows the same. id: the look; coat: the model's colour; tint: the interface's for this look; name: the skin's ("Dusky look"),
 * '' for the usual one and for a shiny.
 */
function seenAs({ entry, skin: seeded, instance }) {
  const S = CONFIG.SKINS;
  const { skin = seeded, shiny = isShiny(playerSeed, instance, S) } = lookOverride.next || {};
  lookOverride.next = null;
  const look = lookOf(skin, shiny, S);
  return {
    id: look,
    skin,
    shiny,
    coat: lookTint(coatOf(entry), look, S),
    tint: lookTint(entry.tint, look, S),
    name: look === SHINY || look === usualLook(S) ? '' : `${lookName(look, S)} look`,
  };
}

/** Put the photo in the collection and pay for it. Returns what the reveal card shows, and what it paid. */
function keepPhoto(poi, look, scene, { tier, bonuses, photo, film, yaw, zoom }) {
  const { entry, instance, biome } = poi.spawn;
  const { ctx } = world;
  const { SNAP, SPAWNS, ITEMS, BIOMES, SIZES, ROLLS } = CONFIG;
  const own = sizeOf(spawnService.seed, instance);
  const finishNow = () => bestFinish(entry, look.id, collection.picturesOf(entry.id, look.id), ROLLS);
  const before = finishNow();
  const kept = collection.observe(entry, { instance, biome, skin: look.skin, shiny: look.shiny, ...own }, ctx, {
    tier, bonuses, film, buddy: buddyEntry()?.id, lat: poi.lat, lng: poi.lng, view: viewOf({ ...scene, yaw, zoom }),
  });
  if (!kept) return null; // already photographed
  const { record, first, newLook } = kept;
  if (kept.kept) keepPicture(entry, kept.look, record.lastAt, photo);
  if (bestFriends()) collection.tagWithBuddy(entry.id);
  documentSpecies(entry, poi, kept.kept ? { look: kept.look, at: record.lastAt } : null);

  const { base, xp, pollen } = photoRewards({ rarity: entry.rarity, first, tier, bonuses }, SNAP, SPAWNS.POINTS[entry.rarity]);
  inventory.add({ pollen });
  progress.grant(poi, xp, 'observed');

  const shot = SNAP.TIERS[tier];
  const finish = finishNow();
  const habitat = BIOMES[biome];
  const info = app.info.SPECIES_INFO?.[entry.id];
  const card = {
    entry,
    count: record.count,
    first,
    newBest: kept.kept && !newLook,
    tier,
    photo,
    look: { ...look, isNew: newLook },
    size: info && { ...measure(info, own, SIZES), ...sizeClass(own.size, SIZES) },
    rewards: [
      { icon: 'ui:star', label: first ? 'New species (×2)' : 'Observation', value: `+${base} XP`, color: 'var(--green)' },
      { icon: 'ui:camera', label: shot.label, value: `+${shot.xp} XP`, color: shot.color },
      ...bonuses.map((b) => ({ icon: SNAP.BONUSES[b].icon, label: SNAP.BONUSES[b].label, value: `+${SNAP.BONUSES[b].xp} XP`, color: 'var(--amber)' })),
      { icon: ITEMS.pollen.icon, label: ITEMS.pollen.label, value: `+${pollen}`, color: ITEMS.pollen.color },
      finish > before && { icon: 'ui:canister', label: 'Kept on', value: ROLLS.FINISHES[finish].name, color: ITEMS.roll.color },
    ].filter(Boolean),
    chips: [
      habitat && { icon: habitat.icon, label: habitat.label },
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
  const look = seenAs(poi.spawn);
  const { zone, ground } = world.ctx;
  const scene = { seed: hashString(poi.id), facing: app.mapView?.bearing ?? 0, zone, ground, sun: sunNow() };
  const env = sceneWorld({ ...world.ctx, ...scene, biome });
  let kept = null;
  setViewTopColor(env.sky); // the status bar matches the photo's sky while it's open
  try {
    const shot = await photoGame.open({
      entry,
      known,
      biomeLabel: CONFIG.BIOMES[biome]?.label || 'wild',
      calm: calmFactor(entry),
      yawDeg: scene.facing,
      seed: scene.seed,
      photos: progress.stats.observed || 0,
      tint: look.coat,
      shiny: look.shiny,
      env,
    });
    if (shot.result === 'observed') kept = keepPhoto(poi, look, scene, shot);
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

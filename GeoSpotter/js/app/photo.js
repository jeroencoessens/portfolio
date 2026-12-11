// Observing wildlife: opens the photo game (ui/photo-game.js) with the animal in its look (its
// seeded skin, or this player's shiny), its biome and the real sun, then records the photo (and
// the look) in the sticker book, pays the rewards (rarity, shot tier, bonuses), notes the area in
// the stamps, and shows the reveal card.

import { CONFIG } from '../config.js';
import { sunPositionDeg } from '../core/world.js';
import { hashString } from '../core/spawns.js';
import { photoRewards as paysFor } from '../core/photo.js';
import { isShiny, skinById, skinTint } from '../core/skins.js';
import { DAYLIGHT_ICON, SEASON_ICON } from '../data/world-labels.js';
import { cap } from '../ui/format.js';
import { app, collection, game, hud, inventory, photoGame, playerSeed, progress, spawnService, world } from './app.js';
import { paletteNow, setViewTopColor } from './environment.js';
import { checkClears, refreshRoamers } from './clearing.js';
import { tooFast } from './hud.js';
import { bestFriends, calmFactor } from './buddy.js';
import { documentSpecies } from './stamps.js';
import { filmTotal, rewardFlow, screenPointOf } from './rewards.js';

/** The scene around the animal: biome, season, time of day, weather, sky, snow and frost, and where the sun is. */
function photoEnvironment(poi) {
  const B = CONFIG.BIOMES[poi.spawn.biome];
  const P = paletteNow();
  const p = game.player;
  const sun = sunPositionDeg(new Date(), p.lat, p.lng);
  // The debug "time of day" override moves the sun too, so the light can be tested at night.
  if (world.overrides.daylight) sun.altitude = { day: 40, twilight: 3, night: -20 }[world.overrides.daylight];
  return {
    ground: B?.color || '#7fbf6a',
    sky: P.sky,
    horizon: P.horizon,
    snowy: world.ctx.ground === 'snow',
    night: world.ctx.daylight === 'night',
    weather: world.ctx.weather,
    biome: poi.spawn.biome,
    // For the layered backdrop (render/photo-backdrop.js): season, time of day, climate, frost, the map's water.
    season: world.ctx.season,
    daylight: world.ctx.daylight,
    zone: world.ctx.zone,
    frosty: world.ctx.ground === 'frost',
    water: P.water,
    sun,
  };
}

/** Debug: force the next encounter's look, e.g. {shiny: true} or {skin: 'ember'} (window.geospotter.forceLook). */
export const lookOverride = { next: null };

/**
 * How this encounter looks to this player (core/skins.js): its seeded skin, unless this player's
 * shiny roll replaces it. Stable per player and encounter, so reopening it shows the same.
 */
function lookOf(spawn) {
  const force = lookOverride.next;
  lookOverride.next = null;
  const skin = force?.skin ?? spawn.skin ?? null;
  const shiny = force?.shiny ?? isShiny(playerSeed, spawn.instance, CONFIG.SKINS);
  return { skin, shiny, tint: skinTint(spawn.entry.tint, skin, shiny, CONFIG.SKINS), skinTint: skinTint(spawn.entry.tint, skin, false, CONFIG.SKINS) };
}

/** What the photo pays (core/photo.js), plus the rows of the reveal card. */
function photoRewards(entry, first, tier, bonuses) {
  const S = CONFIG.SNAP;
  const T = S.TIERS[tier];
  const { base, xp, pollen } = paysFor({ rarity: entry.rarity, first, tier, bonuses }, S, CONFIG.SPAWNS.POINTS[entry.rarity]);
  const P = CONFIG.ITEMS.pollen;
  const rows = [
    { icon: 'ui:star', label: first ? 'New species (×2)' : 'Observation', value: `+${base} XP`, color: '#3ccf6b' },
    { icon: 'ui:camera', label: T.label, value: `+${T.xp} XP`, color: T.color },
    ...bonuses.map((b) => ({ icon: S.BONUSES[b].icon, label: S.BONUSES[b].label, value: `+${S.BONUSES[b].xp} XP`, color: '#e7a800' })),
    { icon: P.icon, label: P.label, value: `+${pollen}`, color: P.color },
  ];
  return { xp, pollen, rows };
}

/** Observe an animal or plant in reach. */
export async function observe(poi) {
  if (tooFast()) return hud.toast('Slow down to a walk to observe.', { icon: 'ui:footprints', warn: true });
  if (!filmTotal()) return hud.toast('No film. Visit a stop for more.', { icon: 'ui:film', warn: true });
  const { entry } = poi.spawn;
  const ctx = world.ctx;
  const B = CONFIG.BIOMES[poi.spawn.biome];
  const env = photoEnvironment(poi);
  const look = lookOf(poi.spawn);
  setViewTopColor(env.sky); // the status bar matches the photo's sky while it's open
  let res;
  let closed = null;
  let paid = null;
  try {
    res = await photoGame.open({
      entry,
      known: poi.spawn.known,
      biomeLabel: B?.label || 'wild',
      calm: calmFactor(entry),
      yawDeg: app.mapView?.bearing ?? 0, // the photo starts looking the way your map looks
      seed: hashString(poi.id),
      tips: progress.stats.observed || 0,
      tint: look.tint,
      shiny: look.shiny,
      env,
    });
    if (res?.result !== 'observed') return;

    const bestBefore = collection.record(entry.id)?.best?.score || 0;
    const newLook = !!look.skin && !collection.skinsOf(entry.id).includes(look.skin);
    const firstShiny = look.shiny && collection.shinyOf(entry.id) === null;
    const record = collection.observe(entry, { ...poi.spawn, skin: look.skin, shiny: look.shiny }, ctx, { tier: res.tier, bonuses: res.bonuses });
    if (!record) return; // already observed (can't happen from the map, but never leave the screen stuck)
    if (bestFriends()) collection.tagWithBuddy(entry.id);
    const first = record.count === 1;
    const { xp, pollen, rows } = photoRewards(entry, first, res.tier, res.bonuses);
    inventory.add({ pollen });
    progress.grant(poi, xp, first ? 'New species' : 'Observed');
    paid = { xp, pollen };
    closed = new Promise((resolve) => (photoGame.onClosed = resolve));
    photoGame.reveal({
      entry,
      record,
      first,
      newBest: !first && (record.best?.score || 0) > bestBefore,
      tier: res.tier,
      photo: res.photo,
      look: { id: look.skin, label: look.skin ? skinById(look.skin, CONFIG.SKINS).label : null, tint: look.tint, skinTint: look.skinTint, shiny: look.shiny, newLook, firstShiny },
      rewards: rows,
      chips: [
        B && { icon: B.icon, label: B.label },
        { icon: SEASON_ICON[ctx.season], label: cap(ctx.season) },
        { icon: DAYLIGHT_ICON[ctx.daylight], label: cap(ctx.daylight) },
      ].filter(Boolean),
    });
    spawnService.invalidate(); // drop the observed one (and turn same-species models "known")
    refreshRoamers();
    await closed;
  } catch (err) {
    console.error('[photo]', err);
    photoGame.close();
  } finally {
    // Whatever happened, the photo screen never stays open without its card.
    if (!closed) photoGame.close();
    setViewTopColor(null);
  }
  if (!paid) return;
  const { xp, pollen } = paid;
  await rewardFlow(screenPointOf(poi.id), xp, { pollen });
  await documentSpecies(entry, poi);
  checkClears();
}

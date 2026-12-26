// Observing wildlife: the photo game (ui/photo/photo-game.js) with the animal in its look and size, its biome and the real
// sun. A photo goes in the collection and pays (rarity, shot, bonuses) as soon as it's taken; the card after it, and what flies
// to your bag, only show it.

import { CONFIG } from '../../config.js';
import { viewOf } from '../../core/collection/collection.js';
import { frameNumbers, placeProgress } from '../../core/collection/field-guide.js';
import { hashString } from '../../core/base/hash.js';
import { shotList } from '../../core/photo/hints.js';
import { photoRewards } from '../../core/photo/photo.js';
import { bestFinish } from '../../core/film/finish.js';
import { SHINY, coatOf, isShiny, lookName, lookOf, lookTint, usualLook } from '../../core/wildlife/skins.js';
import { isStill } from '../../core/wildlife/groups.js';
import { shynessOf } from '../../core/wildlife/shyness.js';
import { sizeOf } from '../../core/wildlife/size.js';
import { sunPositionDeg } from '../../core/world/world.js';
import { CRAYONS, HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { keepPicture, sceneWorld } from '../collection/album.js';
import { pairNews } from '../collection/pairs.js';
import { app, collection, game, hud, inventory, lookout, menus, photoGame, progress, spawnService, world } from '../app.js';
import { bestFriends, buddyEntry, calmFactor } from '../walking/buddy.js';
import { checkClears, refreshRoamers } from '../wildlife/clearing.js';
import { setViewTopColor } from '../../ui/base/status-bar.js';
import { tooFast } from '../world/avatar.js';
import { screenPointOf } from '../map/points.js';
import { rewardFlow, rewardIcons, xpIcon } from '../progress/rewards.js';
import { playerSeed } from '../progress/saves.js';
import { documentSpecies } from '../places/stamps.js';

/** Where the sun really is, seen from here. The debug panel's "time of day" moves it too. */
function sunNow() {
  const sun = sunPositionDeg(new Date(), game.player.lat, game.player.lng);
  if (world.overrides.daylight) sun.altitude = CONFIG.SNAP.SUN_ALTITUDE[world.overrides.daylight];
  return sun;
}

/** Debug: force the next encounter's look, e.g. {shiny: true} or {skin: 'ember'} (window.geospotter.forceLook). */
export const lookOverride = { next: null };

/**
 * How this encounter looks to this player (core/wildlife/skins.js): its seeded skin, or this player's shiny. Reopening it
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

/** Have you photographed anything yet that wants to be photographed this way (data/wildlife/types.js)? */
const knowsApproach = (approach) => app.catalog.some((e) => e.approach === approach && collection.record(e.id)?.count);

/** Put the photo in the collection and pay for it. Returns what the card after it shows, and what it paid. */
function keepPhoto(poi, look, shy, scene, { tier, bonuses, circle, photo, film, yaw, zoom }) {
  const { entry, instance, biome, guest } = poi.spawn;
  const { ctx } = world;
  const { SNAP, GROUPS, ITEMS, ROLLS } = CONFIG;
  const plant = isStill(GROUPS, entry);
  const list = shotList(entry, CONFIG);
  const own = sizeOf(spawnService.seed, instance);
  const finishNow = () => bestFinish(entry, look.id, collection.picturesOf(entry.id, look.id), ROLLS);
  const before = finishNow();
  const shot = { tier, bonuses, ...(circle && { circle }), film, view: viewOf({ ...scene, yaw, zoom }) };
  const kept = collection.observe(entry, { instance, biome, skin: look.skin, shiny: look.shiny, shy: plant ? undefined : shy, ...own, list }, ctx, { ...shot, buddy: buddyEntry()?.id, lat: poi.lat, lng: poi.lng });
  if (!kept) return null; // already photographed
  const { record, first } = kept;
  const sought = first ? lookout.found(entry.id) : lookout.has(entry.id);
  if (kept.kept) keepPicture(entry, kept.look, record.lastAt, photo);
  if (bestFriends()) collection.tagWithBuddy(entry.id);
  documentSpecies(entry, poi, kept.kept ? { look: kept.look, at: record.lastAt } : null);

  const { xp, pollen } = photoRewards({ rarity: entry.rarity, shy, first, tier, bonuses, film }, CONFIG);
  const got = inventory.add({ pollen: guest ? 0 : pollen, scent: plant ? SNAP.PLANT.SCENT[tier] : 0 }); // a plant leaves its scent on you
  if (circle) progress.drew(circle);
  progress.grant(poi, xp, 'observed');

  const finish = finishNow();
  const card = {
    entry,
    shot: { ...shot, daylight: ctx.daylight, weather: ctx.weather },
    news: kept,
    number: frameNumbers(collection)[entry.id],
    look,
    sought,
    pair: first && pairNews(entry.id),
    shots: { list, have: record.shots, fresh: kept.fresh },
    region: first && { id: ctx.regions[0].id, ...placeProgress(ctx.regions, { catalog: app.catalog, groups: GROUPS, collection }) }, // so far you are with what lives here
    rewards: [
      xpIcon(xp),
      ...rewardIcons(got),
      finish > before && !first && { icon: ITEMS.roll.icon, count: ROLLS.FINISHES[finish].name }, // its frame is on finer film now
    ].filter(Boolean),
  };
  return { card, xp, got };
}

/** Observe an animal or plant in reach. */
export async function observe(poi) {
  if (tooFast()) return hud.toast(WORDS.toast.slowDown, { icon: 'ui:footprints', warn: true });
  if (!inventory.filmTotal) return hud.toast(WORDS.toast.noFilm, { icon: 'ui:film', warn: true });
  const { entry, known, biome, instance } = poi.spawn;
  const shy = isStill(CONFIG.GROUPS, entry) ? 1 : shynessOf(spawnService.seed, instance, { biome, level: progress.level }, CONFIG.SHYNESS);
  const look = seenAs(poi.spawn);
  const { zone, ground } = world.ctx;
  const scene = { seed: hashString(poi.id), facing: app.mapView?.bearing ?? 0, zone, ground, sun: sunNow() };
  const env = sceneWorld({ ...world.ctx, ...scene, biome });
  let kept = null;
  let print = null; // the photo as it lay on the card: it flies to your bag…
  let toPair = false; // …unless you go and see its pair
  setViewTopColor(env.sky); // the status bar matches the photo's sky while it's open
  try {
    const shot = await photoGame.open({
      entry,
      known,
      shy,
      calm: calmFactor(entry),
      yawDeg: scene.facing,
      seed: scene.seed,
      photos: progress.stats.observed,
      drawn: progress.stats.drawn,
      best: progress.stats.bestCircle,
      scented: progress.stats.scented,
      onScent: () => progress.scented(),
      newApproach: !knowsApproach(entry.approach),
      tint: look.coat,
      shiny: look.shiny,
      env,
    });
    if (shot.result === 'observed') kept = keepPhoto(poi, look, shy, scene, shot);
    if (kept) {
      const closed = photoGame.reveal(kept.card);
      setViewTopColor(CRAYONS[HUE_OF.role[entry.role]].bright); // …and then the page's
      spawnService.invalidate(); // take it off the map, and name the others of its species
      refreshRoamers();
      ({ print, toPair } = await closed);
    }
  } catch (err) {
    console.error('[photo]', err);
    hud.toast(WORDS.toast.noCamera, { icon: 'ui:camera', warn: true });
  } finally {
    photoGame.close(); // whatever happened, it never stays open
    setViewTopColor(null);
  }
  if (!kept) return;
  if (toPair) menus.openPair(kept.card.pair.id);
  else rewardFlow(screenPointOf(poi.id), kept.xp, kept.got, { print });
  checkClears();
}

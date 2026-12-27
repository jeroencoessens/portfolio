// Photographing wildlife: the photo game, with this animal, its place and the real sun.
// A photo is kept and paid as soon as it's taken; the card after it, and what flies to your bag, only show it.

import { CONFIG } from '../../config.js';
import { viewOf } from '../../core/collection/collection.js';
import { frameNumbers, nthFact, placeProgress } from '../../core/collection/field-guide.js';
import { hashString } from '../../core/base/hash.js';
import { shotList } from '../../core/photo/hints.js';
import { photoRewards } from '../../core/photo/photo.js';
import { sceneWorld } from '../../core/photo/photo-scene.js';
import { bestFinish } from '../../core/film/finish.js';
import { SHINY, coatOf, isShiny, lookName, lookOf, lookTint, usualLook } from '../../core/wildlife/skins.js';
import { isStill } from '../../core/wildlife/groups.js';
import { shynessOf } from '../../core/wildlife/shyness.js';
import { sizeOf } from '../../core/wildlife/size.js';
import { sunPositionDeg } from '../../core/world/world.js';
import { CRAYONS, HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';
import { keepPicture } from '../collection/album.js';
import { pairNews } from '../collection/pairs.js';
import { app, collection, game, hud, inventory, lookout, menus, photoGame, progress, spawnService, world } from '../app.js';
import { buddyEntry, calmFactor } from '../walking/buddy.js';
import { checkClears, refreshRoamers } from '../wildlife/clearing.js';
import { say } from '../../ui/base/format.js';
import { setViewTopColor } from '../../ui/base/status-bar.js';
import { tooFast } from '../world/avatar.js';
import { screenPointOf } from '../map/points.js';
import { pay, rewardFlow, rewardIcons, xpIcon } from '../progress/rewards.js';
import { playerSeed } from '../progress/saves.js';
import { documentSpecies } from '../places/stamps.js';

/** Where the sun is, seen from here, or where the debug panel puts it. */
function sunNow() {
  const sun = sunPositionDeg(new Date(), game.player.lat, game.player.lng);
  if (world.overrides.daylight) sun.altitude = CONFIG.SNAP.SUN_ALTITUDE[world.overrides.daylight];
  return sun;
}

/** For testing: the look of the next animal, {shiny: true} or {skin: 'ember'}. */
export const lookOverride = { next: null };

/**
 * How this player sees it: its seeded skin, or a shiny of their own. The same every time.
 *   id: the look; coat: the model's colour; tint: the interface's; name: "Dusky look", '' for the usual one and a shiny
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
    name: look === SHINY || look === usualLook(S) ? '' : say(WORDS.photo.look, lookName(look, S)),
  };
}

/** Have you photographed anything yet that wants to be photographed this way? */
const knowsApproach = (approach) => app.catalog.some((e) => e.approach === approach && collection.record(e.id)?.count);

/** Keep the photo and pay for it: {card: what's shown after it, xp, got: what went in your bag}. null = you have this one already. */
function keepPhoto(poi, look, shy, scene, { tier, bonuses, circle, photo, film, yaw, zoom }) {
  const { entry, instance, biome, guest } = poi.spawn;
  const { ctx } = world;
  const { GROUPS, ITEMS, ROLLS } = CONFIG;
  const plant = isStill(GROUPS, entry);
  const list = shotList(entry, CONFIG);
  const own = sizeOf(spawnService.seed, instance);
  const finishNow = () => bestFinish(entry, look.id, collection.picturesOf(entry.id, look.id), ROLLS);
  const before = finishNow();
  const shot = { tier, bonuses, ...(circle && { circle }), film, view: viewOf({ ...scene, yaw, zoom }) };
  const kept = collection.observe(entry, { instance, biome, skin: look.skin, shiny: look.shiny, shy: plant ? undefined : shy, ...own, list }, ctx, { ...shot, buddy: buddyEntry()?.id, lat: poi.lat, lng: poi.lng });
  if (!kept) return null;
  const { record, first } = kept;
  const sought = first ? lookout.found(entry.id) : lookout.has(entry.id);
  if (kept.kept) keepPicture(entry, kept.look, record.lastAt, photo);
  documentSpecies(entry, poi, kept.kept ? { look: kept.look, at: record.lastAt } : null);

  const { xp, items } = photoRewards({ rarity: entry.rarity, shy, first, plant, guest, tier, bonuses, film }, CONFIG);
  const got = pay(items);
  if (circle) progress.drew(circle);
  progress.grant(poi, xp, 'observed');

  const finish = finishNow();
  const card = {
    entry,
    shot: { ...shot, daylight: ctx.daylight, weather: ctx.weather },
    news: kept,
    fact: nthFact(entry, app.info.SPECIES_INFO?.[entry.id], record.count - 1), // another one each time you meet it
    regions: ctx.regions,
    number: frameNumbers(collection)[entry.id],
    look,
    sought,
    pair: first && pairNews(entry.id),
    shots: { list, have: record.shots, fresh: kept.fresh },
    region: first && { id: ctx.regions[0].id, ...placeProgress(ctx.regions, { catalog: app.catalog, groups: GROUPS, collection }) },
    rewards: [
      xpIcon(xp),
      ...rewardIcons(got),
      finish > before && !first && { icon: ITEMS.roll.icon, count: ROLLS.FINISHES[finish].name }, // its frame is on finer film now
    ].filter(Boolean),
  };
  return { card, xp, got };
}

export async function observe(poi) {
  if (tooFast()) return hud.toast(WORDS.toast.slowDown, { icon: 'ui:footprints', warn: true });
  if (!inventory.filmTotal) {
    menus.open('bag', 'items');
    return hud.toast(WORDS.toast.noFilm, { icon: 'ui:film', warn: true });
  }
  const { entry, known, biome, instance } = poi.spawn;
  const shy = isStill(CONFIG.GROUPS, entry) ? 1 : shynessOf(spawnService.seed, instance, { biome, level: progress.level }, CONFIG.SHYNESS);
  const look = seenAs(poi.spawn);
  const { zone, ground } = world.ctx;
  const scene = { seed: hashString(poi.id), facing: app.mapView?.bearing ?? 0, zone, ground, sun: sunNow() };
  const env = sceneWorld({ ...world.ctx, ...scene, biome }, CONFIG, ATMOSPHERE);
  let kept = null;
  let print = null; // the photo as it lay on the card: it flies to your bag…
  let toPair = false; // …unless you go and see its pair
  setViewTopColor('photo', env.sky); // the photo's sky while it's open…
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
      tries: collection.triesOf(entry.id),
      onTry: () => collection.tried(entry.id),
      newApproach: !knowsApproach(entry.approach),
      tint: look.coat,
      shiny: look.shiny,
      env,
    });
    if (shot.result === 'observed') kept = keepPhoto(poi, look, shy, scene, shot);
    if (kept) {
      const closed = photoGame.reveal(kept.card);
      setViewTopColor('photo', CRAYONS[HUE_OF.role[entry.role]].bright); // …and then the card's
      refreshRoamers();
      ({ print, toPair } = await closed);
    }
  } catch (err) {
    console.error('[photo]', err);
    hud.toast(WORDS.toast.noCamera, { icon: 'ui:camera', warn: true });
  } finally {
    photoGame.close(); // whatever happened, it never stays open
    setViewTopColor('photo', null);
  }
  if (!kept) return;
  if (toPair) menus.openPair(kept.card.pair.id);
  else rewardFlow(screenPointOf(poi.id), kept.xp, kept.got, { print });
  checkClears();
}

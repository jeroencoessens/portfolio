// What pollen is for: you carry it away from every photo, as a bee does, and it fills the ring around your bag. When that's full, your
// next photo lets it go: flowers open around you, and animals come to them for a while (core/wildlife/bloom.js, CONFIG.BLOOM). You don't have
// to do or choose anything, so it happens where you are out walking, not on your couch.

import { CONFIG } from '../../config.js';
import { flowersOf } from '../../core/wildlife/bloom.js';
import { metersPerDegree } from '../../core/base/geo.js';
import { coatOf, skinTint } from '../../core/wildlife/skins.js';
import { WORDS } from '../../data/screens/words.js';
import { wait } from '../../ui/base/motion.js';
import { app, flight, game, hud, inventory, progress, spawnService } from '../app.js';
import { later } from '../base/one-at-a-time.js';
import { groundPoint } from '../map/points.js';
import { asNow, asThere, openBlooms, refreshRoamers } from './clearing.js';

const B = CONFIG.BLOOM;

/** The flowers of a bloom that open on land, with their place and colours. */
function flowersAt([id, { lat, lng, as }]) {
  const m = metersPerDegree(lat);
  return flowersOf({ id, as: asThere(as, { lat, lng }), catalog: app.catalog, groups: CONFIG.GROUPS, rules: B, worldSeed: spawnService.seed, skins: CONFIG.SKINS })
    .map(({ east, north, entry, skin, size, turn }) => ({ lat: lat + north / m.lat, lng: lng + east / m.lng, entry, color: skinTint(coatOf(entry), skin, false, CONFIG.SKINS), size, turn }))
    .filter((f) => spawnService.groundAt(f.lat, f.lng) === 'land');
}

/** Is the map in, all around it? Only then do we know which of its flowers stand on land. */
function mapIsIn([, { lat, lng }]) {
  const m = metersPerDegree(lat);
  const far = B.RADIUS_M[1];
  return [-far, far].every((north) => [-far, far].every((east) => spawnService.groundAt(lat + north / m.lat, lng + east / m.lng) !== undefined));
}

let shown = '';

/** Draw them. Called now and then: they open, and after a while they're gone. After a start they wait for the map. */
export function refreshBlooms() {
  if (!app.layer || !app.catalog.length) return;
  const open = openBlooms().filter(mapIsIn);
  const key = open.map(([id]) => id).join();
  if (key === shown) return;
  shown = key;
  app.layer.blooms.set(open.map((bloom) => ({ id: bloom[0], flowers: flowersAt(bloom) })));
}

/** You took a photo: with enough pollen, and good ground under your feet, flowers open here as soon as all is quiet. */
export function bloomWhenFull() {
  if (inventory.count('pollen') >= B.POLLEN) later(bloom);
}

async function bloom() {
  const { lat, lng, hasFix } = game.player;
  if (!hasFix || !app.layer || inventory.count('pollen') < B.POLLEN || spawnService.groundAt(lat, lng) !== 'land') return; // the next photo, then
  progress.markBloom({ lat, lng }, asNow({ lat, lng }));
  inventory.use('pollen', B.POLLEN);
  const flowers = flowersAt(progress.blooms().at(-1));
  await wait(250); // you see the full ring first
  flight.scatter(flowers.filter((_, i) => i % 2 === 0).map((f) => groundPoint(f.lat, f.lng)));
  await wait(450);
  refreshBlooms();
  refreshRoamers();
  await hud.toast(WORDS.toast.bloom, { icon: 'art:flower', ms: 4000 });
}

// Your wild corner: its card, letting one grow where you stand, and its flowers on the map. Its animals are among the roamers (clearing.js).

import { CONFIG } from '../../config.js';
import { metersPerDegree } from '../../core/base/geo.js';
import { comesHere, didCome, flowersOf, groundsAt, whoComes } from '../../core/wildlife/corner.js';
import { coatOf, skinTint } from '../../core/wildlife/skins.js';
import { seasonsHere } from '../../core/world/regions.js';
import { WORDS } from '../../data/screens/words.js';
import { wait } from '../../ui/base/motion.js';
import { app, cornerCard, flight, game, hud, inventory, lookout, menus, photoGame, progress, spawnService, world } from '../app.js';
import { later } from '../base/one-at-a-time.js';
import { groundPoint } from '../map/points.js';
import { drawPollen } from '../progress/rewards.js';
import { asNow, asThere, guestsOf, openCorner, refreshRoamers } from './clearing.js';
import { nameOf } from './wildlife.js';

const C = CONFIG.CORNER;
const RULES = { groups: CONFIG.GROUPS, rules: C };
const MINUTE = 60000;

/** Its flowers, as far as they stand on land. */
function flowersAt({ id, lat, lng, as }) {
  const m = metersPerDegree(lat);
  return flowersOf({ id, as: asThere(as, { lat, lng }), catalog: app.catalog, rules: C, worldSeed: spawnService.seed, skins: CONFIG.SKINS })
    .map(({ east, north, entry, skin, size, turn }) => ({ lat: lat + north / m.lat, lng: lng + east / m.lng, entry, color: skinTint(coatOf(entry), skin, false, CONFIG.SKINS), size, turn }))
    .filter((f) => spawnService.groundAt(f.lat, f.lng) === 'land');
}

/** Is the map in, all around it? Only then do we know which of its flowers stand on land. */
function mapIsIn({ lat, lng }) {
  const m = metersPerDegree(lat);
  const far = C.RADIUS_M[1];
  return [-far, far].every((north) => [-far, far].every((east) => spawnService.groundAt(lat + north / m.lat, lng + east / m.lng) !== undefined));
}

/** Draw it, or take it away when its time is up. After a reload its flowers wait for the map. */
export function refreshCorner() {
  if (!app.layer || !app.catalog.length) return;
  const corner = openCorner();
  hud.setCorner(!!corner);
  if (!corner || mapIsIn(corner)) app.layer.blooms.set(corner && { id: corner.id, flowers: () => flowersAt(corner) });
  if (cornerCard.isOpen) cornerCard.draw(card());
}

// --- the card ---

const hereNow = () => ({ ...asNow(game.player), grounds: groundsAt(game.player, C.NEAR_M, spawnService.biomeAt) });

/** Who you look out for (a species can leave the catalogue). */
const wanted = () => lookout.ids.map((id) => app.byId.get(id)).filter(Boolean);

/** Those you look out for, as the card shows them: who would come if you let it grow now, or how it went. */
function soughtHere(corner, now) {
  const looked = (entry, more) => ({ entry, name: nameOf(entry), own: entry.tint, seasons: seasonsHere(entry, world.ctx.regions), ...more });
  if (corner) {
    const guests = guestsOf(corner);
    return Object.keys(corner.comes).map((id) => looked(app.byId.get(id), { state: didCome(id, corner, guests, now, C) }));
  }
  const here = asThere(hereNow(), game.player);
  return wanted().map((entry) => looked(entry, comesHere(entry, here, RULES, lookout.tries(entry.id))));
}

function card(now = Date.now()) {
  const corner = openCorner(now);
  return {
    minutesLeft: corner && Math.max(1, Math.round((corner.at - now) / MINUTE + CONFIG.CLEAR.ROAM_MIN)),
    pollen: inventory.count('pollen'),
    needs: C.POLLEN,
    onLand: spawnService.groundAt(game.player.lat, game.player.lng) === 'land',
    sought: soughtHere(corner, now),
  };
}

export function openCornerCard() {
  if (world.ctx && app.catalog.length && game.player.hasFix && !photoGame.isOpen) cornerCard.open(card());
}

// --- let it grow ---

export async function grow() {
  const { lat, lng, hasFix } = game.player;
  if (!hasFix || !app.layer || openCorner() || inventory.count('pollen') < C.POLLEN || spawnService.groundAt(lat, lng) !== 'land') return;
  const as = hereNow();
  const comes = whoComes(wanted().map((entry) => ({ entry, tries: lookout.tries(entry.id) })), asThere(as, { lat, lng }), RULES);
  progress.growCorner({ lat, lng, as, comes });
  lookout.tried(comes);
  inventory.use('pollen', C.POLLEN);
  flight.scatter(flowersAt(progress.corner).filter((_, i) => i % 2 === 0).map((f) => groundPoint(f.lat, f.lng)));
  await wait(450);
  refreshCorner();
  refreshRoamers();
}

cornerCard.on({
  grow,
  showOut: () => menus.openCollection('region', 'now'),
  shop: () => menus.open('bag', 'items'),
  openSpecies: (id) => {
    menus.openCollection('region');
    menus.openSpecies(id);
  },
});

// The first time you have enough pollen, you hear what that flower on the map is for.
let told = false;
inventory.on('changed', () => {
  if (told || progress.stats.corners || inventory.count('pollen') < C.POLLEN) return;
  told = true;
  later(() => {
    drawPollen(); // or its ring stays as it was until everything has been told
    return hud.toast(WORDS.toast.corner, { icon: 'art:flower', ms: 5000 });
  });
});

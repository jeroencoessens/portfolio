// A wild corner (core/wildlife/corner.js), as you play it. The flower button on the map shows how much pollen you have (app/progress/rewards.js) and
// opens a card (ui/wildlife/corner-card.js). From there you let one grow where you stand, one at a time: flowers open around you, and for half an
// hour animals come to them. Those are among the roamers (app/wildlife/clearing.js); one you look out for has its light (app/wildlife/lookout.js).

import { CONFIG } from '../../config.js';
import { metersPerDegree } from '../../core/base/geo.js';
import { comesHere, flowersOf, groundsAt, whoComes } from '../../core/wildlife/corner.js';
import { coatOf, skinTint } from '../../core/wildlife/skins.js';
import { seasonsHere } from '../../core/world/regions.js';
import { WORDS } from '../../data/screens/words.js';
import { wait } from '../../ui/base/motion.js';
import { app, cornerCard, flight, game, hud, inventory, lookout, menus, photoGame, progress, spawnService, world } from '../app.js';
import { later } from '../base/one-at-a-time.js';
import { groundPoint } from '../map/points.js';
import { asNow, asThere, guestsOf, openCorner, refreshRoamers } from './clearing.js';
import { nameOf } from './wildlife.js';

const C = CONFIG.CORNER;
const RULES = { groups: CONFIG.GROUPS, rules: C };
const MINUTE = 60000;

/** The flowers of a corner that open on land, with their place and colours. */
function flowersAt({ id, lat, lng, as }) {
  const m = metersPerDegree(lat);
  return flowersOf({ id, as: asThere(as, { lat, lng }), catalog: app.catalog, groups: CONFIG.GROUPS, rules: C, worldSeed: spawnService.seed, skins: CONFIG.SKINS })
    .map(({ east, north, entry, skin, size, turn }) => ({ lat: lat + north / m.lat, lng: lng + east / m.lng, entry, color: skinTint(coatOf(entry), skin, false, CONFIG.SKINS), size, turn }))
    .filter((f) => spawnService.groundAt(f.lat, f.lng) === 'land');
}

/** Is the map in, all around it? Only then do we know which of its flowers stand on land. */
function mapIsIn({ lat, lng }) {
  const m = metersPerDegree(lat);
  const far = C.RADIUS_M[1];
  return [-far, far].every((north) => [-far, far].every((east) => spawnService.groundAt(lat + north / m.lat, lng + east / m.lng) !== undefined));
}

/** Draw it: its flowers open, and close when its time is up. After a start they wait for the map. Called now and then. */
export function refreshCorner() {
  if (!app.layer || !app.catalog.length) return;
  const corner = openCorner();
  hud.setCorner(!!corner);
  if (!corner || mapIsIn(corner)) app.layer.blooms.set(corner && { id: corner.id, flowers: () => flowersAt(corner) });
  if (cornerCard.isOpen) cornerCard.draw(card());
}

// --- the card ----------------------------------------------------------------------------------------------

const hereNow = () => ({ ...asNow(game.player), grounds: groundsAt(game.player, C.NEAR_M, spawnService.biomeAt) });

/** Who you look out for (a species can leave the catalogue). */
const wanted = () => lookout.ids.map((id) => app.byId.get(id)).filter(Boolean);

/** What the card shows of one: its name and colour, when it's here, and… */
const looked = (entry, more) => ({ entry, name: nameOf(entry), own: entry.tint, seasons: seasonsHere(entry, world.ctx.regions), ...more });

/** …would it come? */
function wouldCome() {
  const here = asThere(hereNow(), game.player);
  return wanted().map((entry) => looked(entry, comesHere(entry, here, RULES, lookout.tries(entry.id))));
}

/** …did it come? What comes for you comes first, one after another: once the last of them could have been here, we know. Or it's an ordinary guest, later on. */
function didCome(corner, now) {
  const ids = Object.keys(corner.comes);
  const guests = guestsOf(corner);
  const known = now >= corner.at + (ids.length - 1) * C.GUESTS.EVERY_MIN * MINUTE;
  return ids.map((id) => {
    const own = guests.filter(({ entry }) => entry.id === id);
    return looked(app.byId.get(id), { state: own.some(({ roam }) => roam.start <= now) ? 'came' : own.length || !known ? 'may' : 'missed' });
  });
}

function card(now = Date.now()) {
  const corner = openCorner(now);
  return {
    minutesLeft: corner && Math.max(1, Math.round((corner.at - now) / MINUTE + CONFIG.CLEAR.ROAM_MIN)),
    pollen: inventory.count('pollen'),
    needs: C.POLLEN,
    onLand: spawnService.groundAt(game.player.lat, game.player.lng) === 'land',
    sought: corner ? didCome(corner, now) : wouldCome(),
  };
}

export function openCornerCard() {
  if (world.ctx && app.catalog.length && game.player.hasFix && !photoGame.isOpen) cornerCard.open(card());
}

// --- let it grow ---------------------------------------------------------------------------------------------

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
  later(() => hud.toast(WORDS.toast.corner, { icon: 'art:flower', ms: 5000 }));
});

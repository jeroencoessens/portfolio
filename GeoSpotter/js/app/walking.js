// Movement rewards, web phase (docs/MOVEMENT-REWARDS.md): turns distance walked with the game
// open into trail markers, weekly goals, buddy hearts and recovering patients (core/movement.js
// holds the rules), and shows it all: the buddy beside you, signposts, moment cards, bubbles.

import { CONFIG } from '../config.js';
import { bearingDeg, haversineM } from '../core/geo.js';
import { speedBand } from '../core/movement.js';
import { hash32, hashString, pickWeighted, unit } from '../core/spawns.js';
import { showMoment } from '../ui/moment.js';
import { buzz } from '../ui/rewards.js';
import { km } from '../ui/format.js';
import { app, catalogReady, collection, filter, fx, game, inventory, menus, movement, observeUI, placeCard, progress, ui, world } from './app.js';
import { avatarPoint, buddyPoint, dropsFor, isActing, objectPoint, rewardFlow, rewardIcons } from './interact.js';
import { actionable, refreshVisualStates } from './places.js';

const M = CONFIG.MOVEMENT;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// --- the buddy -----------------------------------------------------------------------------------

/** Your buddy's catalogue entry, or null (none chosen, or the catalogue isn't loaded yet). */
export const buddyEntry = () => app.byId.get(movement.data.buddyId) || null;

const buddyInfo = () => {
  const e = buddyEntry();
  return e ? { rarity: e.rarity, favourite: e.biomes[0] } : null;
};

/** Show the buddy (or nobody) on the map. Called when the map or the catalogue becomes ready. */
export function syncBuddy() {
  app.layer?.setBuddy(buddyEntry());
  app.layer?.setBuddyMood(track.mood);
  refreshHud();
}

export function chooseBuddy(id) {
  if (id === movement.data.buddyId) return;
  movement.setBuddy(id);
  syncBuddy();
  refreshVisualStates(); // the shimmer follows the buddy's kind
  const e = buddyEntry();
  if (e) ui.toast(`${e.name} is walking with you now.`, { icon: 'ui:paw-print' });
}

/** Bond level 2: wildlife of the buddy's kind within SENSE_RADIUS_M shimmers, even out of reach. */
export function isSensed(poi) {
  if (!poi.spawn || movement.buddyLevel < 2) return false;
  const e = buddyEntry();
  if (!e || poi.spawn.entry.group !== e.group) return false;
  return (game.distances.get(poi.id) ?? Infinity) <= M.BUDDY.SENSE_RADIUS_M && actionable(poi);
}

/** Bond level 3: animals of the buddy's kind are less likely to dart out of frame. */
export function calmFactor(entry) {
  const e = buddyEntry();
  return e && movement.buddyLevel >= 3 && entry.group === e.group ? M.BUDDY.ESCAPE_FACTOR : 1;
}

/** Bond level 4: every species you photograph together gets a heart frame in the sticker book. */
export const bestFriends = () => !!buddyEntry() && movement.buddyLevel >= 4;

// --- tracking distance ------------------------------------------------------------------------

const track = { from: null, at: 0, fastSince: 0, fastBand: null, stillSince: 0, mood: 'calm' };

/**
 * Called every frame. Credits real movement in steps of STEP_M; ignores GPS drift (too slow),
 * jumps and teleports (too far in one go). Also decides the buddy's mood and the fast pill.
 */
export function trackMovement(now) {
  const p = game.player;
  const speed = app.mode === 'gps' ? filter.speedMps : p.speedMps || 0;

  // Moving faster than a walk for a while → the running / biking pill.
  const band = speedBand(speed, M.BANDS);
  if (band === 'walk') track.fastSince = 0;
  else if (!track.fastSince || band !== track.fastBand) track.fastSince = now;
  track.fastBand = band;

  // Mood: sleepy after standing still a while, happy in its favourite biome.
  if (speed > 0.4 || !track.stillSince) track.stillSince = now;
  const e = buddyEntry();
  const mood = now - track.stillSince > M.BUDDY.SLEEPY_AFTER_S * 1000 ? 'sleepy' : e && world.biome === e.biomes[0] ? 'happy' : 'calm';
  if (mood !== track.mood) {
    track.mood = mood;
    app.layer?.setBuddyMood(mood);
    refreshHud();
  }

  if (!track.from) {
    track.from = { lat: p.lat, lng: p.lng };
    track.at = now;
    return;
  }
  const d = haversineM(track.from.lat, track.from.lng, p.lat, p.lng);
  if (d < M.STEP_M) return;
  const secs = Math.max(0.001, (now - track.at) / 1000);
  track.from = { lat: p.lat, lng: p.lng };
  track.at = now;
  if (d >= M.JUMP_M) return; // GPS jump, teleport, or the page was hidden: not walked
  const avg = d / secs;
  if (avg < M.MIN_SPEED_MPS) return; // drift while standing still
  movement.credit(d, { band: speedBand(avg, M.BANDS), biome: world.biome || null, buddy: buddyInfo() });
}

/** 'run' | 'bike' | 'vehicle' after FAST_HINT_S above walking pace, else null. */
export function fastHint(now = performance.now()) {
  return track.fastSince && now - track.fastSince > M.FAST_HINT_S * 1000 ? track.fastBand : null;
}

/** Debug: credit distance as if walked (in the buddy's favourite biome if asked). */
export function creditTest(metres, { favourite = false } = {}) {
  const biome = favourite ? buddyEntry()?.biomes[0] || 'park' : world.biome || 'park';
  movement.credit(metres, { band: 'walk', biome, buddy: buddyInfo() });
}

// --- feedback, one thing at a time ----------------------------------------------------------------

// Movement events arrive in bursts (a km can bring a marker, a heart and a goal at once).
// Show them one after another, and never on top of an observation or a menu.
let chain = Promise.resolve();
function later(fn) {
  chain = chain
    .then(async () => {
      while (observeUI.isOpen || menus.isOpen || placeCard.isOpen || isActing()) await wait(400);
      await fn();
    })
    .catch((err) => console.error('[walking]', err));
}

movement.on('marker', ({ km: k }) =>
  later(async () => {
    const items = inventory.add(M.MARKER_DROPS[(k - 1) % M.MARKER_DROPS.length]);
    const post = app.layer?.popSignpost();
    buzz(30);
    await wait(500); // let it pop up first
    await rewardFlow(objectPoint(post), 0, items);
  })
);

movement.on('weekly', ({ km: k }) =>
  later(async () => {
    const { foster, ...rest } = M.WEEKLY_REWARDS[k] || {};
    const items = inventory.add(rest);
    if (foster) movement.addFosterSlot();
    await showMoment({
      icon: 'ui:route',
      tint: '#6c63ff',
      kicker: 'Weekly goal',
      title: `${k} km this week`,
      pips: M.WEEKLY_KM.map((g) => movement.weekReached.includes(g)),
      rewards: [...rewardIcons(items), ...(foster ? [{ icon: 'ui:hand-heart', color: '#ff6f91', count: '+1 care slot' }] : [])],
    });
    await rewardFlow(avatarPoint(), 0, items);
  })
);

movement.on('heart', ({ level, levelUp }) =>
  later(async () => {
    await fx.burst(buddyPoint(), [{ icon: 'ui:heart', color: '#ff6f91', count: 1, target: 'profile' }]);
    const e = buddyEntry();
    if (levelUp && e) {
      await showMoment({ art: `art:${e.art}`, tint: e.tint, kicker: `Bond level ${level}`, title: e.name, sub: M.BUDDY.PERKS[level - 1]?.label });
      refreshVisualStates();
    }
  })
);

movement.on('gift', () =>
  later(async () => {
    const items = inventory.add(dropsFor(M.BUDDY.GIFT_DROPS));
    await rewardFlow(buddyPoint(), 0, items);
  })
);

movement.on('recovered', ({ patient }) => {
  const e = app.byId.get(patient.speciesId);
  ui.toast(`${e?.name || 'Your patient'} has recovered. Release it from your bag!`, { icon: 'ui:hand-heart', ms: 5000 });
  buzz([20, 30, 20]);
  refreshHud();
});

movement.on('badge', ({ km: k, biome }) => {
  const where = biome ? ` in ${(CONFIG.BIOMES[biome]?.label || biome).toLowerCase()}` : '';
  ui.toast(`${k} km walked${where}: new badge!`, { icon: 'ui:medal', ms: 4500 });
});

movement.on('changed', () => {
  refreshHud();
  menus.refresh();
});

// --- rescue & recovery ----------------------------------------------------------------------------

const PATIENT_GROUPS = ['bird', 'mammal', 'reptile', 'amphibian'];
const RESCUE_KICKER = { liberated: 'Rescued', sanctuary: 'A patient from the sanctuary', cleared: 'Found hurt nearby', test: 'Test patient' };

/**
 * Where patients come from: liberating a captive place (always), a sanctuary (its one animal of
 * the day, on your first visit) and sometimes a cleared area.
 */
export async function maybeRescue(source, poi) {
  if (source === 'sanctuary') {
    if (!movement.sanctuaryReady(poi.id)) return;
    if (await rescue(source, poi)) movement.markSanctuary(poi.id);
    refreshVisualStates(); // its beacon dims until tomorrow
    return;
  }
  if (source === 'cleared' && Math.random() >= M.CARE.CLEAR_CHANCE) return;
  await rescue(source, poi);
}

/** Is an animal waiting to be rescued here? (Captive places until liberated; sanctuaries once a day.) */
export function rescueWaiting(poi) {
  if (!CONFIG.POI_KINDS[poi.kind]?.rescue) return false;
  return poi.kind === 'sanctuary' ? movement.sanctuaryReady(poi.id) : progress.stateOf(poi) === 'open';
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/** The nearest places with an animal waiting, for the Care tab ("640 m NE"). */
function rescuePlaces(max = 5) {
  const p = game.player;
  if (!p.hasFix) return [];
  return [...game.pois.values()]
    .filter(rescueWaiting)
    .map((poi) => ({ poi, d: game.distances.get(poi.id) ?? haversineM(p.lat, p.lng, poi.lat, poi.lng) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map(({ poi, d }) => ({ name: poi.name, kind: poi.kind, distanceM: d, direction: COMPASS[Math.round(bearingDeg(p.lat, p.lng, poi.lat, poi.lng) / 45) % 8] }));
}

/** Take in an animal from the region that needs a walk to recover. Returns the patient, or null. */
export async function rescue(source, poi = null) {
  await catalogReady;
  const realm = world.ctx?.realm;
  const pool = app.catalog.filter((e) => PATIENT_GROUPS.includes(e.group) && (e.realms.includes('*') || e.realms.includes(realm)));
  if (!pool.length) return null;
  const weights = pool.map((e) => CONFIG.SPAWNS.RARITY_WEIGHT[e.rarity] || 1);
  // A liberated place always hands over the same animal (seeded by the place); the rest is a surprise.
  const u = source === 'liberated' && poi ? unit(hash32(hashString(poi.id), 7)) : Math.random();
  const entry = pickWeighted(pool, weights, u);
  const patient = movement.admit(entry, source);
  if (!patient) {
    ui.toast('Your care slots are full. Walk to help your patients recover first.', { icon: 'ui:hand-heart', warn: true });
    return null;
  }
  later(async () => {
    await showMoment({
      art: `art:${entry.art}`,
      tint: entry.tint,
      kicker: RESCUE_KICKER[source] || 'Rescued',
      title: entry.name,
      sub: patient.slot ? `It needs ${km(patient.needM)} of walking with you to recover.` : 'It waits for a free care slot.',
      button: 'Take care of it',
    });
    await fx.burst(avatarPoint(), [{ icon: 'ui:hand-heart', color: '#ff6f91', count: 1, target: 'bag' }]);
  });
  return patient;
}

/** The release ceremony: rewards, a "released" mark in the sticker book, and off it runs. */
export async function release(uid) {
  const patient = movement.release(uid);
  const e = patient && app.byId.get(patient.speciesId);
  if (!e) return;
  menus.close();
  const C = M.CARE;
  const xp = C.RELEASE_XP[e.rarity] || 100;
  const loot = { pollen: C.RELEASE_POLLEN[e.rarity] || 100 };
  if (Math.random() < C.RELEASE_SEED_CHANCE) loot.seed = 1;
  const items = inventory.add(loot);
  collection.markReleased(e, world.biome || null, world.ctx || {});
  progress.grant(null, xp, 'Released', 'release');
  await showMoment({
    art: `art:${e.art}`,
    tint: e.tint,
    kicker: 'Back to the wild',
    title: e.name,
    release: true,
    rewards: [{ icon: 'ui:star', color: '#3ccf6b', count: `+${xp} XP` }, ...rewardIcons(items)],
    button: 'Let it go',
  });
  app.layer?.releaseAnimal(e);
  await wait(900);
  await rewardFlow(avatarPoint(), xp, items);
  refreshHud();
}

// --- HUD ------------------------------------------------------------------------------------------

/** Buddy badge + weekly pips on the profile button, care badge on the bag. */
export function refreshHud() {
  const e = buddyEntry();
  ui.setBuddyBadge(e ? { art: e.art, tint: e.tint, mood: track.mood } : null);
  ui.setWeekPips(movement.weekReached.length, M.WEEKLY_KM.length);
  ui.setCareBadge(movement.readyCount);
}

menus.on({ chooseBuddy, release, rescuePlaces });
catalogReady.then(syncBuddy);

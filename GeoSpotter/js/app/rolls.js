// Lost rolls of film (core/rolls.js): opening one, trading pollen for one, and holding the frames you have to the light.
// What's on a roll is decided, paid for and in the collection as soon as its pouch is torn; the view (ui/rolls/roll-view.js)
// only shows it. So closing it, or losing the page, costs nothing and changes nothing.

import { CONFIG } from '../config.js';
import { frameNumbers } from '../core/field-guide.js';
import { groupHas } from '../core/groups.js';
import { frameOf, metresToRoll, placesFor, poolOf, rollOdds, rollSeed, sparePollen, whatsOnIt } from '../core/rolls.js';
import { allLooks, usualLook } from '../core/skins.js';
import { day } from '../ui/format.js';
import { pictureOf } from './album.js';
import { app, collection, hud, inventory, menus, movement, rollView, spawnService, world } from './app.js';
import { setViewTopColor } from './environment.js';
import { refreshBadges } from './hud.js';
import { MENU_TOP } from './pages.js';
import { playerSeed, saveSettings, settings } from './saves.js';

const { ROLLS, GROUPS, SKINS, SNAP, MOVEMENT } = CONFIG;

/** What a roll from this place is made of. */
const from = (place) => ({ place, realm: world.ctx?.realm, known: collection.looksKnown(), catalog: app.catalog, groups: GROUPS, skins: SKINS, rules: ROLLS });

/** The rolls you have, and where they may come from. */
function offer() {
  const places = placesFor(world.ctx?.realm, ROLLS).map((place) => {
    const pool = poolOf(place, app.catalog, GROUPS);
    return { ...place, entry: app.byId.get(place.cover), species: pool.length, strangers: pool.filter((e) => !collection.knows(e.id)).length };
  });
  return { rolls: inventory.count('roll'), pollen: inventory.count('pollen'), nextM: metresToRoll(movement.data, MOVEMENT), places };
}

function open(place) {
  if (!inventory.use('roll')) return null;
  const frames = collection.addRoll(whatsOnIt({ ...from(place), seed: rollSeed(playerSeed, collection.data.rolls) }), place);
  const pollen = sparePollen(frames, SNAP.POLLEN);
  inventory.add({ pollen });
  return { frames, pollen };
}

function trade() {
  if (!inventory.room('roll') || !inventory.use('pollen', ROLLS.PRICE)) return false;
  inventory.add({ roll: 1 });
  return true;
}

export const openRolls = () => rollView.openRolls();

/** The picture on the back of a frame: the photo you took. You can't photograph a farm animal, so that's its portrait at the sanctuary. */
const photoFor = (entry, look) => (collection.picturesOf(entry.id, look).photo || groupHas(GROUPS, entry, 'farmed') ? pictureOf(entry, look, 'print') : null);

/** Where a frame in the collection comes from, in a few words. */
function noteOf({ photo, found }) {
  if (photo) return ['Your photo', photo.area?.name, day(photo.at)].filter(Boolean).join(' · ');
  if (found) return ['On a lost roll', ROLLS.PLACES.find((p) => p.id === found.place)?.name, day(found.at)].filter(Boolean).join(' · ');
  return 'You met it in care';
}

/** Hold the frames you have of a species to the light, this look first. */
export function holdFrames(id, look) {
  const entry = app.byId.get(id);
  const mine = collection.looksOf(id);
  const looks = mine.length ? allLooks(SKINS).filter((l) => mine.includes(l)) : [usualLook(SKINS)]; // you only cared for one: its portrait
  const number = frameNumbers(collection)[id];
  const prints = looks.map((l) => {
    const have = collection.picturesOf(id, l);
    return { ...frameOf(entry, l, have, { rules: ROLLS, groups: GROUPS }), number, note: noteOf(have) };
  });
  rollView.hold(prints, Math.max(0, looks.indexOf(look)));
}

rollView.on({
  offer,
  open,
  trade,
  odds: (place) => rollOdds(from(place)),
  photo: photoFor,
  light: setViewTopColor,
  sound: (on) => {
    settings.sound = on;
    saveSettings();
  },
  opened: () => (menus.covered = true),
  closed: ({ found, halfway }) => {
    if (found) menus.toNewest();
    menus.covered = false;
    setViewTopColor(menus.isOpen ? MENU_TOP : null);
    spawnService.invalidate(); // what you've seen has a name now
    refreshBadges();
    if (halfway) hud.toast('All five frames are in your collection.', { icon: 'ui:canister' });
  },
  failed: (err) => {
    console.error('[rolls]', err);
    hud.toast("The film couldn't be loaded. Try again.", { icon: 'ui:canister', warn: true });
  },
});
menus.on({ openRolls, holdFrames });

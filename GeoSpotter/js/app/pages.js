// The full-screen pages behind the profile and bag buttons (ui/menus.js): opening them, and what they need from the game that
// isn't a feature of its own. While one is open the map isn't drawn (main.js), but walking goes on.

import { clearAlbum, closeAlbum, pictureOf } from './album.js';
import { collection, inventory, menus, movement, photoGame, rollView, spawnService, world } from './app.js';
import { setViewTopColor } from './environment.js';
import { nameAreas, nameStamps } from './stamps.js';

/** The colour of the bar with the tabs, for the phone's status bar. */
export const MENU_TOP = '#ffffff';

export const openProfile = () => !photoGame.isOpen && menus.openProfile();

/** The bag: an animal that's ready to go home first, otherwise the tab you had open last. */
export function openBag() {
  if (photoGame.isOpen) return;
  menus.openBag(movement.readyCount ? 'care' : null);
  nameStamps();
  if (inventory.count('roll')) rollView.prepare().catch(() => {}); // so a lost roll opens at once; if it can't, you hear it then
}

/** Start the collection again (the debug panel). */
export function resetCollection() {
  collection.reset();
  clearAlbum();
  spawnService.invalidate(); // they're all strangers again
}

menus.on({
  context: () => world.ctx,
  picture: pictureOf,
  opened: () => setViewTopColor(MENU_TOP),
  closed: () => {
    setViewTopColor(null);
    closeAlbum();
  },
  speciesOpened: nameAreas,
});

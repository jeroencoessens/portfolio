// The full-screen pages behind the profile and bag buttons (ui/screens/menus.js), and the sign behind the context button: opening them, and
// what they need from the game that isn't a feature of its own. While a page is open the map isn't drawn (main.js), but walking goes on.

import { outNow } from '../../core/wildlife/habitat.js';
import { CRAYONS } from '../../data/screens/theme.js';
import { clearAlbum, closeAlbum, pictureOf } from '../collection/album.js';
import { app, care, collection, contextPopover, inventory, lookout, menus, movement, pairs, passport, photoGame, rollView, spawnService, world } from '../app.js';
import { setViewTopColor } from '../../ui/base/status-bar.js';
import { faceTo } from '../map/in-reach.js';
import { nameAreas, nameStamps } from '../places/stamps.js';

let hue; // the crayon of the page that's open
/** The phone's status bar has the colour of what's under it: the band with the tabs of an open page, or the map. */
export const colourTop = () => setViewTopColor(menus.isOpen ? CRAYONS[hue].bright : null);

export const openProfile = () => !photoGame.isOpen && menus.open('profile');

/** The bag: an animal that's ready to go home first, otherwise the tab you had open last. */
export function openBag() {
  if (photoGame.isOpen) return;
  menus.open('bag', care.readyCount ? 'care' : null);
  nameStamps();
  if (inventory.count('roll')) rollView.prepare().catch(() => {}); // so a lost roll opens at once; if it can't, you hear it then
}

/** Where and when you are, and what could be out: from there to those species in the collection. */
export function openContext() {
  const { ctx, biome } = world;
  if (!ctx || photoGame.isOpen) return;
  contextPopover.open({ ctx, nothingHere: biome === null, out: app.catalog.filter((e) => outNow(e, ctx)).length, showOut: () => menus.openCollection('region', 'now') });
}

/** Start the collection again (the debug panel). */
export function resetCollection() {
  for (const save of [collection, pairs, lookout]) save.reset();
  clearAlbum();
  spawnService.invalidate(); // they're all strangers again
}

// What's on the page that's open changed.
for (const save of [inventory, movement, passport]) save.on('changed', () => menus.refresh());

menus.on({
  context: () => world.ctx,
  picture: pictureOf,
  coloured: (page) => {
    hue = page;
    colourTop();
  },
  closed: () => {
    colourTop();
    closeAlbum();
  },
  speciesOpened: nameAreas,
  faceTo,
});

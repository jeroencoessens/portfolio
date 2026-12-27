// Opening the pages behind the profile and bag buttons and the sign behind the context button, and what they need from the game.

import { outNow } from '../../core/wildlife/habitat.js';
import { CRAYONS } from '../../data/screens/theme.js';
import { clearAlbum, closeAlbum, pictureOf } from '../collection/album.js';
import { app, collection, contextPopover, inventory, lookout, menus, movement, pairs, passport, photoGame, rollView, world } from '../app.js';
import { setViewTopColor } from '../../ui/base/status-bar.js';
import { faceTo } from '../map/in-reach.js';
import { nameAreas, nameStamps } from '../places/stamps.js';
import { waiting } from './hud.js';

export const openProfile = () => !photoGame.isOpen && menus.open('profile');

/** On the tab with an animal that's ready to go home, else the one you had open last. */
export function openBag() {
  if (photoGame.isOpen) return;
  menus.open('bag', waiting().care ? 'care' : null);
  nameStamps();
  if (inventory.count('roll')) rollView.prepare().catch(() => {}); // so a lost roll opens at once; if it can't, you hear it then
}

export function openContext() {
  const { ctx, biome } = world;
  if (!ctx || photoGame.isOpen) return;
  contextPopover.open({ ctx, nothingHere: biome === null, out: app.catalog.filter((e) => outNow(e, ctx)).length, showOut: () => menus.openCollection('region', 'now') });
}

export function resetCollection() {
  for (const save of [collection, pairs, lookout]) save.reset();
  clearAlbum();
}

// What's on the page that's open changed.
for (const save of [inventory, movement, passport]) save.on('changed', () => menus.refresh());

menus.on({
  context: () => world.ctx,
  picture: pictureOf,
  coloured: (hue) => setViewTopColor('menu', CRAYONS[hue].bright),
  closed: () => {
    setViewTopColor('menu', null);
    closeAlbum();
  },
  speciesOpened: nameAreas,
  faceTo,
});

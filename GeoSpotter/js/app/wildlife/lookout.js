// The species you look out for, on the map: the nearest one of each gets a light and a button that leads there, and you hear it when one turns up.

import { bearingDeg } from '../../core/base/geo.js';
import { nearestOf } from '../../core/collection/lookout.js';
import { WORDS } from '../../data/screens/words.js';
import { away, say } from '../../ui/base/format.js';
import { app, game, hud, lookout, menus, sources, view } from '../app.js';
import { isSought, refreshVisualStates } from '../map/world-objects.js';

let near = []; // the nearest of each: {species, d, poi}

export function refreshLookout() {
  const were = new Set(near.map((n) => n.species));
  const seen = [...sources.spawns, ...sources.roamers].filter(isSought);
  near = nearestOf(lookout.ids, seen.map((poi) => ({ species: poi.spawn.entry.id, d: game.distances.get(poi.id), poi })));
  const led = new Set(near.map(({ poi }) => poi.id));
  if (led.size !== view.led.size || [...led].some((id) => !view.led.has(id))) {
    view.led = led;
    refreshVisualStates();
  }
  hud.setLookout(near.map(({ d, poi }) => ({ id: poi.id, art: poi.spawn.entry.art, own: poi.spawn.tint, name: poi.name, d, bearing: bearingDeg(game.player.lat, game.player.lng, poi.lat, poi.lng) })));
  const fresh = near.find((n) => !were.has(n.species));
  if (fresh) hud.toast(say(WORDS.toast.about, away(fresh.d)), { icon: `art:${fresh.poi.spawn.entry.art}` });
}

/** Look out for it, or not any more. */
function lookFor(species) {
  const { on, instead } = lookout.toggle(species);
  if (!on) return;
  const gone = app.byId.get(instead);
  if (gone) hud.toast(WORDS.toast.instead, { icon: `art:${gone.art}` });
  else if (!near.some((n) => n.species === species)) hud.toast(WORDS.toast.notAbout, { icon: 'ui:binoculars' });
}

lookout.on('changed', () => {
  refreshLookout();
  refreshVisualStates();
  menus.refresh();
});
menus.on({ lookFor });

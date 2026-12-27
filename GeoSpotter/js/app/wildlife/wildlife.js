// The seeded wildlife around you, as things on the map.

import { CONFIG } from '../../config.js';
import { groupNoun, isStill } from '../../core/wildlife/groups.js';
import { coatOf, skinTint } from '../../core/wildlife/skins.js';
import { WORDS } from '../../data/screens/words.js';
import { say } from '../../ui/base/format.js';
import { collection, sources, spawnService } from '../app.js';
import { publish } from '../map/world-objects.js';

const made = new WeakMap(); // spawn → its object, so what didn't change isn't made again

/** What you call a species: "Unknown bird" until you know it. */
export const nameOf = (entry) => (collection.knows(entry.id) ? entry.name : say(WORDS.species.unknown, groupNoun(CONFIG.GROUPS, entry)));

/**
 * An animal or plant as something on the map. A shiny doesn't show here, only in the photo game.
 *   id: changes with everything that shows (its time slot, species, known, met), so its model is made anew then
 *   who: this one animal, whether you know its species or not; null for what grows, which is never a dark shape
 *   coat: the model's colour; tint: that of its ring and its icon
 * @param {{instance:string, entry:object, lat:number, lng:number, skin:string, guest?:boolean}} w  a spawn or a roaming animal; guest: of your wild corner
 */
export function wildlifePoi(w) {
  const { entry, instance, lat, lng, skin } = w;
  const known = collection.knows(entry.id);
  const met = collection.has(entry.id);
  const before = made.get(w);
  if (before?.spawn.known === known && before.spawn.met === met) return before;
  const poi = {
    id: `spawn:${instance}:${entry.id}:${met ? 2 : known ? 1 : 0}`,
    lat,
    lng,
    kind: 'spawn',
    name: nameOf(entry),
    source: 'spawn',
    spawn: { ...w, known, met, who: isStill(CONFIG.GROUPS, entry) ? null : `${instance}:${entry.id}`, coat: skinTint(coatOf(entry), skin, false, CONFIG.SKINS), tint: skinTint(entry.tint, skin, false, CONFIG.SKINS) },
  };
  made.set(w, poi);
  return poi;
}

spawnService.on('spawns', ({ spawns }) => {
  sources.spawns = spawns.filter((s) => !collection.isCollected(s.instance)).map(wildlifePoi);
  publish();
});
// One you photographed is gone from the map, and what you know now has its name.
collection.on('changed', () => spawnService.tellAgain());

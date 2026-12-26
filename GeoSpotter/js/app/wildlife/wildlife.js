// The seeded wildlife around you (services/wildlife/spawn-service.js), as things on the map.

import { CONFIG } from '../../config.js';
import { groupNoun, isStill } from '../../core/wildlife/groups.js';
import { coatOf, skinTint } from '../../core/wildlife/skins.js';
import { collection, sources, spawnService } from '../app.js';
import { placesHere } from '../places/places.js';

const made = new WeakMap(); // spawn → its object, so what didn't change isn't made again

/** What you call a species: "Unknown bird" until you know it. */
export const nameOf = (entry) => (collection.knows(entry.id) ? entry.name : `Unknown ${groupNoun(CONFIG.GROUPS, entry)}`);

/**
 * An animal or plant as something on the map.
 *   • Its name stays "Unknown bird" until you know the species: you met it, or saw it on a lost roll of film.
 *   • Its colours are the species' in its seeded skin (core/wildlife/skins.js): `coat` for the model, `tint` for its ring and its
 *     icon. A shiny shows only in the photo scene, for the player who rolled it: a surprise up close.
 *   • `who` is this one animal, whether you know its species or not; null for what grows, which never hides (isHidden).
 *   • Its id changes with the time slot, the species (dusk can change the pick), "known" and "met" (until then it has a
 *     gem), so the model is rebuilt whenever what it shows changes.
 * @param {{instance:string, entry:object, lat:number, lng:number, skin:string, guest?:boolean}} w
 *   a seeded spawn (core/wildlife/spawns.js) or a roaming animal (core/wildlife/clearing.js); guest: of your wild corner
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

/** Other wildlife around you, minus what you already observed. */
spawnService.on('spawns', ({ spawns }) => {
  sources.spawns = spawns.filter((s) => !collection.isCollected(s.instance)).map(wildlifePoi);
  placesHere();
});

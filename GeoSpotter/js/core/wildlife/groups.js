// What each group of life can do (CONFIG.GROUPS), asked about an entry of the catalogue.

/** trait: 'still' | 'roams' | 'nestles' | 'patient' | 'farmed' */
export const groupHas = (groups, entry, trait) => !!groups[entry.group]?.[trait];

/** The group it belongs with: a farm animal's wild kin (a hen is a bird), else its own. */
export const kinOf = (entry) => entry.kin || entry.group;

/** Can it walk with you? For a farm animal its kin decides: a hen can, a carp can't. */
export const canBeBuddy = (groups, entry) => !!groups[kinOf(entry)]?.buddy;

/** Plants, trees and fungi. */
export const isStill = (groups, entry) => groupHas(groups, entry, 'still');

/** The biome to picture it in when nothing else is known; for a farm animal the meadow of a sanctuary. */
export const homeOf = (groups, entry) => (groupHas(groups, entry, 'farmed') ? 'meadow' : entry.biomes[0]);

/** "bird", "mushroom" */
export const groupNoun = (groups, entry) => groups[entry.group].noun;

/** "A bird?", "An insect?" */
export function groupGuess(groups, entry) {
  const noun = groupNoun(groups, entry);
  return `${/^[aeiou]/.test(noun) ? 'An' : 'A'} ${noun}?`;
}

/** What goes before its food: "Eats" insects, "Feeds" bees, "Grows on" dead wood. */
export const foodLabel = (groups, entry) => groups[entry.group].food || 'Eats';

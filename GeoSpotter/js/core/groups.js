// Groups of life (CONFIG.GROUPS): which groups are animals, which stay put, which can roam,
// be rescued or walk with you. One table in config, read through these helpers, so the rules
// never keep their own lists. Pure; port 1:1.

/** Does this catalogue entry's group have a trait ('still' | 'roams' | 'patient' | 'farmed')? */
export const groupHas = (groups, entry, trait) => !!groups[entry.group]?.[trait];

/** Which animals an entry belongs with: its own group, or its wild kin's for a farm animal (a hen is a bird). */
export const kinOf = (entry) => entry.kin || entry.group;

/** Can this animal walk with you? No plants, no fungi and no fish, a farmed carp included. */
export const canBeBuddy = (groups, entry) => !!groups[kinOf(entry)]?.buddy;

/** Plants, trees and fungi: studied (the calm photo mode), not stalked. */
export const isStill = (groups, entry) => groupHas(groups, entry, 'still');

/** The biome to picture an entry in when nothing else is known: its favourite one, or the meadow of a sanctuary for a farm animal. */
export const homeOf = (groups, entry) => (groupHas(groups, entry, 'farmed') ? 'meadow' : entry.biomes[0]);

/** One word for an entry you haven't identified yet ("bird", "mushroom"). */
export const groupNoun = (groups, entry) => groups[entry.group]?.noun || 'creature';

/** …and as a question: "A bird?", "An insect?" */
export function groupGuess(groups, entry) {
  const noun = groupNoun(groups, entry);
  return `${/^[aeiou]/.test(noun) ? 'An' : 'A'} ${noun}?`;
}

/** What goes before the food of a species: "Eats" insects, "Feeds" bees, "Grows on" dead wood. */
export const foodLabel = (groups, entry) => groups[entry.group].food || 'Eats';

/** A group's name, for a section of the collection ("Birds"). */
export const groupLabel = (groups, group) => groups[group]?.label || group;

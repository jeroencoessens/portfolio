// Groups of life (CONFIG.GROUPS): which groups are animals, which stay put, which can roam,
// be rescued or walk with you. One table in config, read through these helpers, so the rules
// never keep their own lists. Pure; port 1:1.

/** Does this catalogue entry's group have a trait ('still' | 'roams' | 'patient' | 'buddy')? */
export const groupHas = (groups, entry, trait) => !!groups[entry.group]?.[trait];

/** Plants, trees and fungi: studied (the calm photo mode), not stalked. */
export const isStill = (groups, entry) => groupHas(groups, entry, 'still');

/** One word for an entry you haven't identified yet ("bird", "mushroom"). */
export const groupNoun = (groups, entry) => groups[entry.group]?.noun || 'creature';

/** The sticker book's section name ("Birds"). */
export const groupLabel = (groups, group) => groups[group]?.label || group;

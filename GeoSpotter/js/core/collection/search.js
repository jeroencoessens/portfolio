// What you type in the search field of the collection, as in Pokémon GO's storage: names and words, put together with signs.
//
//   fox           a word of its name starts with it, the Latin one too
//   birds, trees  , or : or ;  one of these
//   birds & rare  & or |       all of these; so does a space, but words that belong together stay together ("very rare")
//   !rare         not this; a ! begins something of its own, so "birds !rare" is birds & !rare
//
// "One of" goes before "all of", as it does there: birds, mammals & rare = (birds or mammals), and rare. The filter buttons write
// their words into the same text, so there's one place to look. A name counts only for a species you know: a search never tells
// what the others are called. The words: data/collection/search.js. Pure; port 1:1.

import { homeHere } from '../world/regions.js';
import { SHINY } from '../wildlife/skins.js';
import { outNow } from '../wildlife/habitat.js';

const ALL_OF = /[&|]/;
const ONE_OF = /[,:;]/;
const SIGNS = [...'&|,:;'];
const TYPED = 2; // letters, before it suggests a word

const apart = (text) => text.replace(/([^&|,:;!\s])\s*!/g, '$1 & !');
const code = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/** A search as it's read ([[{not, text, plain}, …], …]) as text again. */
const written = (all) => all.map((some) => some.map(({ not, text }) => (not ? '!' : '') + text).join(', ')).join(' & ');

export class SearchWords {
  /** @param {{id:string, words:Object<string, string[]>}[]} filters @param {Object<string, string>} letters  data/collection/search.js FILTERS and LETTERS */
  constructor(filters, letters) {
    this.letters = letters;
    this.list = filters.flatMap(({ id: filter, words }) => Object.entries(words).map(([id, all]) => ({ filter, id, words: all })));
    this.known = new Map(this.list.flatMap((w) => w.words.map((word) => [this.plain(word), w])));
  }

  /** As words are compared: small letters without accents, with one space in between. */
  plain(text) {
    const letters = [...text.toLowerCase()].map((c) => this.letters[c] ?? (/[a-z0-9]/.test(c) ? c : ' '));
    return letters.join('').split(' ').filter(Boolean).join(' ');
  }

  /** What a word means, {filter, id, words}, or undefined. */
  find(word) {
    return this.known.get(this.plain(word));
  }

  /** A text as [[{not, text, plain}, …], …]: all of these must be so, and of each of them one. */
  parse(text) {
    const term = (typed) => {
      const bare = typed.trim().replace(/^!+/, '').trim();
      return { not: typed.trim().startsWith('!'), text: bare, plain: this.plain(bare) };
    };
    return apart(text).split(ALL_OF).map((some) => some.split(ONE_OF).map(term).filter((t) => t.plain)).filter((some) => some.length);
  }

  /** Words that mean something together stay together: "very rare fox" → ['very rare', 'fox']. */
  parts(plain) {
    const words = plain.split(' ');
    const parts = [];
    while (words.length) {
      let n = words.length;
      while (n > 1 && !this.known.has(words.slice(0, n).join(' '))) n--;
      parts.push(words.splice(0, n).join(' '));
    }
    return parts;
  }

  /** Is the filter button with this word pressed? */
  isOn(text, word) {
    const button = this.find(word);
    return this.parse(text).some((some) => some.some((t) => !t.not && this.known.get(t.plain) === button));
  }

  /** Press a filter button: its word goes into the text, next to others of its filter ("birds, mammals"), or out of it. */
  toggle(text, word) {
    const button = this.find(word);
    const all = this.parse(text).map((some) => some.filter((t) => this.known.get(t.plain) !== button)).filter((some) => some.length);
    if (this.isOn(text, word)) return written(all);
    const own = all.find((some) => some.every((t) => !t.not && this.known.get(t.plain)?.filter === button.filter));
    if (own) own.push({ text: word });
    else all.push([{ text: word }]);
    return written(all);
  }

  /** The words you may be typing right now, at most this many: one for each button. */
  suggest(text, most) {
    const typing = this.plain(this.#typing(text)[1]);
    if (typing.length < TYPED || this.known.has(typing)) return [];
    const starts = (w) => w.words.find((word) => this.plain(word).startsWith(typing));
    return this.list.map(starts).filter(Boolean).slice(0, most);
  }

  /** The text with the word you were typing written out. */
  finish(text, word) {
    const [before, typing] = this.#typing(text);
    return `${before}${before && ' '}${typing.startsWith('!') ? '!' : ''}${word}`;
  }

  /** What's before the word you're typing, up to a sign, and that word. */
  #typing(text) {
    const all = apart(text);
    const at = Math.max(...SIGNS.map((sign) => all.lastIndexOf(sign))) + 1;
    return [all.slice(0, at), all.slice(at).trim()];
  }
}

/**
 * What a search can ask about a species: how well you know it, and whether it's out.
 * @param {object} entry
 * @param {{collection:import('./collection.js').Collection, ctx:object, threatened:(id:string) => boolean}} d
 *   ctx: the world now; threatened: it's doing badly (data/collection/search.js THREATENED)
 */
export function aboutSpecies(entry, { collection, ctx, threatened }) {
  const { id } = entry;
  const looks = Object.values(collection.looks(id));
  const known = collection.knows(id);
  return {
    known,
    met: collection.has(id),
    looks: collection.looksOf(id),
    perfect: looks.some(({ perfect, photo }) => perfect || photo?.tier === 'perfect'),
    ease: !!collection.record(id)?.atEase,
    threatened: known && threatened(id), // how it's doing is on its page, once you know it
    now: outNow(entry, ctx),
    seasons: homeHere(entry, ctx.regions)?.seasons ?? entry.seasons,
  };
}

/** Does a species have what a word means? filter → (entry, about, id). */
export const HAS = {
  group: (e, about, id) => e.group === id,
  rarity: (e, about, id) => String(e.rarity) === id,
  known: (e, about, id) => ({ met: about.met, seen: about.known && !about.met, unknown: !about.known })[id],
  shot: (e, about, id) => about[id],
  look: (e, about, id) => about.looks.includes(id === 'shiny' ? SHINY : id),
  now: (e, about) => about.now,
  time: (e, about, id) => e.time.includes(id),
  season: (e, about, id) => about.seasons.includes(id),
  biome: (e, about, id) => e.biomes.includes(id),
  role: (e, about, id) => e.role === id,
  status: (e, about, id) => about[id],
  approach: (e, about, id) => e.approach === id,
};

/**
 * The species of a list that fit a text. Nothing? Then the word you're still typing is read as the one it begins: "mush" finds what
 * "mushrooms" does, so the list isn't empty until you've typed all of it. And a word that means something may be a name after all:
 * with no golden one on your film, "golden" finds the golden eagle.
 * @param {(e:object) => object} about  aboutSpecies() of one
 */
export function searchSpecies(entries, text, words, about) {
  const found = fitting(entries, text, words, about);
  if (found.length) return found;
  const [word] = words.suggest(text, 1);
  if (word) return fitting(entries, words.finish(text, word), words, about);
  return words.find(text) ? fitting(entries, text, words, about, true) : found;
}

/** @param {boolean} [names]  a word that means something may be part of a name as well, also when it's alone */
function fitting(entries, text, words, about, names = false) {
  const all = words.parse(text).map((some) => some.map(({ not, plain }) => ({ not, parts: words.parts(plain) })));
  if (!all.length) return entries;
  return entries.filter((e) => {
    const it = about(e);
    const name = it.known ? words.plain(`${e.name} ${e.sci}`).split(' ') : [];
    const means = (part) => {
      const word = words.known.get(part);
      return !!word && !!HAS[word.filter](e, it, word.id);
    };
    // Alone, a word that means something means only that: "common" isn't every common frog and toad. In "night heron" it can be either.
    const fits = (parts) => (!names && parts.length === 1 && words.known.has(parts[0]) ? means(parts[0]) : parts.every((part) => means(part) || name.some((n) => n.startsWith(part))));
    return all.every((some) => some.some(({ not, parts }) => fits(parts) !== not));
  });
}

/** The filters that mean something for a list, by title, each with the words that would leave something of it: [{title, folded, words}]. */
export function filtersFor(entries, filters, about) {
  const all = entries.map((e) => [e, about(e)]);
  const parts = [];
  for (const { id, title, folded = false, words } of filters) {
    if (title) parts.push({ title, folded, words: [] });
    parts.at(-1).words.push(...Object.keys(words).filter((w) => all.some(([e, it]) => HAS[id](e, it, w))).map((w) => words[w][0]));
  }
  return parts.filter((part) => part.words.length);
}

/** Your film in another order (data/collection/search.js ORDERS). entries: the newest first */
export function inOrder(entries, order, words) {
  if (order === 'newest') return entries;
  const names = new Map(entries.map((e) => [e, words.plain(e.name)]));
  const byName = (a, b) => code(names.get(a), names.get(b)) || code(a.id, b.id);
  return [...entries].sort(order === 'name' ? byName : (a, b) => b.rarity - a.rarity || byName(a, b));
}

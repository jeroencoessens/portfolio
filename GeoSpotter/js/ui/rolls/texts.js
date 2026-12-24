// What's said while you open a lost roll of film (roll-view.js).

import { esc } from '../format.js';

export const NEWS = { species: 'New species', look: 'New look', better: 'Finer print', spare: 'Spare print' };

/** A fact about a species that doesn't give its name away: what you guess by, while it's still a negative. */
export function clueOf(entry, info = {}) {
  const name = entry.name.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
  const facts = [...(info.facts || []), entry.fact].filter((f) => f && !name.some((w) => f.toLowerCase().includes(w)));
  const [clue] = facts.sort((a, b) => a.length - b.length);
  return clue || (info.food ? `It lives on ${info.food[0].toLowerCase()}${info.food.slice(1)}.` : 'Who could this be?');
}

/** A whole roll in a few words: "2 new species, 1 new look, 2 spares". */
export function summary(frames) {
  const n = (news) => frames.filter((f) => f.news === news).length;
  if (n('species') === frames.length) return 'Every one of them is new to you!';
  const some = (count, one, more = `${one}s`) => count && `${count} ${count === 1 ? one : more}`;
  return [some(n('species'), 'new species', 'new species'), some(n('look'), 'new look'), some(n('better'), 'finer print'), some(n('spare'), 'spare')].filter(Boolean).join(', ');
}

/** What can be on a roll from a place. species, strangers: how many, and how many of them you don't know yet. */
export const aboutPlace = ({ species, strangers }) => `${species} species can be on it, ${strangers === species ? 'all' : strangers || 'none'} of them new to you.`;

/**
 * What can be on a roll.
 * @param {{name:string}} place
 * @param {number[]} odds  share of each finish (core/rolls.js rollOdds)
 * @param {{ROLLS:object, RARITY:object}} cfg
 */
export function oddsHtml(place, odds, { ROLLS, RARITY }) {
  const share = (v) => `${v && v < 0.095 ? (v * 100).toFixed(1) : Math.round(v * 100)} %`;
  const by = Object.fromEntries(Object.entries(ROLLS.FINISH_OF).map(([rarity, finish]) => [finish, `${RARITY[rarity]} species`]));
  const rows = ROLLS.FINISHES.map((f, i) => `<tr><td><b>${esc(f.name)}</b><small>${esc(by[i] || 'Every shiny, whatever the species')}</small></td><td>${share(odds[i])}</td></tr>`);
  return `
    <h2>${esc(place.name)}</h2>
    <p>Always ${ROLLS.FRAMES} different species, and something new to you as long as there is. The rarer the species, the rarer the film. Of all frames from here:</p>
    <table>${rows.join('')}</table>
    <p>1 in ${Math.round(1 / ROLLS.STEP_UP)} came out one film better, and 1 in ${Math.round(1 / ROLLS.SHINY_CHANCE)} is a shiny. What doesn’t live around here comes up ${ROLLS.FAR_AWAY} times as often.</p>
    <p>You find rolls on your walks, or trade pollen for them: never money, and they don’t expire.</p>
    <form method="dialog"><button type="submit" class="btn-game">Got it</button></form>`;
}

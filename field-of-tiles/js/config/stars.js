/**
 * The stars of a region, which you can earn in any order. `id` is a rule in js/sim/stars.js, where {n} comes from.
 * `goal` says what it takes, `done` what you did.
 */
export const STARS = [
  { id: 'farms', icon: 'liberate', goal: 'Free {n} tiles', done: '{n} tiles are free' },
  { id: 'photos', icon: 'photo', goal: 'Photograph {n} kinds of animals', done: 'You met {n} kinds of animals' },
  { id: 'law', icon: 'VOTES', goal: 'Pass a law', done: 'The first law is here' },
  { id: 'wild', icon: 'leaf', goal: 'Grow {n} wild places side by side', done: '{n} wild places grew together' },
  { id: 'all', icon: 'globe', goal: 'Free every red tile', done: 'Every tile is free' },
];

/** Regions with all of them. The others have the first ones. */
export const COMPLETE = ['europe'];
export const FIRST = 2;

/** What you can build after each star, wherever you earn it. Everything else is there from the start. */
export const OPENS = ['SANCTUARY', 'TOWNSHIP', 'RESERVE', 'NEW_TECH'];

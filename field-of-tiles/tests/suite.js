/** Checks the rules, also against the numbers of the shipped Unity project. Run it with run.mjs or index.html. */
import { tests as buildings } from './rules/buildings.js';
import { tests as days } from './rules/days.js';
import { tests as farms } from './rules/farms.js';
import { tests as levels } from './rules/levels.js';
import { tests as nature } from './rules/nature.js';
import { tests as partners } from './rules/partners.js';
import { tests as people } from './rules/people.js';
import { tests as planet } from './rules/planet.js';
import { tests as regions } from './rules/regions.js';
import { tests as saves } from './rules/saves.js';
import { tests as texts } from './rules/texts.js';
import { tests as walking } from './rules/walking.js';

const TOPICS = {
  planet, farms, partners, buildings, nature, people, regions, days, levels, walking, texts, saves,
};

/** @returns {{name:string, error:string|null, ms:number}[]} */
export function runAll() {
  return Object.entries(TOPICS).flatMap(([topic, tests]) => tests.map(([name, check]) => {
    const start = performance.now();
    let error = null;
    try {
      check();
    } catch (e) {
      error = e.message + (e.name === 'Error' ? '' : `\n${e.stack}`);
    }
    return { name: `${topic}: ${name}`, error, ms: performance.now() - start };
  }));
}

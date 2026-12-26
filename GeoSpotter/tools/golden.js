// Golden outputs: the rules of js/core/ asked questions whose answers we keep (tools/golden/<part>.json). A refactor or a port (C#) must
// give exactly the same. tools/check.py compares (or tools/golden.html, in a browser).
//
// The questions are in tools/golden/<part>.js, one file for each part of the game:
//   • tables   a rule and what it's asked: 'photo.shotTier': { ask, rows: [[0.05, 0.15, false], …] }. Mostly borders: what happens
//              exactly at, just before and just after the point where the answer changes.
//   • stories  the classes that remember something, step by step. A step is [method or property, …what it's given], or
//              {do: […], times, every}: the same step again, `every` ms later each time.
//   • classes  for the stories: how one is made, its events, and what to do for a step that needs what can't be written down
// …and a made-up tile of the map, in tools/golden/tile.js.
//
// In the saved file they stand with their answers: [[question, answer], …], and [name, given, gave, {events, saves, times, every}] (the
// last part only when there's something in it). So a port reads the questions from there, and a row or a step added here is checked there
// without any work, as long as it knows the rule, the class, its methods and events by name. A name it doesn't know makes its test fail.
//
// To be the same on every machine and in every language, what's asked is plain JSON: a species is its id, a map a list of rectangles,
// luck a list of numbers, a time ms. tools/mutate.py shows which changes to a rule nobody would notice.

import { CATALOG_VERSION } from '../js/data/wildlife/catalog.js';
import * as base from './golden/base.js';
import * as care from './golden/care.js';
import * as collection from './golden/collection.js';
import * as film from './golden/film.js';
import { canonical, take } from './golden/kit.js';
import * as map from './golden/map.js';
import * as photo from './golden/photo.js';
import * as places from './golden/places.js';
import * as progress from './golden/progress.js';
import { tile } from './golden/tile.js';
import * as walking from './golden/walking.js';
import * as wildlife from './golden/wildlife.js';
import * as world from './golden/world.js';

const PARTS = { base, world, map, wildlife, places, photo, care, walking, film, progress, collection };

/** A question is rounded before it's asked, so a port that reads it from the file asks the same. */
const answers = (tables) => Object.fromEntries(Object.entries(tables).map(([name, { ask, rows }]) => [name, rows.map(canonical).map((question) => [question, ask(...question)])]));

/** What an event says, in what can be written down: a place by its id, a patient by its uid. */
const said = ({ poi, patient, ...rest }) => ({ ...rest, ...(poi !== undefined && { poi: poi?.id ?? null }), ...(patient && { patient: patient.uid }) });

/** A story with what each step gave, which events it set off, how often it saved, and what the save looked like in the end. */
function told({ of, save = null, steps }, classes) {
  const kind = classes[of];
  let saved = null;
  let saves = 0;
  let events = [];
  const store = { load: () => canonical(save), save: (data) => { saves++; saved = canonical(data); } };
  let it;
  const step = ([name, ...given]) => {
    if (name !== 'new') return kind[name] ? kind[name](it, ...given) : take(it, name, ...given);
    it = kind.new(store, ...given);
    for (const heard of kind.events || []) {
      const [type, part] = heard.split('.').reverse(); // 'care.recovered': an event of what it has as `care`
      (part ? it[part] : it).on(type, (e) => events.push(type === 'changed' ? [type] : [type, said(e)]));
    }
    return null;
  };
  const rows = (steps[0][0] === 'new' ? steps : [['new'], ...steps]).map((row) => {
    const { do: [name, ...given], times = 1, every } = canonical(Array.isArray(row) ? { do: row } : row);
    events = [];
    saves = 0;
    let gave;
    for (let i = 0; i < times; i++) gave = step([name, ...(every ? [...given.slice(0, -1), given.at(-1) + i * every] : given)]);
    const more = { ...(events.length && { events }), ...(saves && { saves }), ...(times > 1 && { times }), ...(every && { every }) };
    return canonical([name, given, gave ?? null, ...(Object.keys(more).length ? [more] : [])]); // as it is now: the next step may change it
  });
  return { of, save, steps: rows, saved };
}

/** Every answer, by part. */
export function runGolden() {
  const outputs = { tile: tile() };
  for (const [name, { tables, classes, stories }] of Object.entries(PARTS)) {
    outputs[name] = { ...(tables && { tables: answers(tables) }), ...(stories && { stories: Object.fromEntries(stories.map((s) => [s.title, told(s, classes)])) }) };
  }
  return Object.fromEntries(Object.entries(outputs).map(([name, output]) => [name, canonical({ catalogVersion: CATALOG_VERSION, output })]));
}

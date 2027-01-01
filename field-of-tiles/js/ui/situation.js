/** What you can do right here, right now, and the line above the buttons. It reads the game and changes nothing. */
import { ACTIONS } from '../config/content.js';
import { levelOf } from '../config/levels.js';
import { MOMENTS } from '../config/photos.js';
import { STATE } from '../sim/states.js';

const SEEN = 14; // steps from which you can photograph an animal that shows up
const MEET = 5; // steps from which you can photograph one in a wild place
/** Where no Partner helps you, finding one is all you can do. */
const BUILD = { icon: 'build', label: 'Build' }, FIND = { icon: 'partner', label: 'Find a Partner' };

/** What an animal does. With the sign of a film roll it asks for exactly this, and quiet when that is still to come. */
function shot({ rolls }, area, { id }, moment) {
  const wanted = rolls.wanted(area, id);
  return {
    label: rolls.on ? MOMENTS[moment].name : 'Photograph', icon: wanted === moment ? 'film' : 'photo', key: 'P',
    tone: wanted && wanted !== moment ? 'early' : 'gold',
  };
}

/**
 * The most important first. The first one with a tone gets that colour and the main key.
 * @typedef {{id:string, label:string, icon:string, tone?:string, key?:string, note?:string,
 *   cost?:object, part?:number, disabled?:boolean}} Button part = how much of the cost you have, 0 to 1
 * @returns {Button[]}
 */
function possible(game, walker, goal) {
  const { days, econ: { liberation }, guardians, sphere, talks, wild, wildlife } = game, { subject } = wildlife;
  const here = walker.tile;
  const walking = !walker.flying;
  const ready = game.readyNear(), now = game.payable();
  const cost = goal ? 0 : liberation.pityCost * now.length;
  const short = !game.canLiberate(now);
  const act = !goal && ready.length > 0 && (short || liberation.activismPerTile) &&
    ACTIONS.some((a) => days.canAct(a.id));
  const animal = subject && sphere.steps(here, subject.tile) < SEEN;
  const who = walking && !animal && talks.near(here); // the animal is about to leave
  const guest = walking && !animal && wild.waiting(here, MEET);
  const site = walking && game.isSite(here) && (!goal || goal.button === 'build');
  return [
    animal && {
      id: 'photo', note: `${Math.ceil(subject.left)} s`,
      ...shot(game, wildlife.regions.get(subject.region), subject.species, subject.moment),
    },
    walking && guardians.readyAt(here) && { id: 'guardian', icon: 'gift', label: 'Accept reward', tone: 'gold' },
    ready.length > 0 && {
      id: 'liberate', icon: 'liberate', label: now.length > 1 ? `Liberate ${now.length}` : 'Liberate', tone: 'ready',
      cost: cost > 0 && { type: 'PITY', n: -cost },
      part: game.resources.PITY / cost,
      disabled: short,
    },
    who && !who.done && { id: 'talk', icon: 'talk', label: 'Talk', tone: 'gold', key: 'G' },
    guest && { id: 'meet', ...shot(game, wildlife.regionOf(guest.tile), guest.guest, wild.moment(guest)) },
    site && { id: 'build', tone: 'go', key: 'B', ...(game.reach[here] ? BUILD : FIND) },
    act && { id: 'board', icon: 'act', label: 'Take action', key: 'T' },
    who && who.done && { id: 'talk', icon: 'talk', label: 'Talk again', key: 'G' },
  ].filter(Boolean);
}

/**
 * @returns {{text?:string, done?:number, total?:number, gain?:object, blocked?:boolean}|null}
 */
function statusLine(game, walker) {
  const { econ, levels, powers, state } = game;
  const insight = (tiles) => (econ.pity.whileAutoWalking || !walker.auto) &&
    { type: 'PITY', n: tiles.reduce((sum, t) => sum + game.insightAt(t), 0) };
  if (walker.flying) return null;

  const farms = game.listening();
  if (farms.length) {
    const gain = (t) =>
      ((game.isHub(t) ? econ.hub : econ.farm).signupsPerHit + powers.SIGNUPS) * game.laws.support(t);
    return {
      done: econ.farm.hits - game.hitsLeft(farms[0]),
      total: econ.farm.hits,
      gain: { type: 'SIGNUPS', n: Math.round(farms.reduce((sum, t) => sum + gain(t), 0)) },
    };
  }
  const blocked = game.touched((t) => state[t] === STATE.FARMED);
  if (!blocked.length) return null;
  const hub = levels.has('missions') ? 'Needs an Advisor' : `Level ${levelOf('missions')}`;
  return {
    blocked: true,
    text: game.reach[blocked[0]] ? hub : 'No Partner here yet',
    gain: insight(blocked),
  };
}

/** @returns {{buttons:(Button & {main:boolean, pulse:boolean})[], status:object|null}} */
export function situation(game, walker) {
  const goal = game.tutorial.goal(), { button } = goal ?? game.guide.goal ?? {};
  const list = possible(game, walker, goal);
  const important = list.filter((b) => b.tone);
  const main = important.find((b) => !b.disabled) ?? important[0];
  return {
    buttons: list.map((b) => ({ ...b, main: b === main, pulse: button === b.id })),
    status: statusLine(game, walker),
  };
}

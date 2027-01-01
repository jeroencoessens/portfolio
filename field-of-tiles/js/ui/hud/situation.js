/** What you can do right here, right now, and the line above the buttons. It reads the game and changes nothing. */
import { ACTIONS } from '../../config/activism.js';
import { levelOf } from '../../config/levels.js';
import { STATE } from '../../sim/planet/states.js';

const SEEN = 14; // steps from which you can photograph an animal that shows up
const MEET = 5; // steps from which you can photograph one in a wild place
/** Where no Partner helps you, finding one is all you can do. */
const BUILD = { icon: 'build', label: 'Build' }, FIND = { icon: 'partner', label: 'Find a Partner' };
const SHOT = { icon: 'photo', label: 'Photograph', tone: 'gold', key: 'P' };

/** Something you did in real life frees the land too, also without insight. It shows the rarest that it brings. */
function otherWay(game, goal) {
  const { activism, levels } = game;
  const action = !goal && game.farms.readyNear().length > 0 && ACTIONS.find(({ id }) => activism.can(id));
  if (!action) return null;
  const [[type, n] = []] = Object.entries(levels.known(activism.reward([action.id])));
  return { id: 'activism', icon: 'act', label: 'Activism', tone: 'inverse', key: 'T', change: type && { type, n } };
}

/**
 * The most important first. The first one with a tone gets that colour and the main key.
 * @typedef {{id:string, label:string, icon:string, tone?:string, key?:string, note?:string,
 *   change?:{type:string, n:number}, part?:number, disabled?:boolean}} Button
 *   change = its price or its reward, part = how much of the price you have, 0 to 1
 * @returns {Button[]}
 */
function possible(game, walker, goal) {
  const { econ: { liberation }, guardians, sphere, talks, wild, wildlife } = game, { subject } = wildlife;
  const here = walker.tile;
  const walking = !walker.flying;
  const ready = game.farms.readyNear(), now = game.farms.payable();
  const cost = goal ? 0 : liberation.pityCost * now.length;
  const animal = subject && sphere.steps(here, subject.tile) < SEEN;
  const who = walking && !animal && talks.near(here); // the animal is about to leave
  const guest = walking && !animal && wild.waiting(here, MEET);
  const site = walking && game.buildings.isSite(here) && (!goal || goal.button === 'build');
  return [
    animal && { id: 'photo', note: `${Math.ceil(subject.left)} s`, ...SHOT },
    walking && guardians.readyAt(here) && { id: 'guardian', icon: 'gift', label: 'Accept reward', tone: 'gold' },
    ready.length > 0 && {
      id: 'liberate', icon: 'liberate', label: now.length > 1 ? `Liberate ${now.length}` : 'Liberate', tone: 'ready',
      change: cost > 0 && { type: 'PITY', n: -cost },
      part: game.resources.PITY / cost,
      disabled: !game.farms.canLiberate(now),
    },
    who && !who.done && { id: 'talk', icon: 'talk', label: 'Talk', tone: 'gold', key: 'G' },
    guest && { id: 'meet', ...SHOT },
    site && { id: 'build', tone: 'go', key: 'B', ...(game.reach[here] ? BUILD : FIND) },
    who && who.done && { id: 'talk', icon: 'talk', label: 'Talk again', key: 'G' },
  ].filter(Boolean);
}

/**
 * @returns {{text?:string, done?:number, total?:number, gain?:object, blocked?:boolean}|null}
 */
function statusLine(game, walker) {
  const { econ, levels, state } = game;
  const insight = (tiles) => (econ.pity.whileAutoWalking || !walker.auto) &&
    { type: 'PITY', n: tiles.reduce((sum, t) => sum + game.touch.insightAt(t), 0) };
  if (walker.flying) return null;

  const farms = game.farms.listening();
  if (farms.length) {
    const gain = (t) =>
      ((game.isHub(t) ? econ.hub : econ.farm).signupsPerHit + game.partners.powerAt(t).SIGNUPS) * game.laws.support(t);
    return {
      done: econ.farm.hits - game.farms.hitsLeft(farms[0]),
      total: econ.farm.hits,
      gain: { type: 'SIGNUPS', n: Math.round(farms.reduce((sum, t) => sum + gain(t), 0)) },
    };
  }
  const blocked = game.touch.find((t) => state[t] === STATE.FARMED);
  if (!blocked.length) return null;
  const hub = levels.has('missions') ? 'Needs an Advisor' : `Level ${levelOf('missions')}`;
  return {
    blocked: true,
    text: game.reach[blocked[0]] ? hub : 'No Partner here yet',
    gain: insight(blocked),
  };
}

/** @returns {{buttons:(Button & {main:boolean, pulse:boolean})[], other:Button|null, status:object|null}} */
export function situation(game, walker) {
  const goal = game.tutorial.goal(), { button } = goal ?? game.guide.goal ?? {};
  const list = possible(game, walker, goal);
  const important = list.filter((b) => b.tone);
  const main = important.find((b) => !b.disabled) ?? important[0];
  return {
    buttons: list.map((b) => ({ ...b, main: b === main, pulse: button === b.id })),
    other: otherWay(game, goal),
    status: statusLine(game, walker),
  };
}

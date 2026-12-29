/** What you can do right here, right now, and the line above the buttons. It reads the game and changes nothing. */
import { duration } from './format.js';
import { BUILDINGS, RESOURCES } from '../config/content.js';
import { STATE } from '../sim/states.js';

const SEEN = 14; // steps from which you can photograph an animal that shows up
const MEET = 5; // steps from which you can photograph one in a wild place

/**
 * The most important first. The first one with a tone gets that colour and the main key.
 * @typedef {{id:string, label:string, icon:string, tone?:string, key?:string, note?:string,
 *   cost?:object, disabled?:boolean}} Button
 * @returns {Button[]}
 */
function possible(game, walker, goal) {
  const { econ: { liberation }, guardians, sphere, talks, wild, wildlife: { subject } } = game;
  const here = walker.tile;
  const walking = !walker.flying;
  const ready = game.readyNear(), now = game.payable();
  const cost = goal ? 0 : liberation.pityCost * now.length;
  const animal = subject && sphere.steps(here, subject.tile) < SEEN;
  const who = walking && !animal && talks.near(here); // the animal is about to leave
  const site = walking && game.isSite(here) && (!goal || goal.button === 'build');
  return [
    animal && {
      id: 'photo', icon: 'photo', label: 'Photograph', tone: 'gold', key: 'P',
      note: `${Math.ceil(subject.left)} s`,
    },
    walking && guardians.readyAt(here) && { id: 'guardian', icon: 'gift', label: 'Accept reward', tone: 'gold' },
    ready.length > 0 && {
      id: 'liberate', icon: 'liberate', label: now.length > 1 ? `Liberate ${now.length}` : 'Liberate', tone: 'ready',
      cost: cost > 0 && { type: 'PITY', n: -cost },
      disabled: !game.canLiberate(now),
    },
    who && !who.done && { id: 'talk', icon: 'talk', label: 'Talk', tone: 'gold', key: 'G' },
    walking && !animal && wild.waiting(here, MEET) &&
      { id: 'meet', icon: 'photo', label: 'Photograph', tone: 'gold', key: 'P' },
    site && { id: 'build', icon: 'build', label: 'Build', tone: 'go', key: 'B' },
    ready.length > 0 && !goal && { id: 'board', icon: 'VOTES', label: 'Take action', key: 'T' },
    who && who.done && { id: 'talk', icon: 'talk', label: 'Talk again', key: 'G' },
  ].filter(Boolean);
}

/**
 * @returns {{id:string, text:string, value?:number, total?:number, steps?:boolean, gain?:object,
 *   blocked?:boolean, partner?:number}|null}
 */
function statusLine(game, walker, goal) {
  const { econ, powers, resources, state, wild } = game;
  const here = walker.tile;
  const insight = (tiles) => (econ.pity.whileAutoWalking || !walker.auto) &&
    { type: 'PITY', n: tiles.reduce((sum, t) => sum + game.insightAt(t), 0) };
  if (walker.flying) return { text: 'Flying. Land to help tiles.' };

  const farms = game.workingOn();
  if (farms.length) {
    const { hits } = econ.farm;
    const gains = farms.map((t) => (game.isHub(t) ? econ.hub : econ.farm).signupsPerHit + powers.SIGNUPS);
    return {
      text: farms.length > 1 ? `Gathering on ${farms.length} farms` : 'Gathering support',
      value: hits - game.hitsLeft(farms[0]),
      total: hits,
      steps: hits <= 12,
      gain: { type: 'SIGNUPS', n: gains.reduce((a, b) => a + b) },
    };
  }
  if (game.readyNear().length && !game.canLiberate(game.payable())) {
    return { blocked: true, text: `Freeing takes ${econ.liberation.pityCost} ${RESOURCES.PITY.name.toLowerCase()}` };
  }
  const blocked = game.touched((t) => state[t] === STATE.FARMED);
  if (blocked.length) {
    return {
      blocked: true,
      text: game.reach[blocked[0]] ? 'Industrial hub: needs an Advisor' : 'Outside your influence',
      gain: insight(blocked),
    };
  }
  const partner = game.partnerNear();
  if (partner && (!goal || goal.id === 'invest')) {
    const total = game.levelCost(partner.reach);
    return {
      partner: partner.tile,
      text: resources[partner.resource] < 1 ? 'Bring more support to grow' : `Growing to level ${partner.reach + 1}`,
      value: total - partner.left,
      total,
      gain: { type: partner.resource, n: -partner.left },
    };
  }
  const place = wild.places.get(here), building = BUILDINGS[game.styleAt(here)];
  if (place && !place.guest) {
    return { text: `${building.name}: ${duration(wild.left(place))} to go`, value: wild.progress(here), total: 1 };
  }
  if (!building || partner) return null;
  return { text: `${building.name}: a peaceful place`, gain: insight([here]) };
}

/** @returns {{buttons:(Button & {main:boolean, pulse:boolean})[], status:object|null}} */
export function situation(game, walker) {
  const goal = game.tutorial.goal();
  const list = possible(game, walker, goal);
  const main = list.find((b) => b.tone && !b.disabled);
  return {
    buttons: list.map((b) => ({ ...b, main: b === main, pulse: goal?.button === b.id })),
    status: statusLine(game, walker, goal),
  };
}

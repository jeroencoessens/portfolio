/**
 * What can the player do right here, right now? One place that decides which
 * buttons and which status line the HUD shows. Reads the game, changes nothing.
 */
import { BUILDINGS, RESOURCES } from '../config/content.js';
import { STATE } from '../sim/states.js';
import { duration } from './dom.js';

const MEET = 5; // steps from which you can photograph an animal in a wild place

/**
 * @param {import('../sim/game.js').Game} game
 * @param {import('../sim/walker.js').Walker} walker
 * @returns {{buttons:{id:string,label:string,icon:string,tone:string,key:string,note?:string,cost?:object,disabled?:boolean,pulse?:boolean}[], status:object|null}}
 */
export function situation(game, walker) {
  const { econ } = game;
  const here = walker.tile;
  const goal = game.tutorial.goal();
  const buttons = [];

  const subject = game.wildlife.subject;
  if (subject && game.sphere.angleBetween(here, subject.tile) < game.sphere.spacing * 14) {
    buttons.push({ id: 'photo', label: 'Photograph', icon: 'photo', tone: 'light', key: 'P', note: `${Math.ceil(subject.left)} s` });
  } else if (!walker.flying && game.wild.waiting(here, MEET)) buttons.push({ id: 'meet', label: 'Photograph', icon: 'photo', tone: 'light', key: 'P', pulse: true });
  const guardian = walker.flying ? null : game.guardians.readyAt(here);
  if (guardian) buttons.push({ id: 'guardian', label: 'Accept reward', icon: 'gift', tone: 'gold', key: 'E', pulse: true });

  const ready = game.readyNear();
  if (ready.length) {
    const now = game.payable();
    const cost = goal ? 0 : econ.liberation.pityCost * now.length;
    buttons.push({
      id: 'liberate', label: now.length > 1 ? `Liberate ${now.length}` : 'Liberate', icon: 'liberate', tone: 'ready', key: 'E',
      cost: cost ? { type: 'PITY', n: -cost } : null, disabled: !game.canLiberate(now), pulse: goal?.button === 'liberate',
    });
    if (!goal) buttons.push({ id: 'board', label: 'Take action', icon: 'VOTES', tone: 'gold', key: 'T', cost: { type: 'VOTES', n: econ.liberation.activismVotes * ready.length } });
  }
  if (!walker.flying && game.isSite(here) && (!goal || goal.button === 'build')) {
    buttons.push({ id: 'build', label: 'Build', icon: 'build', tone: 'go', key: ready.length || guardian ? 'B' : 'E', pulse: goal?.button === 'build' });
  }
  const hurry = buttons.some((b) => b.id === 'photo'); // an animal that is about to leave goes first
  const who = walker.flying || hurry ? null : game.talks.near(here);
  if (who?.done) buttons.push({ id: 'talk', label: 'Talk again', icon: 'talk', tone: 'light', key: 'G' });
  else if (who) buttons.unshift({ id: 'talk', label: 'Talk', icon: 'talk', tone: 'light', key: buttons.some((b) => b.key === 'E') ? 'G' : 'E', pulse: true });
  return { buttons, status: statusLine(game, walker, goal) };
}

function statusLine(game, walker, goal) {
  const { econ } = game;
  const here = walker.tile;
  if (walker.flying) return { id: 'fly', text: 'Flying. Land to help tiles.' };
  const farms = game.workingOn();
  if (farms.length) {
    const { hits } = econ.farm;
    const n = farms.reduce((sum, t) => sum + (game.isHub(t) ? econ.hub : econ.farm).signupsPerHit + game.powers.SIGNUPS, 0);
    return {
      id: 'gather', text: farms.length > 1 ? `Gathering on ${farms.length} farms` : 'Gathering support',
      value: hits - game.hitsLeft(farms[0]), total: hits, steps: hits <= 12, gain: { type: 'SIGNUPS', n },
    };
  }
  if (game.readyNear().length && !game.canLiberate(game.payable())) return { id: 'short', blocked: true, text: `Freeing takes ${econ.liberation.pityCost} ${RESOURCES.PITY.name.toLowerCase()}` };
  const blocked = game.touched((t) => game.state[t] === STATE.FARMED);
  if (blocked.length) {
    return {
      id: 'blocked', blocked: true, text: game.reach[blocked[0]] ? 'Industrial hub: needs an Advisor' : 'Outside your influence',
      gain: { type: 'PITY', n: econ.pity.perTick * blocked.length },
    };
  }
  const partner = game.partnerNear();
  if (partner && (!goal || goal.id === 'invest')) {
    const total = game.levelCost(partner.reach);
    const empty = game.resources[partner.resource] < 1;
    return {
      id: `invest${partner.tile}`, partner: partner.tile, text: empty ? 'Bring more support to grow' : `Growing to level ${partner.reach + 1}`,
      value: total - partner.left, total, gain: { type: partner.resource, n: -partner.left },
    };
  }
  const type = game.typeAt(here);
  const place = game.wild.places.get(here);
  if (place && !place.guest) return { id: `wild${here}`, text: `${BUILDINGS[type].name}: ${duration(game.wild.left(place))} to go`, value: game.wild.progress(here), total: 1 };
  if (type && !partner) return { id: `peace${type}`, text: `${BUILDINGS[type].name}: a peaceful place`, gain: { type: 'PITY', n: econ.pity.perTick } };
  return null;
}

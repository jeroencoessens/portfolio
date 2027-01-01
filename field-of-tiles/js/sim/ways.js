/** How you get each resource and what it is for, with the numbers of now. The names are in config/resources.js. */
import { ACTIONS } from '../config/activism.js';
import { BUILDINGS, STYLES } from '../config/buildings.js';
import { WAYS } from '../config/resources.js';
import { UNLOCKS } from '../config/levels.js';

/** What something you did in real life brings, without what only the first one of a day brings. */
const action = ({ activism }, type) => activism.reward([ACTIONS[0].id])[type];

/** Reason -> what it brings at once. 0 when these rules do not have it, nothing when it differs. */
const GAINS = {
  SIGNUPS: ({ econ, farms, income, partners }) => ({
    gather: farms.perStep(partners.top), goal: income.worth(econ.daily.goalSteps),
  }),
  PITY: (game) => {
    const { daily, pity, rolls, talks } = game.econ;
    return {
      talk: talks.pity, visit: daily.visitPity, goal: daily.goalPity, learn: pity.perTick,
      roll: rolls.every ? rolls.pity : 0, action: action(game, 'PITY'),
    };
  },
  VOTES: (game) => {
    const { liberation: { votes }, missions, partner } = game.econ, best = game.partners.power(game.partners.top);
    return {
      levelup: partner.votes * best.SIGNUPS, mission: game.missions.reward(missions).VOTES,
      liberate: votes + best.VOTES, action: action(game, 'VOTES'),
    };
  },
  CREDITS: ({ econ: { activism, daily, levels, missions, stars } }) => ({
    mission: missions.credits, star: stars.on ? stars.credits : 0, goal: daily.goalCredits, action: activism.credits,
    levelup: 1, level: levels.on ? levels.credits : 0,
  }),
};

/** Reason -> what has to be open for it, see config/levels.js. */
const NEEDS = {
  talk: 'people', visit: 'today', goal: 'today', wild: 'wild', improve: 'better', walk: 'walk', law: 'laws',
  look: 'looks', mission: 'missions', star: 'stars', level: UNLOCKS.at(-1).id, roll: 'rolls',
};

/**
 * A building pays again and again.
 * @typedef {{name:string, building?:string, icon?:string, reason?:string, n?:number}} Way
 */

/** @param {string} type a key of RESOURCES @returns {{from:Way[], to:Way[]}} */
export function ways(game, type) {
  const { econ: { income, looks, workshop }, levels } = game, { from, to } = WAYS[type];
  const known = ([, , reason, needs = NEEDS[reason]]) => levels.has(needs);
  const earnings = game.income.byType(), gains = GAINS[type](game);
  const off = { look: !looks.on, improve: workshop.levels < 2 };
  const buildings = Object.keys(STYLES).filter((id) => income[id]?.resource === type && levels.has(id));
  const moments = from.filter(known).filter(([, , reason]) => gains[reason] !== 0);
  return {
    from: [
      ...buildings.map((building) => ({
        building, name: BUILDINGS[building].name, n: Math.floor((earnings[building] ?? 0) * income.interval + 1e-9),
      })),
      ...moments.map(([icon, name, reason]) => ({ icon, name, reason, n: gains[reason] })),
    ],
    to: to.filter(known).filter(([, , reason]) => !off[reason]).map(([icon, name, reason]) => ({ icon, name, reason })),
  };
}

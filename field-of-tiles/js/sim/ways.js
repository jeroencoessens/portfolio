/** How you get each resource and what it is for, with the numbers of this moment. The names are in content.js. */
import { BUILDINGS, STYLES, WAYS } from '../config/content.js';

/** Reason -> what it brings at once. 0 when these rules do not have it, nothing when it differs. */
const GAINS = {
  SIGNUPS: (game) => ({ gather: game.worth(1), goal: game.worth(game.econ.daily.goalSteps) }),
  PITY: ({ econ: { daily, pity, rolls, talks } }) => ({
    talk: talks.pity, visit: daily.visitPity, goal: daily.goalPity, learn: pity.perTick,
    roll: rolls.every ? rolls.pity : 0,
  }),
  VOTES: (game) => {
    const { liberation: { activismSteps, activismVotes, votes }, missions } = game.econ;
    return {
      levelup: game.powers.SIGNUPS, mission: game.missions.reward(missions).VOTES, liberate: votes + game.powers.VOTES,
      action: Math.max(activismVotes, game.worth(activismSteps)),
    };
  },
  CREDITS: ({ econ: { daily, levels, liberation, missions, rolls, stars } }) => ({
    mission: missions.credits, star: stars.on ? stars.credits : 0, goal: daily.goalCredits, meal: daily.mealCredits,
    action: liberation.activismCredits, levelup: 1, level: levels.on ? levels.credits : 0,
    roll: rolls.every ? rolls.credits : 0,
  }),
};

/** Reason -> what has to be open for it, see config/levels.js. */
const NEEDS = {
  talk: 'people', visit: 'today', goal: 'today', wild: 'wild', improve: 'better', walk: 'walk', law: 'laws',
  look: 'looks', mission: 'missions', star: 'stars', meal: 'real', action: 'real', level: 'real', roll: 'rolls',
};

/**
 * A building pays again and again.
 * @typedef {{name:string, building?:string, icon?:string, reason?:string, n?:number}} Way
 */

/** @param {string} type a key of RESOURCES @returns {{from:Way[], to:Way[]}} */
export function ways(game, type) {
  const { econ: { income, looks, workshop }, levels } = game, { from, to } = WAYS[type];
  const known = ([, , reason, needs = NEEDS[reason]]) => levels.has(needs);
  const earnings = game.earnings(), gains = GAINS[type](game);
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

/**
 * Every number that shapes pacing.
 *
 * Try numbers in the game with the Economy Lab (settings, or press L). "Copy JSON" there gives the text for
 * OUR_CHANGES: what differs from Unity. This is the preset "Full game".
 */
export const OUR_CHANGES = {
  // A growing Partner is heard further away. Every level and every new Partner costs more.
  'farm.waveEvery': 5,
  'partner.maxCost': 1000000,
  'build.inside.PARTNER.growth': 0.1,
  'build.inside.ADVISOR.growth': 0.1,
  'build.outside.SIGNUPS.growth': 0.1,
  'build.outside.VOTES.growth': 0.1,
  // What you build often keeps its price. What opens later costs four or five times as much.
  'build.inside.FOREST.growth': 0,
  'build.inside.SANCTUARY.cost': 250,
  'build.inside.SANCTUARY.growth': 0,
  'build.inside.TOWNSHIP.cost': 1000,
  'build.inside.TOWNSHIP.growth': 0,
  'build.inside.RESERVE.cost': 5000,
  'build.inside.RESERVE.growth': 0,
  'build.inside.NEW_TECH.cost': 1500,
  'build.inside.NEW_TECH.growth': 0,
  // Every Partner looks after a few of each, and they bring more than in Unity. For more income you find another
  // Partner, or make a kind better.
  'income.FOREST.perSecond': 0.4,
  'income.FOREST.care': 3,
  'income.SANCTUARY.perSecond': 2,
  'income.SANCTUARY.care': 2,
  'income.TOWNSHIP.care': 2,
  'income.RESERVE.perSecond': 0.4,
  'income.RESERVE.care': 1,
  'income.NEW_TECH.perSecond': 0.75,
  'income.NEW_TECH.care': 1,
  'workshop.levels': 10,
  'looks.on': true,
  // Trading goes one way: from what you have a lot of to what is rare.
  'trades.CONVERT.give.SIGNUPS': 1000,
  'trades.CREDIT.on': true,
  'trades.BOX.on': false,
  'trades.CRATE.on': false,
  // Missions and the shop keep up with your power. What you do yourself brings more than hours away.
  'rewards.perPower': 0.1,
  'away.share': 0.01,
  // Insight is a real limit. It comes slowly, so freeing a tile costs less of it.
  'liberation.allowDebt': false,
  'liberation.pityCost': 2,
  'pity.interval': 2,
  'pity.lowSignups': 30,
  'pity.whileAutoWalking': false,
  'income.perPartnerInsight': 0,
  // An easy start: the first tiles do not have to wait for insight.
  'tutorial.insightReward': 60,
  // Mission credits are rare: a few from missions, stars and real life.
  'missions.credits': 1,
  'build.outside.CREDITS.cost': 3,
  'build.outside.CREDITS.growth': 0.1,
  'partner.creditsGrow': false,
  'liberation.activismPerTile': false,
  'liberation.activismSteps': 20,
  // You can build on every green tile, for less where you freed the land.
  'build.onlyFreed': false,
  'build.freedDiscount': 0.25,
  // Something to work towards in every region, and for every animal.
  'stars.on': true,
  'rolls.every': 15,
  // One new thing at a time.
  'levels.on': true,
};

/**
 * The numbers of the Unity project, used by the preset "Unity" and the tests.
 * PITY is called Insight on screen, see content.js.
 */
export const UNITY_ECONOMY = {
  /** Share of land types, based on data. Needs a new planet. */
  world: {
    farmThreshold: 34.5, // 0-99, makes 35% of habitable land a farm
    hubThreshold: 14, // % of farms
    cropsThreshold: 10.5, // 0-99, makes about 7% of habitable land crops
  },

  /** Standing on a red tile inside your reach. */
  farm: {
    hits: 7, // steps to win a tile over
    hitInterval: 0.5, // seconds per step
    firstHitDelay: 0.25, // seconds before the first step
    signupsPerHit: 1,
    signupsWhenReady: 5, // on the last step
    maxFirstHitBonus: 2, // steps that signup power skips on a fresh farm, at most
    contact: 1.42, // touch distance, 1 is the edge of a tile
    waveEvery: 0, // Partner levels per tile around you that hears along, 0 = nobody does
    waveMost: 3, // tiles
  },
  /** Industrial farms, which need an Advisor in reach. */
  hub: { signupsPerHit: 5, signupsWhenReady: 25 },

  /** Insight. */
  pity: {
    perTick: 1, // every `interval`, on peaceful tiles and farms outside your reach
    interval: 0.5, // seconds
    lowSignups: 0, // with fewer signups than this ...
    lowInterval: 0.5, // ... it comes this fast, so you can find a new Partner
    whileAutoWalking: true,
    autoWalkPerSecond: 1,
  },

  liberation: {
    pityCost: 5, // per tile
    votes: 1, // plus your vote power
    hubVotes: 5,
    activismVotes: 50, // for a real-world action
    activismCredits: 1,
    activismPerTile: true, // otherwise each of the actions counts once a day
    activismSteps: 0, // and is worth at least this many steps on a farm
    animals: 2, // rescued per tile
    hubAnimals: 6,
    allowDebt: true, // insight below zero
  },

  /** Partners turn signups or votes into reach. */
  partner: {
    startReach: 1, // tiles
    baseCost: 25, // first level
    growth: 2, // cost factor per level ...
    freeLevels: 2, // ... after this level: 25, 25, 50, 100, 200 ...
    maxCost: 6400,
    powerPerLevel: 1, // added to every signup or vote you earn
    creditsGrow: true, // a level paid with votes brings your vote power in credits, otherwise one
    transferInterval: 0.07, // seconds between two handovers
    firstDelay: 2, // seconds before a new Partner accepts anything
    levelDelay: 4, // the same after a level
    contact: 1.66,
  },

  /** Paid every `interval` seconds per resource: floor(rate x interval) + perPartner x Partners. */
  income: {
    interval: 20,
    perPartner: 1,
    perPartnerInsight: 1, // the same for insight
    // `care`: how many each Partner looks after. The others earn nothing. 0 is no limit
    FOREST: { resource: 'SIGNUPS', perSecond: 0.2, care: 0 },
    SANCTUARY: { resource: 'SIGNUPS', perSecond: 1, care: 0 },
    RESERVE: { resource: 'VOTES', perSecond: 0.2, care: 0 },
    TOWNSHIP: { resource: 'PITY', perSecond: 0.1, care: 0 },
    NEW_TECH: { resource: 'VOTES', perSecond: 0.1, care: 0 },
  },

  /** Price = cost x (1 + growth) ^ number bought before. */
  build: {
    onlyFreed: true, // inside your reach
    inside: {
      ADVISOR: { resource: 'SIGNUPS', cost: 1000, growth: 0 },
      PARTNER: { resource: 'SIGNUPS', cost: 300, growth: 0 },
      NEW_TECH: { resource: 'PITY', cost: 200, growth: 0.1 },
      CROPS: { resource: 'SIGNUPS', cost: 20, growth: 0 },
      FOREST: { resource: 'SIGNUPS', cost: 50, growth: 0.1 },
      RESERVE: { resource: 'SIGNUPS', cost: 200, growth: 0.1 },
      SANCTUARY: { resource: 'SIGNUPS', cost: 200, growth: 0.1 },
      TOWNSHIP: { resource: 'SIGNUPS', cost: 100, growth: 0.1 },
      // see `wild`
      MEADOW: { resource: 'SIGNUPS', cost: 25, growth: 0 },
      THICKET: { resource: 'SIGNUPS', cost: 75, growth: 0 },
      WOODLAND: { resource: 'SIGNUPS', cost: 200, growth: 0 },
    },
    /** Outside your reach: a new Partner. */
    outside: {
      PITY: { cost: 30, growth: 0.1 },
      SIGNUPS: { cost: 500, growth: 0 },
      VOTES: { cost: 250, growth: 0 },
      CREDITS: { cost: 1, growth: 0 },
    },
    freedDiscount: 0,
  },

  /** The first level of a Partner starts a mission, which turns it into an Advisor. */
  missions: {
    build: 3,
    liberate: 5,
    buildChance: 0.5,
    votes: 25,
    pityBonus: 10,
    credits: 0,
    startDelay: 2, // seconds after the level
    rewardDelay: 1.25, // seconds after finishing
    nextDelay: 3, // seconds after finishing
  },

  /** `daily`: once a day. */
  trades: {
    SAMPLE: { on: true, daily: true, give: {}, get: { SIGNUPS: 200 } },
    CONVERT: { on: true, daily: false, give: { SIGNUPS: 400 }, get: { VOTES: 100 } },
    CREDIT: { on: false, daily: true, give: { VOTES: 250 }, get: { CREDITS: 1 } }, // not in Unity
    BOX: { on: true, daily: false, give: { CREDITS: 5 }, get: { SIGNUPS: 4000, VOTES: 1000 } },
    CRATE: { on: true, daily: false, give: { CREDITS: 20 }, get: { SIGNUPS: 20000, VOTES: 5000 } },
  },

  /** How much more missions and the shop give for each point of power. 0.1 is 10%. */
  rewards: { perPower: 0 },

  /** World units per second. */
  movement: { walk: 4.25, sprint: 6.25, farSprint: 10, bus: 1.75, boat: 2.5, plane: 2.5 },

  wildlife: {
    photoSeconds: 25, // until the picture takes itself
    weights: { common: 10, uncommon: 4, rare: 1 },
    reachBonus: { common: 0, uncommon: 0.15, rare: 0.3 }, // extra weight per Partner level in the region
    photoChance: {
      SANCTUARY: 0.8, FOREST: 0.8, RESERVE: 0.8, PARTNER: 0.5, ADVISOR: 0.5, TOWNSHIP: 0.4, CROPS: 0.3, NEW_TECH: 0.2,
    },
  },

  guardians: { radius: 4 },

  // From here on nothing comes from Unity. A reward in steps is worth that many steps on a farm.

  /** Film rolls, each with five photos to take. */
  rolls: {
    every: 0, // tiles you free until you find one. 0 is off
    most: 3, // closed ones at the same time
    visit: 6, // tiles you free until somebody on it comes by
    chance: 0.6, // that who comes out after building is on it
    pity: 50, // reward
    credits: 1,
  },

  /** Every building of a kind gets better at once. Paid with insight. */
  workshop: {
    levels: 1, // the highest one. 1 is off
    more: 0.5, // each level adds this part of what it earns at first
    growth: 3, // price factor per level
    FOREST: 100, // for the second level
    SANCTUARY: 300,
    TOWNSHIP: 1000,
    RESERVE: 3000,
    NEW_TECH: 10000,
  },

  /** Unlocked once, then they cost the same as the building itself. The rarest take mission credits. */
  looks: {
    on: false, // otherwise all of them are open
    SUNFLOWERS: { resource: 'VOTES', cost: 25 },
    BLOSSOM: { resource: 'VOTES', cost: 100 },
    DUCK_POND: { resource: 'VOTES', cost: 400 },
    SCHOOL: { resource: 'VOTES', cost: 1500 },
    WETLAND: { resource: 'VOTES', cost: 6000 },
    VERTICAL_FARM: { resource: 'VOTES', cost: 25000 },
    RICE: { resource: 'CREDITS', cost: 5 },
    AUTUMN: { resource: 'CREDITS', cost: 10 },
    MUD_BATH: { resource: 'CREDITS', cost: 15 },
    MARKET: { resource: 'CREDITS', cost: 20 },
    OLD_TREE: { resource: 'CREDITS', cost: 30 },
    FERMENTERS: { resource: 'CREDITS', cost: 40 },
  },

  /** Freed land left to nature. It grows in real time, then an animal moves in. */
  wild: {
    places: 2, // at the same time ...
    thirdPlaceDay: 3, // ... and one more from the third day
    fourthPlaceDay: 7,
    firstMinutes: 2, // for the very first meadow
    MEADOW: { hours: 0.25, steps: 5, pity: 10 },
    THICKET: { hours: 4, steps: 20, pity: 30 },
    WOODLAND: { hours: 20, steps: 60, pity: 100 }, // not 24, so the time of day does not move
  },

  /** Not for sale yet: there is a switch in the test tools. */
  supporter: {
    places: 2, // more wild places at the same time
  },

  /** What buildings earn while the game is closed. */
  away: {
    hours: 8, // at most
    share: 0.02, // of their normal income
  },

  /** Once a day. */
  daily: {
    startHour: 4, // in the night
    secondFriendDay: 2,
    thirdFriendDay: 4,
    visitPity: 50,
    questionPity: 25,
    mealCredits: 1,
    freeGoal: 10, // tiles
    buildGoal: 3,
    growGoal: 1, // levels
    photoGoal: 1,
    goalSteps: 10, // per goal
    goalPity: 25,
    goalCredits: 1, // for all of them
  },

  /** Small requests from farmers and animals, a new one every day. */
  requests: {
    open: 2, // at the same time
    steps: 20,
    pity: 30,
  },

  /** Farmers. Those with a story become a Partner, others come up to you now and then. */
  talks: {
    pity: 40, // the right words at once
    pityLater: 20, // after another try
    every: 15, // farms you free until the next one comes
    around: 1, // steps in which farms listen along
  },

  /** What a region teaches works on the whole planet, see LESSONS in content.js. */
  lessons: {
    europe: 0.4, // more votes from missions
    africa: 0.2, // off the time of wild places
    southasia: 4, // hours longer that land earns while the game is closed
    southamerica: 0.25, // off the price of a Forest
    oceania: 0.5, // more votes from Reserves
    eastasia: 1, // more insight per step on crops
    northamerica: 0.1, // off all prices on freed land
    centralamerica: 0.5, // more signups from Forests
    mena: 0.5, // more insight from Townships
    seasia: 5, // farms fewer until someone comes up to you
    siberia: 0.25, // more chance of an animal for a photo
    polar: 1, // more wild places
  },

  /** Passed with votes, and each works in one region. See LAWS in laws.js. */
  laws: {
    perFarm: 2.5, // votes, for each farm the region started with
    growth: 0.15, // price growth with each law, wherever you pass it
    cages: 1, // more signups from chicken farms, 1 is twice as many ...
    stalls: 1, // ... from pig farms ...
    ships: 1, // ... and from cow farms
    schools: 2, // steps less on a farm next to Crops
    change: 0.25, // off the price of Partner levels
    nature: 0.5, // more from Forests, Sanctuaries and Reserves
    rivers: 1, // more chance of an animal for a photo
  },

  /** Up to five in a region, see config/stars.js. */
  stars: {
    on: false,
    farmShare: 0.1, // of the farms of a region ...
    farmsMost: 45, // ... but no more than this, for its first star
    species: 4, // to photograph
    wildPlaces: 5, // side by side
    credits: 3, // reward
  },

  /** The level of the player. What it opens is in config/levels.js. */
  levels: {
    on: false, // otherwise everything is open after the tutorial
    first: 30, // XP from the second level to the third ...
    more: 8, // ... and this much more for each one after it
    growth: 1.1, // price factor per level once everything is open
    steps: 45, // a gift with every level
    pity: 30,
    credits: 1, // once everything is open
  },
  /** What brings XP. */
  xp: {
    free: 1, // a tile
    build: 2,
    partner: 5, // a new one
    grow: 3, // one more level for a Partner
    photo: 5, // a new one, or in a wild place
    roll: 15, // developed
    talk: 10,
    goal: 5, // of the day
    mission: 10,
    learn: 3, // a question, or a visit to a friend
    vehicle: 10,
    request: 10,
    law: 15,
    star: 20,
    real: 5, // something you did outside the game
  },

  /** Prices and gifts during the tutorial. */
  tutorial: {
    startPity: 10,
    partnerCost: 10,
    forestCost: 25,
    liberateReward: 15,
    forestReward: 25,
    insightReward: 0, // for the first level
    skipSignups: 25,
  },
};

const isObject = (v) => v !== null && typeof v === 'object';

/** The live numbers. */
export const economy = structuredClone(UNITY_ECONOMY);

/** A value by path, for example "farm.hits". */
export function getPath(object, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), object);
}

export function setPath(object, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => o[k], object)[last] = value;
}

/** Fills in {income.interval}, or a share as a percentage: {lessons.africa%}. */
export function fill(text, econ = economy) {
  return text.replace(/\{(\w+(?:\.\w+)+)(%?)\}/g, (all, path, percent) => {
    const value = getPath(econ, path);
    return value === undefined ? all : percent ? `${Math.round(value * 100)}%` : value;
  });
}

/** What differs from Unity, as { "farm.hits": 5 }. */
export function getChanges(source = economy) {
  const out = {};
  const walk = (a, b, path) => {
    for (const k of Object.keys(b)) {
      const p = path ? `${path}.${k}` : k;
      if (isObject(b[k])) walk(a[k] ?? {}, b[k], p);
      else if (a[k] !== b[k]) out[p] = a[k];
    }
  };
  walk(source, UNITY_ECONOMY, '');
  return out;
}

/** Unity plus a set of changes. @returns {string[]} the entries that do not exist */
export function applyChanges(changes, target = economy) {
  resetEconomy(target);
  const ignored = [];
  for (const [path, value] of Object.entries(changes ?? {})) {
    const original = getPath(UNITY_ECONOMY, path);
    const valid =
      original !== undefined && !isObject(original) && typeof value === typeof original &&
      (typeof value !== 'number' || Number.isFinite(value));
    if (valid) setPath(target, path, value);
    else ignored.push(path);
  }
  return ignored;
}

function resetEconomy(target = economy) {
  for (const k of Object.keys(UNITY_ECONOMY)) target[k] = structuredClone(UNITY_ECONOMY[k]);
}

const unknown = applyChanges(OUR_CHANGES);
if (unknown.length) console.warn('OUR_CHANGES in js/config/economy.js has entries that do not exist:', unknown);

/** What every new player starts with. */
export const STANDARD = getChanges();
export const standardEconomy = structuredClone(economy);

/** How many numbers differ from the standard. */
export function differences(changes) {
  return Object.keys({ ...STANDARD, ...changes }).filter((path) => STANDARD[path] !== changes[path]).length;
}

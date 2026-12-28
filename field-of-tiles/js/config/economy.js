/**
 * THE ECONOMY. Every number that shapes pacing lives here.
 *
 * Try numbers live in the game with the Economy Lab (the flask button, or press
 * L). To make them the standard for everyone, press "Copy JSON" there and paste
 * the result here, after the equals sign. It lists what differs from Unity.
 *
 * This is the preset "Full game", for playing over weeks:
 */
export const OUR_CHANGES = {
  'partner.maxCost': 100000, // levels keep getting dearer, otherwise another level is soon always the best buy
  'liberation.allowDebt': false, // you earn insight before you spend it
};

/**
 * The values shipped in the Unity scene and prefabs (not the script defaults).
 * The preset "Unity" and the tests use these, so leave the existing numbers alone
 * and use OUR_CHANGES. New buildings do go in here.
 *
 * Resources: SIGNUPS, VOTES, CREDITS (mission credits), PITY. On screen the last
 * one is called Insight, see content.js. Its id stays, so saves and links keep working.
 */
export const UNITY_ECONOMY = {
  /** Share of land types. Based on data, so change with care. Needs a new planet. */
  world: {
    farmThreshold: 34.5, // a roll of 0-99 at or below this makes a farm: 35% of habitable land
    hubThreshold: 14, // % of farms that are industrial hubs
    cropsThreshold: 10.5, // of what is left: about 7% of habitable land ends up as crops
  },

  /** Standing on a red tile inside your reach. */
  farm: {
    hits: 7, // steps to win a tile over
    hitInterval: 0.5, // seconds per step
    firstHitDelay: 0.25, // seconds before the first step
    signupsPerHit: 1,
    signupsWhenReady: 5, // replaces the per-hit reward on the last step
    maxFirstHitBonus: 2, // signup power also speeds up the first step, up to this much
    contact: 1.42, // you touch a tile from this far: 1 = from its middle to its edge. Peaceful tiles too
  },
  /** Industrial farms. They need an Advisor in reach. */
  hub: { signupsPerHit: 5, signupsWhenReady: 25 },

  /** Insight: earned where you cannot help yet, spent on auto-walk and on freeing tiles. */
  pity: {
    perTick: 1, // every farm.hitInterval, on farms outside your reach and on peaceful tiles
    autoWalkPerSecond: 1,
  },

  liberation: {
    pityCost: 5, // "liberate now", per tile
    votes: 1, // plus your vote power
    hubVotes: 5,
    activismVotes: 50, // for taking a real-world action instead, per tile
    activismCredits: 1,
    animals: 2, // rescued per tile
    hubAnimals: 6,
    allowDebt: true, // Unity lets it go below zero here
  },

  /** Partners turn signups or votes into reach. */
  partner: {
    startReach: 1, // tiles
    baseCost: 25, // first level
    growth: 2, // cost multiplier per level ...
    freeLevels: 2, // ... starting after this level: 25, 25, 50, 100, 200 ...
    maxCost: 6400,
    powerPerLevel: 1, // each level adds this to every signup (or vote) you earn
    transferInterval: 0.07, // seconds between two handovers while standing next to it
    firstDelay: 2, // seconds before a new partner accepts anything
    levelDelay: 4, // same, after a level-up
    contact: 1.66,
  },

  /** Every `interval` seconds, per resource you produce: floor(rate x interval) + perPartner x partners. */
  income: {
    interval: 20,
    perPartner: 1,
    FOREST: { resource: 'SIGNUPS', perSecond: 0.2 },
    SANCTUARY: { resource: 'SIGNUPS', perSecond: 1 },
    RESERVE: { resource: 'VOTES', perSecond: 0.2 },
    TOWNSHIP: { resource: 'PITY', perSecond: 0.1 },
    NEW_TECH: { resource: 'VOTES', perSecond: 0.1 }, // our own: it builds nothing in Unity
  },

  /** Price = cost x (1 + growth) ^ number already bought. */
  build: {
    onlyFreed: true, // inside your reach you build on land you freed, not on wild land
    inside: {
      ADVISOR: { resource: 'SIGNUPS', cost: 1000, growth: 0 },
      PARTNER: { resource: 'SIGNUPS', cost: 300, growth: 0 },
      NEW_TECH: { resource: 'PITY', cost: 200, growth: 0.1 },
      CROPS: { resource: 'SIGNUPS', cost: 20, growth: 0 },
      FOREST: { resource: 'SIGNUPS', cost: 50, growth: 0.1 },
      RESERVE: { resource: 'SIGNUPS', cost: 200, growth: 0.1 },
      SANCTUARY: { resource: 'SIGNUPS', cost: 200, growth: 0.1 },
      TOWNSHIP: { resource: 'SIGNUPS', cost: 100, growth: 0.1 },
      // Our own, see `wild` below.
      MEADOW: { resource: 'SIGNUPS', cost: 25, growth: 0 },
      THICKET: { resource: 'SIGNUPS', cost: 75, growth: 0 },
      WOODLAND: { resource: 'SIGNUPS', cost: 200, growth: 0 },
    },
    /** Outside your reach you can only found a new Partner. */
    outside: {
      PITY: { cost: 30, growth: 0.1 },
      SIGNUPS: { cost: 500, growth: 0 },
      VOTES: { cost: 250, growth: 0 },
      CREDITS: { cost: 1, growth: 0 },
    },
    freedDiscount: 0, // Unity has 0.25 for liberated tiles, but not while you stand on one, so in practice 0
  },

  /** A partner's first level-up starts a mission. Finishing it turns the partner into an Advisor. */
  missions: {
    build: 3,
    liberate: 5,
    buildChance: 0.5,
    votes: 25,
    pityBonus: 10,
    startDelay: 2, // seconds between the level-up and its mission
    rewardDelay: 1.25, // seconds between finishing one and the reward
    nextDelay: 3, // seconds between finishing one and the start of the next
  },

  trades: {
    SAMPLE: { give: {}, get: { SIGNUPS: 200 }, daily: true },
    CONVERT: { give: { SIGNUPS: 400 }, get: { VOTES: 100 } },
    BOX: { give: { CREDITS: 5 }, get: { SIGNUPS: 4000, VOTES: 1000 } },
    CRATE: { give: { CREDITS: 20 }, get: { SIGNUPS: 20000, VOTES: 5000 } },
  },

  /** World units per second. A tile is about 4 units across on the standard planet. */
  movement: { walk: 4.25, sprint: 6.25, farSprint: 10, bus: 1.75, boat: 2.5, plane: 2.5 },

  wildlife: {
    photoSeconds: 25, // how long an animal waits for its photo
    weights: { common: 10, uncommon: 4, rare: 1 },
    reachBonus: { common: 0, uncommon: 0.15, rare: 0.3 }, // extra weight per partner level in the region
    photoChance: {
      SANCTUARY: 0.8, FOREST: 0.8, RESERVE: 0.8, PARTNER: 0.5, ADVISOR: 0.5, TOWNSHIP: 0.4, CROPS: 0.3, NEW_TECH: 0.2,
    },
  },

  guardians: { radius: 4 },

  // From here on it is our own: reasons to come back. Unity has nothing like it.
  // A reward in steps is worth as much as that many steps on a farm, so it grows with your power.

  /** Freed land you leave to nature. It grows in real time, also while the game is closed. Then an animal moves in. */
  wild: {
    places: 2, // growing at the same time ...
    thirdPlaceDay: 3, // ... and one more from the third day you come by
    fourthPlaceDay: 7,
    firstMinutes: 2, // the very first meadow is quick, to show how it works
    MEADOW: { hours: 0.25, steps: 5, pity: 10 },
    THICKET: { hours: 4, steps: 20, pity: 30 },
    WOODLAND: { hours: 20, steps: 60, pity: 100 }, // 20 and not 24, so you never have to come back later every day
  },

  /** What buildings earn while the game is closed. */
  away: {
    hours: 8, // at most this long
    share: 0.02, // of their normal income. A small part is a lot: a day away is long compared with a session
  },

  /** Once a day. Skipping a day costs nothing. */
  daily: {
    startHour: 4, // a new day starts at this hour of the night
    secondFriendDay: 2,
    thirdFriendDay: 4,
    visitPity: 50,
    questionPity: 25,
    mealCredits: 1,
    freeGoal: 10, // tiles
    buildGoal: 3,
    growGoal: 1, // levels
    photoGoal: 1,
    goalSteps: 10, // reward per goal
    goalPity: 25,
  },

  /** Talking with farmers, see farmers.js. Sixteen have a story and become a Partner. Others come up to you now and then. */
  talks: {
    pity: 40, // the right words at once ...
    pityLater: 20, // ... or after another try
    every: 15, // farms you free until the next farmer nearby wants to talk
    around: 1, // steps: the farms that listen along with that farmer
  },

  /** What every region teaches. It works on the whole planet once you talked with a farmer there. Texts: LESSONS in content.js. */
  lessons: {
    europe: 0.4, // more votes from missions
    africa: 0.2, // less time for wild places
    southasia: 4, // hours longer that your land earns while the game is closed
    southamerica: 0.25, // off the price of a Forest
    oceania: 0.5, // more votes from Reserves
    eastasia: 1, // more insight per step on crops
    northamerica: 0.1, // off all prices on freed land
    centralamerica: 0.5, // more signups from Forests
    mena: 0.5, // more insight from Townships
    seasia: 5, // farms fewer until the next farmer wants to talk
    siberia: 0.25, // more often an animal for a photo
    polar: 1, // more wild places growing at the same time
  },

  /** Prices and gifts during the five tutorial steps. */
  tutorial: {
    startPity: 10,
    partnerCost: 10,
    forestCost: 25,
    liberateReward: 15,
    forestReward: 25,
    skipSignups: 25,
  },
};

const isObject = (v) => v !== null && typeof v === 'object';

/** The live economy. The game reads it every time it needs a number, so edits apply at once. */
export const economy = structuredClone(UNITY_ECONOMY);

/** Read a value by path, for example "farm.hits". */
export function getPath(object, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), object);
}

export function setPath(object, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  keys.reduce((o, k) => o[k], object)[last] = value;
}

/** Fill in {income.interval} and the like, so texts stay right when the numbers change. {lessons.africa%} shows 0.2 as 20%. */
export function fill(text, econ = economy) {
  return text.replace(/\{(\w+(?:\.\w+)+)(%?)\}/g, (all, path, percent) => {
    const value = getPath(econ, path);
    return value === undefined ? all : percent ? `${Math.round(value * 100)}%` : value;
  });
}

/** Only what differs from the Unity values, as { "farm.hits": 5 }. */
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

/** Start from the Unity values and apply a set of changes. Unknown or malformed entries are ignored. */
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

/** What every new player starts with: the entries of OUR_CHANGES that differ from Unity, and all numbers together. */
export const STANDARD = getChanges();
export const standardEconomy = structuredClone(economy);

/** In how many places do these changes differ from the standard numbers? */
export function differences(changes) {
  return Object.keys({ ...STANDARD, ...changes }).filter((path) => STANDARD[path] !== changes[path]).length;
}

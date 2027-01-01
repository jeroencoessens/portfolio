/**
 * Every number of the game. What they do together is in README.md, and tests/simulate.js plays many players with them.
 *
 * Everything you earn counts as many times as the dice you put in, so friends along make you faster, not richer.
 * Hearts are written for the first planet. On every next one what you get and what you pay is GROWTH times as much,
 * for GROWS planets. After that the numbers stay as they are, so they always fit on the screen.
 */
export const GROWTH = 2;
export const GROWS = 12;

/** The route round a planet. */
export const BOARD = [
  'home', 'meadow', 'meadow', 'surprise', 'meadow', 'shed', 'meadow', 'meadow', 'watch', 'meadow',
  'mud', 'meadow', 'surprise', 'meadow', 'meadow', 'shed', 'meadow', 'meadow', 'watch', 'meadow',
  'pen', 'meadow', 'surprise', 'meadow', 'meadow', 'shed', 'meadow', 'meadow', 'watch', 'meadow',
  'meadow', 'meadow', 'surprise', 'meadow', 'meadow', 'shed', 'meadow', 'surprise', 'meadow', 'meadow',
];

/** Your energy. They come back by themselves until you have `cap`; gifts can bring you above it. */
export const DICE = { start: 75, cap: 50, capPerPlanet: 8, seconds: 75 };

/** How many friends run along, which is also the dice a roll takes. You need to know `friends` of them. */
export const TIMES = [
  { times: 1, friends: 0 },
  { times: 2, friends: 2 },
  { times: 3, friends: 5 },
  { times: 5, friends: 11 },
  { times: 10, friends: 20 },
  { times: 20, friends: 34 },
  { times: 50, friends: 52 },
];

export const HEARTS = {
  meadow: 100,
  planted: 0.5, // more for every step a meadow has grown
  found: 20, // a heart on the way
  lap: 250, // coming home, and twice that when you land there
  animal: 140, // everybody you let out of a shed
  truck: 450, // for stopping it, and twice that when you land on it
  pen: 800, // you all get out
  penStays: 150, // somebody opens the gate for you
  watch: 120, // the neighbours stop the truck, or have nothing to do
};
/** Hearts that lie along the route, in every lap. */
export const FOUND = 7;

/** A meadow where you land grows, up to `most`. With more friends you plant more. */
export const PLANT = { most: 3, steps: [[1, 1], [5, 2], [20, 3]] }; // from so many dice: so many steps

/** A shed at night: doors with somebody behind them, and doors with a lamp. At the second lamp you run. */
export const SHED = { doors: 9, lamps: 3, run: 2, kind: 2 }; // kind: lamps when a reporter was there first
export const PEN = { tries: 3, animals: 4 };
export const TRUCK = { chance: 0.12, animals: 3, speed: 4, ahead: [7, 20], toHome: 9 };
export const MUD = { dice: 2 }; // a bath, and a rest

/** Neighbours who keep watch. Every one of them sends the truck away once. */
export const WATCH = { start: 1, most: 2 };
/** While you are away the truck comes by: once in so many hours, and not more than `most` times. */
export const VISIT = { hours: 7, most: 2, repair: 0.35 }; // repair: part of what the step cost

/** Friends with a name. `chance` is for every shed, truck or pen, by planet; the last one goes for all that follow. */
export const FRIENDS = {
  planet: 12, family: 4, chance: [1, 0.62, 0.34, 0.2, 0.14, 0.1], patience: 2.2, most: 4, together: 6,
};
/** On the way you get dice for everybody you freed, named or not. The steps grow to `most` animals. */
export const GIFTS = { first: 10, more: 5, most: 60, dice: 0.08 };

/** Five places on every planet, in five steps. A planet is free when all of them are ready. */
export const STEPS = [1, 1.5, 2.2, 3.2, 4.6];
export const PLACES = [
  { id: 'shelter', cost: 1.1, bonus: 0.12 }, // more hearts for everybody you free
  { id: 'garden', cost: 0.9, bonus: 0.08 }, // more hearts on meadows
  { id: 'pond', cost: 1, bonus: 0.4 }, // more dice in the mud
  { id: 'clinic', cost: 1.05, bonus: 0.1 }, // more chance to meet a friend
  { id: 'lookout', cost: 0.95, bonus: 0.3, watch: [1, 3, 5] }, // more neighbours at these steps, and more for a lap
];
/** What the first step of a place costs, by planet, in hearts of the first planet. Later ones cost the last. */
export const COST = [260, 860, 2300, 5000, 8500, 13000];
/** When a planet is free: dice, and how many more animals come out of the sheds. */
export const FREE = { dice: 15, more: 5, animals: 40 };

/** Surprises. `weight`: how often, compared with the others. */
export const SURPRISES = {
  path: { weight: 1 }, // straight to the next shed
  butterflies: { weight: 1, meadows: 5 }, // plants the next ones
  squirrel: { weight: 1.2, dice: 3 },
  neighbour: { weight: 1.4, hearts: 450 },
  school: { weight: 1 }, // somebody more to keep watch
  bees: { weight: 1, hearts: 12, least: 10 }, // for every step that the meadows have grown
  well: { weight: 1, dice: 3, hearts: 350 }, // you choose
  party: { weight: 1, hearts: 45, least: 4 }, // for every friend of this planet
  reporter: { weight: 0.8 }, // fewer lamps in the next shed
  rainbow: { weight: 0.8, more: 2 }, // the next roll brings so many times the hearts
};

/** Every morning. */
export const DAY = { dice: 20, more: 3, hearts: 500, task: 6, all: 12 };
export const TASKS = [
  { id: 'roll', n: 20 },
  { id: 'plant', n: 8 },
  { id: 'lap', n: 3 },
  { id: 'free', n: 12 },
  { id: 'build', n: 2 },
  { id: 'shed', n: 2 },
  { id: 'surprise', n: 2 },
  { id: 'truck', n: 1 },
];
/** Visitors leave something while you are away: hearts an hour for every step you built. */
export const VISITORS = { hearts: 12, hours: 8, least: 0.25 };

/** What a demo gives. */
export const DEMO = { dice: 300 };

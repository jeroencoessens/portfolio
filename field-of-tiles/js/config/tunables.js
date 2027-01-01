/** The numbers of economy.js in the Economy Lab: [path, label, min, max, step, help]. */
import { OUR_CHANGES, UNITY_ECONOMY } from './economy.js';
import { BUILDINGS, BUILD_ORDER, STYLES, WILD } from './buildings.js';
import { RARITIES, REGIONS } from './regions.js';
import { RESOURCES, TRADES } from './resources.js';
import { EARNS } from './levels.js';
import { FRAMES } from './photos.js';

const { build, income, looks, stages, trades, wildlife } = UNITY_ECONOMY;
const called = (resource) => RESOURCES[resource].name.toLowerCase();
const currency = (type) => called(build.inside[type].resource);
const Insight = RESOURCES.PITY.name, insight = Insight.toLowerCase();
const GROWS = 'So it grows with your Partners.';
/** Buildings that earn something. */
const EARNING = BUILD_ORDER.filter((type) => income[type]);
const lesson = (region, label, max, step, help) =>
  [`lessons.${region}`, `${REGIONS.find((r) => r.id === region).name}: ${label}`, 0, max, step, help];

export const TUNABLES = [
  {
    title: 'Levels', about: 'What you do brings XP, and every level opens something new. Not in Unity.',
    items: [
      ['levels.on', 'Open one thing at a time', 0, 1, 1, 'Off opens everything after the tutorial, as in Unity.'],
      ['levels.first', 'XP from level 2 to 3', 1, 1000, 1],
      ['levels.more', 'More XP for each level after it', 0, 200, 1],
      ['levels.growth', 'Cost multiplier per level at the end', 1, 3, 0.05, 'Once everything is open.'],
      ['levels.steps', 'Gift with every level, in farm steps', 0, 500, 5],
      ['levels.pity', `Gift with every level: ${insight}`, 0, 500, 5],
      ['levels.credits', 'Mission credits per level at the end', 0, 20, 1, 'Once everything is open.'],
      ...EARNS.map(([id, , name]) => [`xp.${id}`, `XP: ${name}`, 0, 500, 1]),
    ],
  },
  {
    title: 'Winning over farms', about: 'The core action: standing on a red tile.',
    items: [
      ['farm.hits', 'Steps per farm', 1, 20, 1, 'How many steps it takes before a tile turns purple.'],
      ['farm.hitInterval', 'Seconds per step', 0.05, 2, 0.05, `Also the pace at which ${insight} comes in.`],
      ['farm.signupsPerHit', 'Signups per step', 0, 20, 1, 'Before the stage of the Partner is added.'],
      ['farm.signupsWhenReady', 'Signups on the last step', 0, 50, 1, 'Replaces the normal reward on the last step.'],
      [
        'farm.maxFirstHitBonus', 'Speed bonus from power', 0, 10, 1,
        'Power skips up to this many steps on a fresh farm, as in Unity.',
      ],
      ['farm.firstHitDelay', 'Seconds before the first step', 0, 1, 0.05],
      [
        'farm.contact', 'Touch distance', 0.5, 2.2, 0.02,
        'From the middle of a farm; 1 is its edge. Above 1.16 you can work three farms at once from the point where they meet.',
      ],
      ['hub.signupsPerHit', 'Hub: signups per step', 0, 50, 1],
      ['hub.signupsWhenReady', 'Hub: signups on the last step', 0, 200, 5],
    ],
  },
  {
    title: 'Partners and influence', about: 'What growth costs and what it brings.',
    items: [
      ['partner.baseCost', 'Cost of the first level', 5, 200, 5],
      ['partner.growth', 'Cost multiplier per level', 1, 4, 0.05, '2 means every level costs twice as much.'],
      [
        'partner.freeLevels', 'Levels before the multiplier starts', 0, 6, 1,
        'With 2, the costs are 25, 25, 50, 100, 200.',
      ],
      [
        'partner.maxCost', 'Highest level cost', 100, 1000000, 100,
        'Once levels stop getting dearer, another level is always the best buy.',
      ],
      [
        'partner.powerPerLevel', 'Power per level', 0, 10, 1,
        'Without stages: added to every signup, or every vote for Advisors, that you earn.',
      ],
      ['partner.votes', 'Votes for a level, per point of power', 0, 50, 1, 'For levels paid with signups.'],
      [
        'partner.creditsGrow', 'Credits grow with vote power', 0, 1, 1,
        'As in Unity: a level paid with votes brings your vote power in credits. Off makes it one.',
      ],
      ['partner.startReach', 'Reach of a new Partner', 1, 6, 1, 'In tiles.'],
      [
        'partner.transferInterval', 'Seconds between handovers', 0.01, 0.5, 0.01,
        'How fast support flows into a Partner.',
      ],
      ['partner.firstDelay', 'Wait after finding one', 0, 10, 0.5, 'Seconds.'],
      ['partner.levelDelay', 'Wait after a level', 0, 10, 0.5, 'Seconds.'],
      ['partner.contact', 'Touch distance', 1, 3, 0.02, 'From the middle of the tile; 1 is its edge.'],
    ],
  },
  {
    title: 'Stages of a Partner',
    about: 'What its level does for the land around it. Every stage is a flag on the building. Not in Unity.',
    items: [
      ['stages.on', 'Partners grow in stages', 0, 1, 1, 'Off adds up all levels of all Partners, as in Unity.'],
      ...Object.keys(stages).filter((n) => n !== 'on').flatMap((n) => [
        'from' in stages[n] && [`stages.${n}.from`, `Stage ${n}: from level`, 2, 40, 1],
        [`stages.${n}.SIGNUPS`, `Stage ${n}: signups added to every step`, 0, 200, 1],
        [`stages.${n}.VOTES`, `Stage ${n}: votes added to every freed tile`, 0, 200, 1],
        [`stages.${n}.tiles`, `Stage ${n}: farms listen along up to`, 0, 6, 1, 'In tiles around the one you stand at.'],
      ]).filter(Boolean),
    ],
  },
  {
    title: 'Passive income', about: 'Paid out for everything you built.',
    items: [
      ['income.interval', 'Seconds between payouts', 2, 120, 1],
      ['income.perPartner', 'Bonus per Partner', 0, 20, 1, 'Per payout, for the signups and votes you produce.'],
      ['income.perPartnerInsight', `Bonus per Partner in ${insight}`, 0, 20, 1, 'The same for Townships.'],
      ...EARNING.flatMap((t) => [
        [`income.${t}.perSecond`, `${BUILDINGS[t].name}: income per second`, 0, 5, 0.05],
        [
          `income.${t}.care`, `${BUILDINGS[t].name}: how many for each Partner`, 0, 50, 1,
          'More of them earn nothing. 0 is no limit, as in Unity.',
        ],
      ]),
    ],
  },
  {
    title: 'Building prices', about: 'Inside your reach. Growth raises the price with each one you buy.',
    items: BUILD_ORDER.flatMap((t) => [
      [`build.inside.${t}.cost`, `${BUILDINGS[t].name}: price in ${currency(t)}`, 1, 20000, 5],
      [
        `build.inside.${t}.growth`, `${BUILDINGS[t].name}: price growth`, 0, 1, 0.01,
        '0.1 means 10% more for each one you already have.',
      ],
    ]).concat([
      [
        'build.onlyFreed', 'Build only on freed land', 0, 1, 1,
        'As in Unity. Off also opens the wild land in your reach.',
      ],
      [
        'build.freedDiscount', 'Discount on freed land', 0, 0.9, 0.05,
        'Unity has a 25% discount, but a bug hides it while you stand on the tile.',
      ],
    ]),
  },
  {
    title: 'Better buildings and looks', about: 'You pay once, for all buildings of a kind. Not in Unity.',
    items: [
      ['workshop.levels', 'Highest level', 1, 20, 1, '1 is off.'],
      ['workshop.more', 'More income per level', 0, 3, 0.05, '0.5 is half of what the first level earns.'],
      ['workshop.growth', 'Cost multiplier per level', 1, 10, 0.1],
      ...EARNING.map((t) => [`workshop.${t}`, `${BUILDINGS[t].name}: second level, in ${insight}`, 0, 100000, 10]),
      ['looks.on', 'Looks have to be unlocked', 0, 1, 1, 'Off opens all of them.'],
      ...Object.values(STYLES).flat().filter((look) => looks[look]).map((look) =>
        [`looks.${look}.cost`, `${BUILDINGS[look].name}: price in ${called(looks[look].resource)}`, 0, 100000, 1]),
    ],
  },
  {
    title: 'Finding Partners far away', about: 'Outside your reach a Partner is the only thing you can build.',
    items: ['PITY', 'SIGNUPS', 'VOTES', 'CREDITS'].flatMap((r) => [
      [`build.outside.${r}.cost`, `Price in ${called(r)}`, 1, r === 'CREDITS' ? 20 : 1000, r === 'CREDITS' ? 1 : 5],
      [`build.outside.${r}.growth`, `Growth of the ${called(r)} price`, 0, 1, 0.01],
    ]),
  },
  {
    title: 'Liberating', about: 'The moment a purple tile turns green.',
    items: [
      ['liberation.pityCost', `${Insight} per tile`, 0, 100, 1, 'For liberating right away.'],
      ['liberation.allowDebt', `Allow negative ${insight}`, 0, 1, 1, `As in Unity. Off makes ${insight} a real limit.`],
      ['liberation.votes', 'Votes per farm', 0, 50, 1, 'Before vote power is added.'],
      ['liberation.hubVotes', 'Votes per hub', 0, 100, 1],
      ['liberation.animals', 'Animals freed per farm', 0, 20, 1, 'Only for looks and your photos.'],
      ['liberation.hubAnimals', 'Animals freed per hub', 0, 30, 1],
    ],
  },
  {
    title: 'Activism', about: 'What a player did in real life frees land too, and brings something.',
    items: [
      ['activism.perTile', 'Pays for every tile', 0, 1, 1, 'As in Unity. Off, each thing you do counts once a day.'],
      ['activism.votes', 'Votes', 0, 500, 5],
      ['activism.steps', 'Votes: at least this many farm steps', 0, 200, 5, GROWS],
      ['activism.pity', Insight, 0, 500, 5],
      ['activism.credits', 'Mission credits', 0, 20, 1, 'For the first one of a day, or for every tile.'],
      ['activism.long', 'Times as much for an hour or more', 1, 10, 1, 'And it frees as many farms.'],
    ],
  },
  {
    title: `${Insight} and auto-walk`,
    items: [
      ['pity.perTick', `${Insight} per step`, 0, 20, 1, 'On farms outside your reach and on peaceful tiles.'],
      ['pity.interval', 'Seconds per step', 0.25, 10, 0.25, 'For every tile you touch.'],
      [
        'pity.lowSignups', 'Faster below this many signups', 0, 500, 5,
        'So whoever runs out can soon find a new Partner. 0 is off, as in Unity.',
      ],
      ['pity.lowInterval', 'Seconds per step then', 0.25, 10, 0.25],
      ['pity.whileAutoWalking', 'Also during auto-walk', 0, 1, 1, 'As in Unity.'],
      ['pity.autoWalkPerSecond', 'Auto-walk cost per second', 0, 10, 1],
    ],
  },
  {
    title: 'Missions', about: 'Start with a Partner’s first level. Finishing one makes it an Advisor.',
    items: [
      ['missions.build', 'Buildings to build', 1, 20, 1],
      ['missions.liberate', 'Tiles to clear', 1, 50, 1],
      ['missions.buildChance', 'Chance of a build mission', 0, 1, 0.05],
      ['missions.votes', 'Reward in votes', 0, 500, 5],
      ['missions.steps', 'Votes: at least this many farm steps', 0, 200, 5, GROWS],
      ['missions.pityBonus', `Reward in ${insight}`, 0, 100, 5],
      ['missions.credits', 'Reward in mission credits', 0, 20, 1],
      ['missions.together', 'What you do counts for all of them', 0, 1, 1, 'Off: one at a time, as in Unity.'],
      ['missions.startDelay', 'Seconds before a mission starts', 0, 10, 0.5, 'After the level-up.'],
      ['missions.rewardDelay', 'Seconds until the reward', 0, 5, 0.25, 'After finishing one.'],
      ['missions.nextDelay', 'Seconds until the next mission', 0, 30, 0.5, 'After finishing one.'],
    ],
  },
  {
    title: 'Rewards and the shop',
    items: [
      ['rewards.perPower', 'Trades: growth for each point of power', 0, 1, 0.01, '0.1 is 10% larger.'],
      [
        'rewards.seconds', 'A step of a reward: at least this many seconds of income', 0, 10, 0.1,
        'So goals, gifts, missions and activism keep their worth.',
      ],
      ['trades.SAMPLE.steps', `${TRADES.SAMPLE}: at least this many farm steps`, 0, 1000, 10, GROWS],
      ...Object.entries(trades).flatMap(([id, trade]) => [
        [`trades.${id}.on`, `${TRADES[id]}: in the shop`, 0, 1, 1],
        ...['give', 'get'].flatMap((way) => Object.keys(trade[way]).map((type) => [
          `trades.${id}.${way}.${type}`, `${TRADES[id]}: you ${way} ${called(type)}`,
          0, type === 'CREDITS' ? 100 : 100000, 1,
        ])),
      ]),
    ],
  },
  {
    title: 'Wild places',
    about: 'Freed land left to nature. It grows in real time, also while the game is closed. Not in Unity.',
    items: [
      ['wild.places', 'Growing at the same time', 0, 10, 1],
      ['wild.thirdPlaceDay', 'One more from day', 1, 30, 1, 'Counts the days a player came by.'],
      ['wild.fourthPlaceDay', 'And another from day', 1, 30, 1],
      ['wild.firstMinutes', 'The very first meadow: minutes', 0, 60, 1, 'Quick, to show how it works.'],
      ['supporter.places', 'More for a supporter', 0, 6, 1, 'Not for sale. There is a switch in the test tools.'],
      ...Object.keys(WILD).flatMap((t) => [
        [`wild.${t}.hours`, `${BUILDINGS[t].name}: hours to grow`, 0, 72, 0.25],
        [
          `wild.${t}.steps`, `${BUILDINGS[t].name}: reward in farm steps`, 0, 500, 5,
          'Worth as many signups as this many steps at your strongest Partner.',
        ],
        [`wild.${t}.pity`, `${BUILDINGS[t].name}: reward in ${insight}`, 0, 500, 5],
      ]),
    ],
  },
  {
    title: 'Coming back', about: 'What came in while you were away, and the small things of a day. Not in Unity.',
    items: [
      ['away.hours', 'Hours that earn while closed', 0, 48, 1, 'After that it stops.'],
      [
        'away.share', 'Part of the normal income', 0, 0.5, 0.01,
        '0.01 means 1%. It adds up: 8 hours are 1,440 payouts.',
      ],
      ['daily.startHour', 'A new day starts at', 0, 12, 1, 'Hour of the night, so a late evening is still today.'],
      ['daily.secondFriendDay', 'Second friend arrives on day', 1, 30, 1],
      ['daily.thirdFriendDay', 'Third friend arrives on day', 1, 30, 1],
      ['daily.visitPity', `Visiting a friend: ${insight}`, 0, 500, 5],
      ['daily.questionPity', `Answering the question: ${insight}`, 0, 500, 5, 'The same for every answer.'],
      ['daily.freeGoal', 'Goal: tiles to free', 1, 200, 1],
      ['daily.buildGoal', 'Goal: buildings', 1, 50, 1],
      ['daily.growGoal', 'Goal: Partner levels', 1, 20, 1],
      ['daily.photoGoal', 'Goal: photos', 1, 20, 1],
      ['daily.goalSteps', 'Reward per goal in farm steps', 0, 500, 5],
      ['daily.goalPity', `Reward per goal in ${insight}`, 0, 500, 5],
      ['daily.goalCredits', 'Mission credits for all goals of a day', 0, 20, 1],
    ],
  },
  {
    title: 'Small requests', about: 'From farmers you know and animals you spotted, a new one every day. Not in Unity.',
    items: [
      ['requests.open', 'Open at the same time', 0, 10, 1],
      ['requests.steps', 'Reward in farm steps', 0, 500, 5],
      ['requests.pity', `Reward in ${insight}`, 0, 500, 5],
    ],
  },
  {
    title: 'Laws', about: 'Passed with votes in a region where you have a Partner. Not in Unity.',
    items: [
      ['laws.perFarm', 'Votes for a law, per farm in the region', 0, 50, 0.5, 'Europe has 447 farms.'],
      ['laws.growth', 'Price growth', 0, 3, 0.01, 'With each law, wherever you pass it.'],
      ['laws.cages', 'More signups from chicken farms', 0, 5, 0.1, '1 is twice as many.'],
      ['laws.stalls', 'More signups from pig farms', 0, 5, 0.1],
      ['laws.ships', 'More signups from cow farms', 0, 5, 0.1],
      ['laws.schools', 'Steps less on farms next to Crops', 0, 10, 1],
      ['laws.change', 'Off the price of Partner levels', 0, 0.9, 0.05],
      ['laws.nature', 'More from Forests, Sanctuaries and Reserves', 0, 3, 0.05],
      ['laws.rivers', 'More often an animal for a photo', 0, 5, 0.25],
    ],
  },
  {
    title: 'Stars', about: 'Up to five in every region. Not in Unity.',
    items: [
      ['stars.on', 'Stars in every region', 0, 1, 1],
      ['stars.farmShare', 'First star: part of the farms', 0, 1, 0.01, '0.1 is a tenth of the region.'],
      ['stars.farmsMost', 'First star: at most this many farms', 1, 500, 5],
      ['stars.species', 'Second star: kinds of animals', 1, 9, 1, 'Photographed in that region.'],
      ['stars.wildPlaces', 'Fourth star: wild places side by side', 1, 20, 1],
      ['stars.credits', 'Mission credits per star', 0, 50, 1],
    ],
  },
  {
    title: 'Talking with farmers',
    about: 'Sixteen have a story and become a Partner. Others come up to you now and then. The forecast plays without them. Not in Unity.',
    items: [
      ['talks.pity', `Right words at once: ${insight}`, 0, 500, 5],
      ['talks.pityLater', `After another try: ${insight}`, 0, 500, 5],
      ['talks.every', 'Farms to free until the next talk', 1, 200, 1, 'Then a farmer in your reach comes up to you.'],
      ['talks.around', 'Farms around that listen too', 0, 4, 1, 'In steps. 1 means the farm and its six neighbours.'],
    ],
  },
  {
    title: 'What regions teach',
    about: 'Works on the whole planet once a player talked with a farmer from there. The forecast plays without them. Not in Unity.',
    items: [
      lesson('europe', 'more votes from missions', 3, 0.05, '0.4 means 40% more.'),
      lesson('africa', 'less time for wild places', 0.9, 0.05, '0.2 means 20% less.'),
      lesson('southasia', 'hours longer that earn while closed', 24, 1),
      lesson('southamerica', 'off the price of a Forest', 0.9, 0.05),
      lesson('oceania', 'more votes from Reserves', 3, 0.05),
      lesson('eastasia', `more ${insight} per step on crops`, 10, 1),
      lesson('northamerica', 'off all prices on freed land', 0.9, 0.05),
      lesson('centralamerica', 'more signups from Forests', 3, 0.05),
      lesson('mena', `more ${insight} from Townships`, 3, 0.05),
      lesson('seasia', 'farms fewer until the next talk', 100, 1),
      lesson('siberia', 'more often an animal for a photo', 3, 0.05),
      lesson('polar', 'more wild places at the same time', 10, 1),
    ],
  },
  {
    title: 'Movement', about: 'World units per second. A tile is 4 units wide.',
    items: [
      ['movement.walk', 'Walk', 1, 20, 0.25],
      ['movement.sprint', 'Normal pace', 1, 30, 0.25],
      ['movement.farSprint', 'Sprint', 1, 40, 0.5],
      ['movement.bus', 'Bus: times sprint', 1, 5, 0.05],
      ['movement.boat', 'Boat: times normal pace', 1, 10, 0.1],
      ['movement.plane', 'Plane: times sprint', 1, 20, 0.1],
    ],
  },
  {
    title: 'Wildlife', about: 'How often animals show up and how rare they are.',
    items: [
      ['wildlife.photoSeconds', 'Seconds an animal waits', 3, 120, 1],
      ...RARITIES.map((r) =>
        [`wildlife.weights.${r}`, `Weight of ${r} species`, 0, 50, 1, 'Higher means more often.']),
      ...RARITIES.map((r) => [
        `wildlife.reachBonus.${r}`, `Influence bonus, ${r}`, 0, 5, 0.05,
        'Extra weight per Partner level in the region.',
      ]),
      ...BUILD_ORDER.filter((t) => t in wildlife.photoChance)
        .map((t) => [`wildlife.photoChance.${t}`, `Photo chance: ${BUILDINGS[t].name}`, 0, 1, 0.05]),
      ['guardians.radius', 'Area around a guardian', 1, 10, 1, 'In tiles. Free all farms in it to get the vehicle.'],
    ],
  },
  {
    title: 'Film rolls', about: `Each has ${FRAMES} photos that you do not have yet.`,
    items: [
      [
        'rolls.every', 'Tiles to free for the first one', 0, 100, 1,
        '0 turns them off. Then every animal has one photo.',
      ],
      ['rolls.more', 'More tiles for each next one', 0, 50, 1],
      ['rolls.most', 'Closed ones at the same time', 1, 10, 1],
      ['rolls.pity', `Reward in ${insight}`, 0, 500, 5],
    ],
  },
  {
    title: 'Start and tutorial', about: 'Applies to a new game.',
    items: [
      ['tutorial.startPity', `${Insight} at the start`, 0, 200, 5],
      ['tutorial.partnerCost', `First Partner: price in ${insight}`, 0, 100, 1],
      ['tutorial.forestCost', 'First Forest: price in signups', 0, 200, 5],
      ['tutorial.liberateReward', 'Signups for the first liberation', 0, 200, 5],
      ['tutorial.forestReward', 'Signups for the first Forest', 0, 200, 5],
      ['tutorial.insightReward', `${Insight} for the first level`, 0, 200, 5],
      ['tutorial.skipSignups', 'Signups when skipping', 0, 500, 5],
    ],
  },
  {
    title: 'Land use', about: 'Based on real data. Changing it makes the planet less true. Applies to a new game.',
    items: [
      ['world.farmThreshold', 'Farm roll (0–99)', 0, 99, 0.5, 'At 34.5, 35% of habitable land is farmed animals.'],
      ['world.hubThreshold', 'Hubs, % of farms', 0, 100, 1],
      ['world.cropsThreshold', 'Crops roll (0–99)', 0, 99, 0.5, 'At 10.5, about 7% of habitable land is crops.'],
    ],
  },
];

/** Everything at once, for whoever only has a moment. */
const { 'levels.on': _, ...OPEN } = OUR_CHANGES;

/** Each lists what differs from Unity. */
export const PRESETS = [
  {
    name: 'Full game',
    about: `The standard, for playing over weeks: levels keep getting dearer and ${insight} is a real limit.`,
    changes: OUR_CHANGES,
  },
  { name: 'Unity', about: 'The numbers of the shipped Unity game.', changes: {} },
  {
    name: 'Quick demo',
    about: 'For showing the whole loop in ten minutes.',
    changes: {
      ...OPEN, 'farm.hits': 3, 'farm.hitInterval': 0.35, 'pity.interval': 1, 'liberation.pityCost': 1,
      'partner.baseCost': 15, 'partner.levelDelay': 1.5, 'income.interval': 10, 'build.inside.ADVISOR.cost': 300,
      'build.inside.PARTNER.cost': 150, 'missions.build': 2, 'missions.liberate': 3, 'movement.sprint': 8.5,
      'movement.farSprint': 13,
    },
  },
  {
    name: 'Builder',
    about: 'Less standing around, more passive income.',
    changes: {
      ...OUR_CHANGES, 'farm.signupsPerHit': 0, 'income.interval': 15, 'income.FOREST.perSecond': 0.5,
      'income.SANCTUARY.perSecond': 1.5, 'income.RESERVE.perSecond': 0.5, 'income.TOWNSHIP.perSecond': 0.3,
      'liberation.pityCost': 1,
    },
  },
  {
    name: 'Long haul',
    about: 'Growth costs more, and so does freeing a tile.',
    changes: {
      ...OUR_CHANGES, 'farm.hits': 8, 'liberation.pityCost': 3, 'partner.growth': 2.3, 'partner.freeLevels': 1,
      'workshop.growth': 4,
    },
  },
];

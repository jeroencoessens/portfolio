/**
 * The laws a region can have, in the order of the menu. Numbers are in economy.js.
 * `real` is where something like it exists: the first one counts for every region without its own.
 */
export const LAWS = [
  {
    id: 'cages', name: 'No more cages', image: ['animal', 'chicken'],
    text: 'Chicken farms :SIGNUPS:+{laws.cages%}',
    real: [
      {
        region: 'europe', source: 'cagesEU',
        text: 'The European Union banned small bare cages for hens in 2012. Bigger cages are still allowed.',
      },
      {
        region: 'oceania', source: 'cagesNZ',
        text: 'New Zealand ended battery cages in four steps. The last ones had to be gone in 2023.',
      },
      {
        region: 'northamerica', source: 'cagesUS',
        text: 'In 2018 the voters of California chose hens without cages. That counts for eggs from elsewhere too.',
      },
    ],
  },
  {
    id: 'stalls', name: 'Room to turn around', image: ['animal', 'pig'],
    text: 'Pig farms :SIGNUPS:+{laws.stalls%}',
    real: [
      {
        region: 'europe', source: 'stallsUK',
        text: 'In Great Britain a pig in a stall or pen must be able to turn around. The law is from 1991.',
      },
      {
        region: 'oceania', source: 'stallsNZ',
        text: 'New Zealand ended stalls for pregnant sows in 2015.',
      },
      {
        region: 'southamerica', source: 'stallsBR',
        text: 'New pig farms in Brazil must keep sows in groups. Older farms have until 2045.',
      },
      {
        region: 'eastasia', source: 'stallsKR',
        text: 'South Korea decided in 2020 to end long stays in stalls. Older farms have until 2030.',
      },
    ],
  },
  {
    id: 'ships', name: 'No more live export', image: ['animal', 'cow'],
    text: 'Cow farms :SIGNUPS:+{laws.ships%}',
    real: [
      {
        region: 'europe', source: 'shipsUK',
        text: 'Cows, sheep, goats and pigs may no longer leave Great Britain to be slaughtered. The law is from 2024.',
      },
      {
        region: 'oceania', source: 'shipsNZ',
        text: 'New Zealand stopped sending farm animals overseas by ship in 2023.',
      },
      {
        region: 'northamerica', source: 'shipsUS',
        text: 'Horses may not leave the United States by sea to be slaughtered. The law is from 1985.',
      },
    ],
  },
  {
    id: 'schools', name: 'Plants on the school menu', image: ['building', 'SCHOOL'],
    text: 'Farms next to Crops −{laws.schools} steps',
    real: [
      {
        region: 'europe', source: 'schoolsFR',
        text: 'Every school canteen in France serves a vegetarian menu once a week.',
      },
      {
        region: 'eastasia', source: 'schoolsTW',
        text: 'City schools in Taichung, Taiwan, have a vegetarian lunch day every week.',
      },
      {
        region: 'northamerica', source: 'schoolsUS',
        text: 'Schools in Illinois make a plant-based lunch for every pupil who asks for it in time.',
      },
      {
        region: 'southamerica', source: 'schoolsCL',
        text: 'Chile planned one day a week without animal products in the meals it pays for at secondary schools.',
      },
    ],
  },
  {
    id: 'change', name: 'Money to change', image: ['building', 'PARTNER'],
    text: 'Partner levels :SIGNUPS:−{laws.change%}',
    real: [
      {
        region: 'europe', source: 'changeDK',
        text: 'Denmark has a fund that helps plant-based food grow.',
      },
      {
        region: 'europe', source: 'changeNL',
        text: 'The Netherlands pays livestock farmers who want to stop. More than 1,500 of them asked for it.',
      },
      {
        region: 'eastasia', source: 'changeKR',
        text: 'South Korea pays dog farms to close, before a ban in 2027. Most of them already have.',
      },
      {
        region: 'northamerica', source: 'changeUS',
        text: 'North Carolina pays pig farmers who stop on land that floods.',
      },
    ],
  },
  {
    id: 'nature', name: 'Paid for nature', image: ['building', 'FOREST'],
    text: 'Forests, Sanctuaries, Reserves +{laws.nature%}',
    real: [
      {
        region: 'centralamerica', source: 'natureCR',
        text: 'Costa Rica pays people to protect the forest on their land, or to plant one. It began in 1997.',
      },
      {
        region: 'europe', source: 'natureEU',
        text: 'By 2030 the European Union must be restoring nature on a fifth of its land and sea.',
      },
      {
        region: 'eastasia', source: 'natureCN',
        text: 'In 1999 China began to pay farmers who turned their fields into forest or grassland.',
      },
      {
        region: 'africa', source: 'natureZA',
        text: 'South Africa pays people without a job to clear foreign plants that use up the water.',
      },
      {
        region: 'southasia', source: 'natureIN',
        text: 'In Meghalaya, India, forest owners are paid when they promise to protect their trees for 30 years.',
      },
    ],
  },
  {
    id: 'hubs', name: 'No new mega farms', image: ['building', 'hub'],
    text: 'Industrial hubs listen without an Advisor',
    real: [
      {
        region: 'europe', source: 'hubsES',
        text: 'A new cattle farm in Spain can have no more than about 725 dairy cows.',
      },
      {
        region: 'northamerica', source: 'hubsUS',
        text: 'North Carolina has not allowed new pig farms with open lakes of manure since 1997.',
      },
      {
        region: 'eastasia', source: 'hubsCN',
        text: 'China allows no livestock farms close to drinking water, nature reserves or crowded towns.',
      },
    ],
  },
  {
    id: 'rivers', name: 'A river has rights', image: ['building', 'WETLAND'],
    text: 'Animals for a photo :photo:+{laws.rivers%}',
    real: [
      {
        region: 'southamerica', source: 'riversEC',
        text: 'Nature has rights of its own in Ecuador. They have been in the constitution since 2008.',
      },
      {
        region: 'oceania', source: 'riversNZ',
        text: 'The Whanganui River in New Zealand became a person by law in 2017. Two guardians speak for it.',
      },
      {
        region: 'southasia', source: 'riversBD',
        text: 'The High Court of Bangladesh called all rivers legal persons in 2019. It is hard to put into practice.',
      },
      {
        region: 'africa', source: 'riversUG',
        text: 'The law in Uganda says that nature has the right to exist.',
      },
      {
        region: 'europe', source: 'riversES',
        text: 'The Mar Menor, a salt lagoon in Spain, got rights in 2022.',
      },
    ],
  },
];

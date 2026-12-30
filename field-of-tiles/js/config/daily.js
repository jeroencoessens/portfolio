/**
 * Friends with a story, a question a day and small goals.
 * The stories are made up. Every fact has a source from facts.js.
 */

/** `number` is the entry under `daily` in economy.js. */
export const GOALS = {
  FREE: { number: 'freeGoal', icon: 'liberate', name: 'Free', text: 'Free {n} tiles', one: 'Free a tile' },
  BUILD: { number: 'buildGoal', icon: 'build', name: 'Build', text: 'Build {n} times', one: 'Build something' },
  GROW: {
    number: 'growGoal', icon: 'partner', name: 'Grow', text: 'Grow Partners {n} levels', one: 'Grow a Partner one level',
  },
  PHOTO: { number: 'photoGoal', icon: 'photo', name: 'Photo', text: 'Photograph {n} animals', one: 'Photograph an animal' },
};

export const goalText = ({ kind, target }) =>
  (target === 1 ? GOALS[kind].one : GOALS[kind].text.replace('{n}', target));

/** Animals from the farms you freed. A visit tells the next part of the story. */
export const FRIENDS = [
  { id: 'olive', name: 'Olive', animal: 'chicken', story: [
    {
      text: 'Olive has never been outside before. She finds dry sand and rolls in it until she is grey all over.',
      source: 'dust',
      fact: 'Hens bathe in dust. When it has been a while, they start sooner and bathe longer.',
    },
    {
      text: 'Olive is missing this morning. You find her in an old basket in the shed, very pleased with herself.',
      source: 'nest',
      fact: 'The closer a hen is to laying, the harder she works to reach a sheltered nest.',
    },
    {
      text: 'A school sent three eggs that are about to hatch. Olive sits down on them and starts to talk.',
      source: 'hatch',
      fact: 'The day before they hatch, chicks call from inside the egg. The hen answers, or settles on the nest.',
    },
    {
      text: 'Olive found a strawberry. She does not eat it. She calls, and three small chicks come running.',
      source: 'hatch',
      fact: 'When a hen finds food, she calls fast and high and pecks at it, so her chicks come and eat.',
    },
    {
      text: 'Olive used to hide when you came. Today she walks up to you and sits down on your foot.',
      source: 'calm',
      fact: 'Hens that slowly got used to one person kept a calmer, paler face when that person was near.',
    },
  ] },
  { id: 'basil', name: 'Basil', animal: 'pig', story: [
    {
      text: 'Basil stays in the doorway. The field is bigger than anything he knows. Then he sees the mud.',
      source: 'mud',
      fact: 'Pigs hardly sweat. They roll in mud to cool down, and perhaps because it feels good.',
    },
    {
      text: 'You call “Basil!”, and someone grunts back from behind the apple tree.',
      source: 'called',
      fact: 'Pigs can learn their own call, like a name. Sows still answered to theirs six weeks later.',
    },
    {
      text: 'Basil has learned to open the gate. He looks at you as if he is waiting for something nice to hear.',
      source: 'cursor',
      fact: 'Four pigs learned to steer a cursor on a screen with their snouts. When the treat machine broke, praise was enough to go on.',
    },
    {
      text: 'Rosie, who came last week, is expecting piglets. Basil brings her straw, one mouthful at a time.',
      source: 'sow',
      fact: 'Before she gives birth, a sow has a strong inborn urge to build a nest for her piglets.',
    },
    {
      text: 'Basil drops down next to you and closes his eyes. You know what to do.',
      source: 'belly',
      fact: 'When someone they knew stroked their belly, two in three pigs lay down, mostly with their eyes closed.',
    },
  ] },
  { id: 'clover', name: 'Clover', animal: 'cow', story: [
    {
      text: 'Clover keeps looking at the gate, as if someone is still missing.',
      source: 'herd',
      fact: 'Cows that grew up together stay close. They eat and rest side by side more often.',
    },
    {
      text: 'You scratch her neck. Slowly her ears drop, and for a while she forgets the gate.',
      source: 'ears',
      fact: 'While they are stroked, cows let their ears hang loose or point backwards.',
    },
    {
      text: 'You tell Clover about your day. She leans in with her whole neck.',
      source: 'voice',
      fact: 'Young cows stretch their necks when you stroke them. A live voice seems to relax them more than a recording.',
    },
    {
      text: 'The broom is gone. Clover has it, and she looks very busy.',
      source: 'broom',
      fact: 'Veronika, a cow in Austria, scratches herself with a broom. She picks the bristles or the handle, depending on the spot.',
    },
    {
      text: 'A trailer stops at the gate. It is Daisy, who grew up with Clover, and she brought a calf. All three of them run.',
      source: 'calves',
      fact: 'Calves that live with a companion or a group play more than calves that are kept alone.',
    },
  ] },
];

/** `answer` is the place in the list of options, starting at 0. */
export const QUESTIONS = [
  {
    id: 'calories',
    ask: 'Livestock uses about 80% of all farmland. How much of our calories does it give back?',
    options: ['17%', '45%', '80%'],
    answer: 0,
    text: 'Only 17% of the calories. That counts meat, dairy and farmed fish.',
    source: 'land',
  },
  {
    id: 'regrowth',
    ask: 'Farming stops, and a tropical forest grows back. How far has it recovered after 20 years?',
    options: ['38%', '78%', '98%'],
    answer: 1,
    text: 'On average it is back to 78% of old forest, for example in its soil and height. The full mix of species takes more than a century.',
    source: 'regrowth',
  },
  {
    id: 'chickens', ask: 'How many chickens are slaughtered on an average day?',
    options: ['2 million', '20 million', '202 million'], answer: 2,
    text: 'About 202 million, every day of the year 2021.', source: 'slaughter',
  },
  {
    id: 'wolves',
    ask: 'How did the number of wolves in Europe change in the ten years up to 2022?',
    options: ['58% more', 'No change', '58% fewer'], answer: 0, text: 'There were 58% more: at least 21,500 wolves.',
    source: 'wolves',
  },
  {
    id: 'shrink',
    ask: 'If everyone ate plants, how much less farmland would we need?',
    options: ['25% less', '50% less', '75% less'],
    answer: 2,
    text: 'About 75% less: 1 billion hectares instead of about 4.1.',
    source: 'diets',
  },
  {
    id: 'bison',
    ask: 'A hundred years ago, European bison only lived in captivity. How many were wild in 2019?',
    options: ['About 600', 'Over 6,200', 'Over 62,000'],
    answer: 1,
    text: 'Over 6,200, up from about 1,800 in 2003. People protected them and brought them back.',
    source: 'bison',
  },
  {
    id: 'mammals',
    ask: 'Put all mammals on a scale. How much of the weight still lives in the wild?',
    options: ['5%', '25%', '45%'],
    answer: 0,
    text: 'Only 5%. Livestock and pets are 59%, and people are 36%.',
    source: 'biomass',
  },
  {
    id: 'day',
    ask: 'How much land does one day of eating plants save, compared with an average day with meat?',
    options: ['1 m²', '7 m²', '70 m²'],
    answer: 1,
    text: 'About 7 m² of farmland, used for one year, and 4.5 kg of greenhouse gas. The study looked at people in the UK.',
    source: 'plants',
  },
  {
    id: 'livestock',
    ask: 'All land for livestock, with the fields for its feed, is as large as …',
    options: ['Europe', 'Africa', 'All of the Americas'],
    answer: 2,
    text: 'About 38 million km², as much as North and South America together.',
    source: 'land',
  },
  {
    id: 'emissions', ask: 'How much of all greenhouse gas comes from food?', options: ['6%', '26%', '56%'], answer: 1,
    text: 'About 26%. Animal products make up about half of that.',
    source: 'emissions',
  },
  {
    id: 'lynx',
    ask: 'In 2002, fewer than 100 Iberian lynxes were left. How many were there in 2025?',
    options: ['263', '963', '2,663'], answer: 2, text: 'There were 2,663 in Spain and Portugal.', source: 'lynx',
  },
  {
    id: 'choice',
    ask: 'A canteen makes the plant-based meal the standard. You can still ask for meat. What happens?',
    options: ['54% less meat', 'No change', 'A little more meat'],
    answer: 0,
    text: 'On average people chose 54% less meat. That is the average of 12 trials.',
    source: 'choice',
  },
  {
    id: 'china',
    ask: 'Crops that people eat directly cover about as much land as …',
    options: ['France', 'China', 'Africa'],
    answer: 1,
    text: 'China: about 10 million km². Fields for animal feed are not in that number.',
    source: 'land',
  },
  {
    id: 'birds',
    ask: 'And now all birds. How much of their weight is poultry?',
    options: ['31%', '51%', '71%'],
    answer: 2,
    text: 'About 71%, and wild birds are 29%. These are rough estimates.',
    source: 'biomass',
  },
  {
    id: 'year',
    ask: 'How much farmland does a whole year of eating plants keep free?',
    options: ['One tennis court', 'Ten tennis courts', 'A hundred of them'],
    answer: 1,
    text: 'About 2,500 m², almost ten tennis courts. That is our own sum: 365 times the 7 m² of one day.',
    source: 'plants',
  },
  {
    id: 'protein',
    ask: 'And how much of our protein comes from meat, dairy and farmed fish?',
    options: ['18%', '38%', '78%'], answer: 1, text: 'About 38%. The rest already comes from plants.', source: 'land',
  },
  {
    id: 'factory', ask: 'How many farmed land animals live in factory farms?', options: ['24%', '54%', '74%'],
    answer: 2,
    text: 'An estimated 74%. The exact share is uncertain, because many countries do not report it.',
    source: 'factory',
  },
];

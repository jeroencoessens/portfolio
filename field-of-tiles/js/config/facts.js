/**
 * Figures and sources. Checked against the live pages in December 2026.
 * Our World in Data content is licensed CC BY.
 */
export const SOURCES = {
  land: {
    title: 'Half of the world’s habitable land is used for agriculture',
    by: 'Hannah Ritchie and Max Roser, Our World in Data',
    url: 'https://ourworldindata.org/global-land-for-agriculture',
    note: 'Based on UN FAO data and Poore & Nemecek (2018). The biggest uncertainty is how much rangeland counts as grazed.',
  },
  emissions: {
    title: 'Food production is responsible for one-quarter of the world’s greenhouse gas emissions',
    by: 'Hannah Ritchie, Our World in Data',
    url: 'https://ourworldindata.org/food-ghg-emissions',
    note: 'Based on Poore & Nemecek (2018).',
  },
  diets: {
    title: 'If the world adopted a plant-based diet, we would reduce global agricultural land use from 4 to 1 billion hectares',
    by: 'Hannah Ritchie, Our World in Data',
    url: 'https://ourworldindata.org/land-use-diets',
    note: 'Based on Poore & Nemecek (2018).',
  },
  biomass: {
    title: 'Almost all of the world’s mammal biomass is humans and livestock',
    by: 'Our World in Data',
    url: 'https://ourworldindata.org/wild-mammals-birds-biomass',
    note: 'Based on Greenspoon et al. (2023) and Bar-On et al. (2018). Bird figures are uncertain.',
  },
  slaughter: {
    title: 'How many animals get slaughtered every day?',
    by: 'Our World in Data',
    url: 'https://ourworldindata.org/how-many-animals-get-slaughtered-every-day',
    note: 'UN FAO figures for 2021.',
  },
  factory: {
    title: 'How many animals are factory-farmed?',
    by: 'Our World in Data',
    url: 'https://ourworldindata.org/how-many-animals-are-factory-farmed',
    note: 'Sentience Institute estimates, with significant uncertainty.',
  },
};

/** Land use in million km2. */
export const LAND = {
  livestock: 38, crops: 10, forest: 40, shrub: 14, cities: 1, glaciers: 14, barren: 20,
};
/** Chart colours, checked for colour blindness on the dark panel. Cities stay grey: they are only 1%. */
export const LAND_ROWS = [
  { id: 'livestock', name: 'Livestock', note: 'Grazing land and animal feed', color: '#f0434f' },
  { id: 'crops', name: 'Crops', note: 'For people, not feed', color: '#29a38f' },
  { id: 'forest', name: 'Forest', color: '#3c7231' },
  { id: 'shrub', name: 'Shrub', color: '#a68730' },
  { id: 'cities', name: 'Cities and roads', color: '#8b8f80' },
];

/** What the red tiles stand for when none are freed yet. */
export const TOTAL_FARM_KM2 = 38_000_000;
/**
 * 7.2 billion tonnes CO2e a year. Our World in Data does not print this number.
 * It follows from its shares: 52.3 bn total x 26% food x (31% livestock and
 * fisheries + 6% feed + 16% land use for livestock).
 */
export const TOTAL_FARM_CO2E = 52.3e9 * 0.26 * (0.31 + 0.06 + 0.16);

/** Offered when `when` happens in the game. Never forced on the player. */
export const FACTS = [
  { id: 'half', when: 'start', source: 'land', title: 'Why is so much of this planet red?', text: 'Livestock takes up 38 million km² when you count both grazing land and the fields that grow animal feed. That is about as large as North and South America together.' },
  { id: 'share', when: 'gather', source: 'land', title: 'What do we get back for it?', text: 'Livestock uses about 80% of all farmland, but supplies only 17% of the world’s calories and 38% of its protein. That counts meat, dairy and farmed fish.' },
  { id: 'scale', when: 'freed', source: 'diets', title: 'How much could we give back?', text: 'If everyone ate plant-based, farmland could shrink from about 4.1 to 1 billion hectares. That is 75% less.' },
  { id: 'crops', when: 'CROPS', source: 'land', title: 'Would we need more cropland?', text: 'Crops grown directly for people cover about 10 million km², roughly the size of China. Fields that grow animal feed are counted under livestock.' },
  { id: 'forest', when: 'FOREST', source: 'land', title: 'How much forest is left?', text: 'Forests cover about 40 million km². That is only slightly more than the land we use for livestock.' },
  { id: 'hub', when: 'hub', source: 'factory', title: 'What is an industrial hub?', text: 'An estimated 74% of farmed land animals live in factory farms. The exact share is uncertain, because many countries do not report it.' },
  { id: 'rescued', when: 'animals', source: 'slaughter', title: 'How many animals is that?', text: 'On an average day in 2021, about 202 million chickens, 3.8 million pigs and 900,000 cows were slaughtered.' },
  { id: 'wild', when: 'species', source: 'biomass', title: 'Where did the wild animals go?', text: 'Wild mammals make up only 5% of all mammal biomass on Earth. Livestock and pets are 59%, and humans are 36%.' },
  { id: 'birds', when: 'photo', source: 'biomass', title: 'And the birds?', text: 'Poultry makes up about 71% of all bird biomass, and wild birds 29%. These bird figures are rough estimates.' },
  { id: 'emissions', when: 'NEW_TECH', source: 'emissions', title: 'What about the climate?', text: 'Food causes about 26% of greenhouse gas emissions. Livestock and fisheries, animal feed and the land used for livestock make up about half of that.' },
];

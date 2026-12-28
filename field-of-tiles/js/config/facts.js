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
  meat: {
    title: 'More than 80 billion land animals are slaughtered for meat every year',
    by: 'Pablo Rosado, Our World in Data',
    url: 'https://ourworldindata.org/data-insights/billions-of-chickens-ducks-and-pigs-are-slaughtered-for-meat-every-year',
    note: 'UN FAO figures for 2022. Without fish, the male chicks of the egg industry and animals nobody counted.',
  },
  carbon: {
    title: 'What are the carbon opportunity costs of our food?',
    by: 'Hannah Ritchie, Our World in Data',
    url: 'https://ourworldindata.org/carbon-opportunity-costs-food',
    note: 'Based on Hayek and others (2020), who found 332 to 547 billion tonnes, depending on what we eat.',
  },
  car: {
    title: 'Greenhouse Gas Emissions from a Typical Passenger Vehicle',
    by: 'US EPA',
    url: 'https://www.epa.gov/greenvehicles/greenhouse-gas-emissions-typical-passenger-vehicle',
    note: 'A car that drives 18,500 km a year.',
  },
  countries: {
    title: 'Surface area of countries',
    by: 'World Bank',
    url: 'https://data.worldbank.org/indicator/AG.SRF.TOTL.K2',
    note: 'Figures for 2021, from the UN FAO.',
  },
  factory: {
    title: 'How many animals are factory-farmed?',
    by: 'Our World in Data',
    url: 'https://ourworldindata.org/how-many-animals-are-factory-farmed',
    note: 'Sentience Institute estimates, with significant uncertainty.',
  },
  plants: {
    title: 'Vegans, vegetarians, fish-eaters and meat-eaters in the UK show discrepant environmental impacts',
    by: 'Scarborough and others, Nature Food, 2023',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10365988/',
    note: 'Compared with people who eat 50 to 99 grams of meat a day. The sums are ours.',
  },
  choice: {
    title: 'Changing the default choice should be the default nudge',
    by: 'Faunalytics, 2025',
    url: 'https://faunalytics.org/changing-the-default-choice-should-be-the-default-nudge/',
    note: 'About a study by Schäufele-Elbers and others.',
  },
  regrowth: {
    title: 'Multidimensional tropical forest recovery',
    by: 'Poorter and others, Science, 2021',
    url: 'https://edepot.wur.nl/561095',
    note: 'From 77 places, with large differences: 33% to 100% after 20 years.',
  },
  wolves: {
    title: 'Wolves make a rapid recovery in Europe',
    by: 'PLOS on EurekAlert!, 2025',
    url: 'https://www.eurekalert.org/news-releases/1077165',
    note: 'About a study by Di Bernardi and others.',
  },
  bison: {
    title: 'European bison recovering, 31 species declared Extinct',
    by: 'IUCN, 2020',
    url: 'https://iucn.org/news/species/202012/european-bison-recovering-31-species-declared-extinct-iucn-red-list',
    note: 'News about the Red List.',
  },
  lynx: {
    title: 'La población de lince ibérico alcanzó los 2.663 ejemplares en 2025',
    by: 'Spanish environment ministry, 2026',
    url: 'https://www.miteco.gob.es/es/prensa/ultimas-noticias/2026/junio/la-poblacion-de-lince-iberico-alcanzo-los-2-663-ejemplares-en-20.html',
    note: 'In Spanish.',
  },
  // Behind the stories of the friends in daily.js. Many of these studies are small, so the notes say how small.
  dust: {
    title: 'Motivation to dust-bathe of laying hens housed in cages and in aviaries',
    by: 'Colson and others, Animal, 2007',
    url: 'https://www.cambridge.org/core/product/8B5994AC52D75CB3C4131867D5B74506/core-reader',
    note: 'Other studies found the same need.',
    about: 'animals',
  },
  nest: {
    title: 'The value of environmental resources to domestic hens: a comparison of the work-rate for food and for nests as a function of time',
    by: 'Cooper and Appleby, Animal Welfare, 2003',
    url: 'https://www.cambridge.org/core/journals/animal-welfare/article/abs/value-of-environmental-resources-to-domestic-hens-a-comparison-of-the-workrate-for-food-and-for-nests-as-a-function-of-time/1838B71C4AA4E23A69F864053555E5EA',
    note: 'One study with 12 hens.',
    about: 'animals',
  },
  hatch: {
    title: 'Influences of maternal care on chicken welfare',
    by: 'Edgar and others, Animals, 2016',
    url: 'https://www.mdpi.com/2076-2615/6/1/2',
    note: 'A review. Some of the studies in it are small and old.',
    about: 'animals',
  },
  calm: {
    title: 'Emotion can also cause chickens to get red in the face',
    by: 'INRAE, 2024',
    url: 'https://www.inrae.fr/en/news/emotion-can-also-cause-chickens-get-red-face',
    note: 'One small study: two groups of 13 hens, for five weeks.',
    about: 'animals',
  },
  mud: {
    title: 'Wallowing in mud is more than just temperature control',
    by: 'Phys.org, 2011',
    url: 'https://phys.org/news/2011-05-wallowing-mud-temperature.html',
    note: 'About a review by Marc Bracke. The cooling is certain, the pleasure only likely.',
    about: 'animals',
  },
  called: {
    title: 'Learning performance of gestating sows called to the feeder',
    by: 'Kirchner and others, Applied Animal Behaviour Science, 2014',
    url: 'https://agris.fao.org/search/fr/records/67a0b09b20478411b0261583',
    note: 'With 62 sows.',
    about: 'animals',
  },
  cursor: {
    title: 'Acquisition of a joystick-operated video task by pigs',
    by: 'Croney and Boysen, Frontiers in Psychology, 2021',
    url: 'https://www.frontiersin.org/articles/10.3389/fpsyg.2021.631755/full',
    note: 'Four pigs. All four did better than chance, but only on the easiest targets.',
    about: 'animals',
  },
  sow: {
    title: 'Benefits of prepartum nest-building behaviour on parturition and lactation in sows',
    by: 'Yun and Valros, Asian-Australasian Journal of Animal Sciences, 2015',
    url: 'https://www.animbiosci.org/journal/view.php?doi=10.5713/ajas.15.0174',
    note: 'A review.',
    about: 'animals',
  },
  belly: {
    title: 'Behavioural and oxytocin responses to abdominal stroking in pigs housed under different levels of social contact',
    by: 'Seddaiu and others, Frontiers in Veterinary Science, 2026',
    url: 'https://www.frontiersin.org/articles/10.3389/fvets.2026.2047263/full',
    note: '55 of 83 pigs lay down.',
    about: 'animals',
  },
  herd: {
    title: 'Long-term familiarity creates preferred social partners in dairy cows',
    by: 'Gutmann and others, Applied Animal Behaviour Science, 2015',
    url: 'https://vuzv.cz/en/publications/long-term-familiarity-creates-preferred-social-partners-in-dairy-cows',
    note: 'One study with 12 cows.',
    about: 'animals',
  },
  ears: {
    title: 'Study shows how cows reveal feelings using their ears',
    by: 'World Animal Protection on Phys.org, 2014',
    url: 'https://phys.org/news/2014-12-cows-reveal-ears.html',
    note: 'About a study with 13 cows. Ears alone do not prove a mood.',
    about: 'animals',
  },
  voice: {
    title: 'Talking to cows: reactions to different auditory stimuli during gentle human-animal interactions',
    by: 'Lange and others, Frontiers in Psychology, 2020',
    url: 'https://www.frontiersin.org/articles/10.3389/fpsyg.2020.579346/full',
    note: 'With 28 young cows.',
    about: 'animals',
  },
  broom: {
    title: 'Austrian cow shows first case of flexible, multi-purpose tool use in cattle',
    by: 'Cell Press on EurekAlert!, 2026',
    url: 'https://www.eurekalert.org/news-releases/1111891',
    note: 'About one cow, not about all cows.',
    about: 'animals',
  },
  calves: {
    title: 'Impact of early social housing on the play behavior of neonatal and post-weaning dairy calves',
    by: 'McKay and others, Frontiers in Veterinary Science, 2025',
    url: 'https://www.frontiersin.org/articles/10.3389/fvets.2025.1683861/full',
    note: 'With 96 calves. After weaning there was no difference.',
    about: 'animals',
  },
  // Behind the stories of the farmers in farmers.js. The notes say who is speaking.
  stories: {
    title: 'Reducing Exclusionary Attitudes through Interpersonal Conversation: Evidence from Three Field Experiments',
    by: 'Kalla and Broockman, American Political Science Review, 2020',
    url: 'https://www.cambridge.org/core/journals/american-political-science-review/article/reducing-exclusionary-attitudes-through-interpersonal-conversation-evidence-from-three-field-experiments/4AA5B97806A4CAFBAB0651F5DAD8F223',
    note: 'With 6,869 voters in the United States. About prejudice, not about farming, and the effect was small.',
    about: 'farmers',
  },
  transfarm: {
    title: 'Lessons From Successful “Transfarmations”',
    by: 'Faunalytics, 2024',
    url: 'https://faunalytics.org/lessons-from-successful-transfarmations/',
    note: 'About a study by Salliou. The stories come from organisations that help farmers change, so failures are missing.',
    about: 'farmers',
  },
  niger: {
    title: 'Farmer Managed Natural Regeneration',
    by: 'United Nations, Sustainable Development',
    url: 'https://sdgs.un.org/partnerships/farmer-managed-natural-regeneration',
    note: 'With numbers from the World Resources Institute.',
    about: 'farmers',
  },
  lentils: {
    title: 'India’s Quiet “Pulses Revolution” To Serve 100% Homegrown Dal',
    by: 'ICRISAT, 2026',
    url: 'https://isscanews.icrisat.org/indias-quiet-pulses-revolution-to-serve-100-homegrown-dal',
    note: 'About a promise by the government. It is too early to say how it works out.',
    about: 'farmers',
  },
  springs: {
    title: 'Where it all began: the forest that grew out of a dream',
    by: 'Instituto Terra',
    url: 'https://institutoterra.org/where-it-all-began-the-forest-that-grew-out-of-a-dream/?lang=en',
    note: 'The numbers are their own.',
    about: 'farmers',
  },
  plantfund: {
    title: 'Danish Government Adds $22M to National Plant-Based Food Fund for 2027',
    by: 'Green Queen, 2026',
    url: 'https://www.greenqueen.com.hk/denmark-government-plantefonden-plant-based-food-grant-fund-2027/',
    note: 'A news site about plant-based food.',
    about: 'farmers',
  },
  rangers: {
    title: 'Indigenous Rangers & IPAs',
    by: 'Country Needs People, 2026',
    url: 'https://www.countryneedspeople.org.au/indigenous_rangers_ipas',
    note: 'A non-profit that works with the rangers.',
    about: 'farmers',
  },
  tofu: {
    title: 'Traditional tofu-making techniques power industry growth in China’s Huainan',
    by: 'Xinhua on People’s Daily Online, 2025',
    url: 'https://en.people.cn/n3/2025/0619/c90000-20329878.html',
    note: 'Chinese state media.',
    about: 'farmers',
  },
  mushrooms: {
    title: 'They Once Worked in Factory Farming. Not Anymore.',
    by: 'Modern Farmer, 2024',
    url: 'https://modernfarmer.com/2024/05/they-once-worked-in-factory-farming-not-anymore/',
    note: 'Conversations with people who left.',
    about: 'farmers',
  },
  cages: {
    title: 'End the Cage Age',
    by: 'European Commission, 2026',
    url: 'https://food.ec.europa.eu/animals/animal-welfare/eci/eci-end-cage-age_en',
    note: 'A proposal: the European Parliament and the member states still have to agree.',
    about: 'farmers',
  },
  costarica: {
    title: 'Payments for Environmental Services Program, Costa Rica',
    by: 'United Nations Climate Change',
    url: 'https://unfccc.int/ru/node/256478',
    note: 'With numbers from 1997 to 2019. The menu around the text is in Russian.',
    about: 'farmers',
  },
  alfalfa: {
    title: 'Saudi Arabia tightens curbs on water-intensive fodder cultivation',
    by: 'Arab News, 2026',
    url: 'https://www.arabnews.pk/saudi-arabia/saudi-arabia-tightens-curbs-on-water-intensive-fodder-cultivation-3009742',
    note: 'With numbers from Estidama, a national research centre.',
    about: 'farmers',
  },
  herdaway: {
    title: 'Former dairy farmers with change of heart bringing oat drink to Midlands',
    by: 'Animal Aid, 2021',
    url: 'https://www.animalaid.org.uk/news/former-dairy-farmers-with-change-of-heart-bringing-oat-drink-to-midlands/',
    note: 'An animal rights organisation.',
    about: 'farmers',
  },
  tempelist: {
    title: 'Decision of the Intergovernmental Committee: 21.COM 7.b.6',
    by: 'UNESCO, 2026',
    url: 'https://ich.unesco.org/en/Decisions/21.COM/7.b.6',
    note: 'The decision to add tempe to the list.',
    about: 'farmers',
  },
  tempe: {
    title: 'Tempeh’s journey, from Javanese kitchens to UNESCO heritage desk',
    by: 'The Jakarta Post on Asia News Network, 2026',
    url: 'https://asianews.network/tempehs-journey-from-javanese-kitchens-to-unesco-heritage-desk/',
    note: 'Written half a year before the decision.',
    about: 'farmers',
  },
  saiga: {
    title: 'Altyn Dala Conservation Initiative',
    by: 'RSPB, 2025',
    url: 'https://www.rspb.org.uk/helping-nature/what-we-do/protecting-species-and-habitats/international/altyn-dala-conservation-initiative',
    note: 'The RSPB is one of the partners in this project.',
    about: 'farmers',
  },
  subsidies: {
    title: 'How EU farm subsidies favour high-emission animal products',
    by: 'Leiden University, 2024',
    url: 'https://universiteitleiden.nl/en/news/2024/04/how-eu-farm-subsidies-favour-high-emission-animal-products',
    note: 'About a study by Kortleve and others in Nature Food.',
    about: 'farmers',
  },
  birches: {
    title: 'The Forests of Iceland',
    by: 'Guide to Iceland, 2026',
    url: 'https://guidetoiceland.is/nature-info/the-forests-of-iceland',
    note: 'A travel company. It does not say which studies its numbers come from.',
    about: 'farmers',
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

/**
 * All livestock farming on Earth, in a year. The red tiles stand for this when none are freed yet.
 * Our World in Data does not print the 7.2 billion tonnes CO2e. They follow from its shares: 52.3 bn
 * in total x 26% food x (31% livestock and fisheries + 6% feed + 16% land use for livestock).
 */
export const LIVESTOCK = { km2: 38e6, animals: 83e9, co2e: 52.3e9 * 0.26 * (0.31 + 0.06 + 0.16) };
export const CAR_CO2E = 4.6; // tonnes a year

/** Countries by size in km2, to compare with. From all parts of the world, and always a small step apart. */
export const COUNTRIES = [
  ['Mauritius', 2007], ['Luxembourg', 2590], ['Cabo Verde', 4030], ['Brunei', 5770], ['Cyprus', 9250], ['Jamaica', 10990], ['Montenegro', 13810], ['Fiji', 18270], ['Slovenia', 20480],
  ['Rwanda', 26340], ['Belgium', 30689], ['Bhutan', 38390], ['Denmark', 42920], ['Costa Rica', 51100], ['Sri Lanka', 65610], ['Ireland', 70280], ['Austria', 83879], ['Portugal', 92230],
  ['Cuba', 109880], ['Greece', 131960], ['Nepal', 147180], ['Uruguay', 176220], ['Senegal', 196710], ['Ghana', 238533], ['New Zealand', 267710], ['the Philippines', 300000], ['Viet Nam', 331345],
  ['Japan', 377974], ['Cameroon', 475442], ['Spain', 505965], ['Madagascar', 587295], ['Chile', 757270], ['Nigeria', 923770], ['Egypt', 1001450], ['Colombia', 1140619], ['Peru', 1285220],
  ['Mongolia', 1564116], ['Indonesia', 1916907], ['Mexico', 1960647], ['Algeria', 2381740], ['Argentina', 2780400], ['India', 3287260], ['Australia', 7741220], ['Brazil', 8515770], ['the United States', 9831510],
];

/** The questions in the Data menu, by subject. */
export const TOPICS = { land: 'Land', animals: 'Animals', nature: 'Climate and nature', people: 'People' };
/** Offered when `when` happens in the game. Never forced on the player. */
export const FACTS = [
  { id: 'half', topic: 'land', when: 'start', source: 'land', title: 'Why is so much of this planet red?', text: 'Livestock takes up 38 million km² when you count both grazing land and the fields that grow animal feed. That is about as large as North and South America together.' },
  { id: 'share', topic: 'land', when: 'gather', source: 'land', title: 'What do we get back for it?', text: 'Livestock uses about 80% of all farmland, but supplies only 17% of the world’s calories and 38% of its protein. That counts meat, dairy and farmed fish.' },
  { id: 'scale', topic: 'land', when: 'freed', source: 'diets', title: 'How much could we give back?', text: 'If everyone ate plant-based, farmland could shrink from about 4.1 to 1 billion hectares. That is 75% less.' },
  { id: 'crops', topic: 'land', when: 'CROPS', source: 'land', title: 'Would we need more cropland?', text: 'Crops grown directly for people cover about 10 million km², roughly the size of China. Fields that grow animal feed are counted under livestock.' },
  { id: 'forest', topic: 'land', when: 'FOREST', source: 'land', title: 'How much forest is left?', text: 'Forests cover about 40 million km². That is only slightly more than the land we use for livestock.' },
  { id: 'hub', topic: 'animals', when: 'hub', source: 'factory', title: 'What is an industrial hub?', text: 'An estimated 74% of farmed land animals live in factory farms. The exact share is uncertain, because many countries do not report it.' },
  { id: 'rescued', topic: 'animals', when: 'animals', source: 'slaughter', title: 'How many animals is that?', text: 'On an average day in 2021, about 202 million chickens, 3.8 million pigs and 900,000 cows were slaughtered.' },
  { id: 'year', topic: 'animals', source: 'meat', title: 'And in a whole year?', text: 'About 83 billion land animals were killed for meat in 2022, most of them chickens. Fish and the male chicks of the egg industry are not in that number.' },
  { id: 'wild', topic: 'animals', when: 'species', source: 'biomass', title: 'Where did the wild animals go?', text: 'Wild mammals make up only 5% of all mammal biomass on Earth. Livestock and pets are 59%, and humans are 36%.' },
  { id: 'birds', topic: 'animals', when: 'photo', source: 'biomass', title: 'And the birds?', text: 'Poultry makes up about 71% of all bird biomass, and wild birds 29%. These bird figures are rough estimates.' },
  { id: 'regrowth', topic: 'nature', when: 'grown', source: 'regrowth', title: 'How fast does nature come back?', text: 'After 20 years without farming, tropical forests are back to 78% of old forest on average, for example in their soil and height. The full mix of species takes more than a century. This planet is quicker: here an hour stands for about a year.' },
  { id: 'talking', topic: 'people', when: 'talked', source: 'stories', title: 'Does talking really help?', text: 'In one study, arguments alone changed nothing. When people also listened to each other’s stories without judging, there was a small effect that lasted at least four months. The talks were about prejudice, not about farming.' },
  { id: 'emissions', topic: 'nature', when: 'NEW_TECH', source: 'emissions', title: 'What about the climate?', text: 'Food causes about 26% of greenhouse gas emissions. Livestock and fisheries, animal feed and the land used for livestock make up about half of that.' },
  { id: 'trees', topic: 'nature', source: 'carbon', title: 'What if the trees came back?', text: 'If the whole world ate plant-based, wild land and trees could return. By 2050 they could take up about 547 billion tonnes of CO₂. That is what we emit from fossil fuels in about 15 years.' },
];

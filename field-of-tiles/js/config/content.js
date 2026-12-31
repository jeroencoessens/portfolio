/** Names, texts and lists. Numbers that affect pacing are in economy.js, texts can show them: {income.interval}. */

export const GAME_TITLE = 'Field of Tiles';
export const GAME_QUESTION = 'How would you use the land on Earth?';

/** On screen. The id in the code is PITY. */
const INSIGHT = 'Insight';
const insight = INSIGHT.toLowerCase();

/** From what you use all the time to what you save. WAYS below says how you get and use them. */
export const RESOURCES = {
  SIGNUPS: {
    name: 'Signups',
    color: '#6db3ff',
    about: 'Support from residents. Builds places and grows your Partners.',
  },
  PITY: {
    name: INSIGHT,
    color: '#ffdb4d',
    about: 'What you learn from people, animals and places. Frees tiles, finds Partners and makes buildings better.',
  },
  VOTES: {
    name: 'Votes',
    color: '#ff9a5c',
    about: 'Political support. Passes laws, unlocks other looks and grows your Advisors.',
  },
  CREDITS: {
    name: 'Mission credits',
    color: '#c4a5f5',
    about: 'Rare: for missions, stars and what you do in real life. Unlock special looks, and find a Partner anywhere.',
  },
};

/**
 * How you get each of them and what it is for, the most important first: [icon, name, reason]. The reason is the one
 * in js/sim. The buildings that bring something come first by themselves.
 */
export const WAYS = {
  SIGNUPS: {
    from: [['tile', 'Red tiles', 'gather'], ['leaf', 'Wild places', 'wild'], ['today', 'Daily goals', 'goal']],
    to: [['build', 'Buildings', 'build'], ['partner', 'Partners', 'invest']],
  },
  PITY: {
    from: [
      ['talk', 'Talks', 'talk'], ['heart', 'Friends', 'visit'], ['today', 'Daily goals', 'goal'],
      ['tile', 'Peaceful tiles', 'learn'],
    ],
    to: [
      ['liberate', 'Free tiles', 'liberate'], ['up', 'Better buildings', 'improve'],
      ['partner', 'New Partners', 'build'], ['walk', 'Auto-walk', 'walk'],
    ],
  },
  VOTES: {
    from: [
      ['partner', 'Partner levels', 'levelup'], ['mission', 'Missions', 'mission'],
      ['liberate', 'Freed tiles', 'liberate'], ['act', 'Real actions', 'action'],
    ],
    to: [
      ['VOTES', 'Laws', 'law'], ['unlock', 'Other looks', 'look'], ['partner', 'New Partners', 'build'],
      ['partner', 'Advisor levels', 'invest'],
    ],
  },
  CREDITS: {
    from: [
      ['mission', 'Missions', 'mission'], ['star', 'Stars', 'star'], ['today', 'All daily goals', 'goal'],
      ['leaf', 'Plant-based meals', 'meal'], ['act', 'Real actions', 'action'],
      ['partner', 'Advisor levels', 'levelup'],
    ],
    to: [['unlock', 'Special looks', 'look'], ['partner', 'New Partners', 'build']],
  },
};

/** Everything you can build, in every look. The keys are also the models in view/models.js. */
export const BUILDINGS = {
  PARTNER: { name: 'Partner', about: 'Spreads your influence. Grows with :SIGNUPS:' },
  ADVISOR: { name: 'Advisor', about: 'Changes industrial hubs too. Grows with :VOTES:' },
  FOREST: { name: 'Forest', about: 'Wild land comes back on its own once grazing stops.' },
  BLOSSOM: { name: 'Blossom grove', about: 'Trees in bloom, loud with bees.' },
  AUTUMN: { name: 'Autumn wood', about: 'Birches and maples in warm colours.' },
  CROPS: { name: 'Crops', about: 'Food grown for people instead of animals.' },
  SUNFLOWERS: { name: 'Sunflowers', about: 'Seeds and oil, and a happy sight all summer.' },
  RICE: { name: 'Rice field', about: 'Young rice in shallow water.' },
  TOWNSHIP: { name: 'Township', about: 'Room for a community that lives with the land.' },
  SCHOOL: { name: 'School', about: 'Children learn here where food comes from.' },
  MARKET: { name: 'Market', about: 'Bread, beans and vegetables from close by.' },
  SANCTUARY: { name: 'Sanctuary', about: 'A safe home for rescued animals.' },
  DUCK_POND: { name: 'Duck pond', about: 'Ducks can finally swim here.' },
  MUD_BATH: { name: 'Mud bath', about: 'Cool mud and fresh straw for rescued pigs.' },
  RESERVE: { name: 'Reserve', about: 'Protected land with water and mixed woodland.' },
  WETLAND: { name: 'Wetland', about: 'Shallow water and reeds, full of birds.' },
  OLD_TREE: { name: 'Old tree', about: 'One very old tree, and everyone who lives in it.' },
  NEW_TECH: { name: 'New Tech', about: 'A food lab: plant-based and cultivated protein.' },
  VERTICAL_FARM: { name: 'Vertical farm', about: 'Salads and herbs, floor above floor.' },
  FERMENTERS: { name: 'Fermenters', about: 'Protein from tanks, brewed a bit like beer.' },
  MEADOW: { name: 'Meadow', about: 'Grass and flowers.' },
  THICKET: { name: 'Thicket', about: 'Shrubs and berries.' },
  WOODLAND: { name: 'Woodland', about: 'Young trees, close together.' },
};
/** The looks of a building. They cost and earn the same. What unlocks them is in economy.js. */
export const STYLES = {
  FOREST: ['FOREST', 'BLOSSOM', 'AUTUMN'],
  CROPS: ['CROPS', 'SUNFLOWERS', 'RICE'],
  TOWNSHIP: ['TOWNSHIP', 'SCHOOL', 'MARKET'],
  SANCTUARY: ['SANCTUARY', 'DUCK_POND', 'MUD_BATH'],
  RESERVE: ['RESERVE', 'WETLAND', 'OLD_TREE'],
  NEW_TECH: ['NEW_TECH', 'VERTICAL_FARM', 'FERMENTERS'],
};

/** Land left to nature, and how rare the animals are that it brings. */
export const WILD = { MEADOW: 'common', THICKET: 'uncommon', WOODLAND: 'rare' };

/** Buildings you walk around: distance from the middle of the tile, in world units. */
export const SOLID = { hub: 1.55, city: 1.6, PARTNER: 1.5, ADVISOR: 1.5, NEW_TECH: 1.5, TOWNSHIP: 1.6 };

/** Pictures in the build menu, in this order. Buildings that belong together share one. */
export const KINDS = [
  ['MEADOW', 'THICKET', 'WOODLAND'], ['FOREST'], ['CROPS'], ['PARTNER', 'ADVISOR'], ['SANCTUARY'], ['TOWNSHIP'],
  ['RESERVE'], ['NEW_TECH'],
];
export const BUILD_ORDER = KINDS.flat();

/** The models are in view/things.js. */
export const TRADES = { SAMPLE: 'Daily gift', CONVERT: 'Votes', CREDIT: 'Mission credit', BOX: 'Box', CRATE: 'Crates' };

export const VEHICLE_KINDS = {
  boat: { name: 'Boat', about: 'Fast on water, when you sprint.' },
  bus: { name: 'Bus', about: 'Fast on land, when you sprint.' },
  plane: { name: 'Plane', about: 'Flies anywhere, but helps no tiles from the air.' },
};

/** The models have the same names, see js/view/vehicles.js. */
export const VEHICLES = {
  sailboat: { kind: 'boat', name: 'Sailing boat' },
  camper: { kind: 'bus', name: 'Camper van' },
  sportplane: { kind: 'plane', name: 'Sport plane' },
  matatu: { kind: 'bus', name: 'Matatu' },
  felucca: { kind: 'boat', name: 'Felucca' },
  biplane: { kind: 'plane', name: 'Biplane' },
  junk: { kind: 'boat', name: 'Junk' },
  rickshaw: { kind: 'bus', name: 'Auto rickshaw' },
  outrigger: { kind: 'boat', name: 'Outrigger' },
  bushplane: { kind: 'plane', name: 'Bush plane' },
  schoolbus: { kind: 'bus', name: 'School bus' },
  camioneta: { kind: 'bus', name: 'Camioneta' },
  riverboat: { kind: 'boat', name: 'River boat' },
  skiplane: { kind: 'plane', name: 'Ski plane' },
};

/** Each gives you a vehicle once the farms around them are free. */
export const GUARDIANS = [
  { id: 'spain', name: 'Guardian of the Meseta', region: 'europe', lat: 40.3, lon: -5.3, vehicle: 'sailboat' },
  { id: 'sweden', name: 'Guardian of the North', region: 'europe', lat: 58.8, lon: 15.3, vehicle: 'camper' },
  { id: 'ukraine', name: 'Guardian of the Steppe', region: 'europe', lat: 49.4, lon: 31.7, vehicle: 'sportplane' },
  { id: 'rift', name: 'Guardian of the Rift Valley', region: 'africa', lat: -0.3, lon: 36.1, vehicle: 'matatu' },
  { id: 'nile', name: 'Guardian of the Nile', region: 'mena', lat: 13.2, lon: 32.7, vehicle: 'felucca' },
  { id: 'altai', name: 'Guardian of the Altai', region: 'siberia', lat: 51.5, lon: 85.5, vehicle: 'biplane' },
  { id: 'yangtze', name: 'Guardian of the Yangtze', region: 'eastasia', lat: 30.7, lon: 111.3, vehicle: 'junk' },
  { id: 'deccan', name: 'Guardian of the Deccan', region: 'southasia', lat: 17.4, lon: 77.5, vehicle: 'rickshaw' },
  { id: 'borneo', name: 'Guardian of Borneo', region: 'seasia', lat: 0, lon: 113.5, vehicle: 'outrigger' },
  { id: 'outback', name: 'Guardian of the Outback', region: 'oceania', lat: -24.5, lon: 134, vehicle: 'bushplane' },
  {
    id: 'plains', name: 'Guardian of the Great Plains', region: 'northamerica', lat: 41.5, lon: -99.5,
    vehicle: 'schoolbus',
  },
  {
    id: 'highlands', name: 'Guardian of the Highlands', region: 'centralamerica', lat: 14.9, lon: -91.3,
    vehicle: 'camioneta',
  },
  { id: 'amazon', name: 'Guardian of the Amazon', region: 'southamerica', lat: -3.4, lon: -61, vehicle: 'riverboat' },
  { id: 'tundra', name: 'Guardian of the Tundra', region: 'polar', lat: 64.8, lon: -147.7, vehicle: 'skiplane' },
];

/** Stops on the globe, and places to begin with a lot of red land around them. */
const city = (name, lat, lon) => ({ name, lat, lon, start: true });
/** Little red land here: only a stop. */
const stop = (name, lat, lon) => ({ name, lat, lon, start: false });
export const CITIES = {
  europe: [
    city('Vienna', 48.21, 16.37), city('Warsaw', 52.23, 21.01), city('Bern', 46.95, 7.45),
    city('Copenhagen', 55.68, 12.57), city('Helsinki', 60.17, 24.94), stop('Dublin', 53.35, -6.26),
    city('Lisbon', 38.72, -9.14), city('Madrid', 40.42, -3.7), city('Sofia', 42.7, 23.32),
    city('Kyiv', 50.45, 30.52), city('Bursa', 40.19, 29.06), city('Kazan', 55.79, 49.12),
  ],
  africa: [
    city('Kigali', -1.94, 30.06), city('Accra', 5.6, -0.19), city('Dakar', 14.72, -17.47),
    city('Lusaka', -15.39, 28.32), city('Windhoek', -22.56, 17.07), stop('Antananarivo', -18.88, 47.51),
  ],
  mena: [
    city('Khartoum', 15.5, 32.56), stop('Sanaa', 15.37, 44.19), stop('Amman', 31.95, 35.93),
    city('Erbil', 36.19, 44.01), city('Tabriz', 38.08, 46.29),
  ],
  siberia: [
    city('Astana', 51.17, 71.43), city('Bishkek', 42.87, 74.59), city('Ulan-Ude', 51.83, 107.58),
    city('Yakutsk', 62.03, 129.73),
  ],
  eastasia: [
    city('Ulaanbaatar', 47.89, 106.91), city('Chengdu', 30.57, 104.07), city('Harbin', 45.8, 126.53),
    city('Kunming', 25.04, 102.72), stop('Daejeon', 36.35, 127.38), stop('Sendai', 38.27, 140.87),
  ],
  southasia: [
    city('Kathmandu', 27.71, 85.32), city('Dhaka', 23.81, 90.41), city('Islamabad', 33.68, 73.05),
    city('Jaipur', 26.91, 75.79), stop('Colombo', 6.93, 79.86),
  ],
  seasia: [
    city('Phnom Penh', 11.56, 104.93), city('Da Lat', 11.94, 108.44), city('Samarinda', -0.5, 117.15),
    city('Bandar Seri Begawan', 4.9, 114.94), stop('Kuala Lumpur', 3.14, 101.69), stop('Cebu', 10.32, 123.9),
  ],
  oceania: [
    city('Canberra', -35.28, 149.13), city('Adelaide', -34.93, 138.6), city('Perth', -31.95, 115.86),
    city('Darwin', -12.46, 130.84), stop('Port Moresby', -9.44, 147.18), stop('Wellington', -41.29, 174.78),
  ],
  northamerica: [
    city('Ottawa', 45.42, -75.7), city('Edmonton', 53.55, -113.49), city('Denver', 39.74, -104.99),
    city('Sacramento', 38.58, -121.49), city('Austin', 30.27, -97.74), city('Nashville', 36.16, -86.78),
  ],
  centralamerica: [
    city('Guadalajara', 20.66, -103.35), city('Zacatecas', 22.77, -102.58), city('Oaxaca', 17.07, -96.73),
    city('Panama City', 8.98, -79.52), stop('Guatemala City', 14.63, -90.51), stop('Managua', 12.11, -86.24),
    stop('San José', 9.93, -84.08), stop('Santo Domingo', 18.49, -69.93),
  ],
  southamerica: [
    city('Montevideo', -34.9, -56.16), city('Asunción', -25.26, -57.58), city('La Paz', -16.49, -68.12),
    city('Brasília', -15.79, -47.88), city('Paramaribo', 5.87, -55.17),
  ],
  polar: [
    city('Tromsø', 69.65, 18.96), city('Murmansk', 68.97, 33.08), city('Fairbanks', 64.84, -147.72),
    stop('Iqaluit', 63.75, -68.52), stop('Reykjavík', 64.15, -21.94), stop('Nuuk', 64.18, -51.72),
  ],
};

/** Where a game starts when nobody chooses: Vienna. */
export const [START] = CITIES.europe;

export const PLANET_SIZES = [
  { divisions: 50, name: 'Small', tiles: 25002 },
  { divisions: 75, name: 'Medium', tiles: 56252 },
  { divisions: 90, name: 'Standard', tiles: 81002 },
  { divisions: 120, name: 'Large', tiles: 144002 },
];

/** The goals of the tutorial. {n} is filled in by the game. */
export const TUTORIAL = {
  partner: {
    go: 'Walk to the <b>glowing tile</b>', act: 'Find your first <b>Partner</b>',
    done: 'Tiles nearby now listen to you', title: 'Find a Partner',
    text: 'The red tiles around it start to listen to you. That is your <b>influence</b>.',
  },
  gather: {
    go: 'Stand on a <b>red tile</b>', act: 'Stay while residents <b>sign up</b>', done: 'Purple means ready for change',
    title: 'Stand on red tiles',
    text: 'Residents sign up, until the tile turns <b>purple</b>.',
  },
  liberate: {
    go: 'Go back to the <b>purple tile</b>', act: '<b>Liberate</b> this tile!',
    done: 'The animals and the land are free', title: 'Liberate purple tiles',
    text: `This frees the animals and the land. It costs :PITY:{liberation.pityCost} per tile.`,
  },
  grow: {
    go: 'Walk to the <b>freed tile</b>', act: 'Now grow a <b>Forest</b> here', need: 'Gather <b>{n} more signups</b>',
    done: 'It earns signups every {income.interval} seconds', title: 'Build something new',
    text: 'You can build on every green tile near a Partner, and for less on <b>land you freed</b>. Most buildings earn something every {income.interval} seconds. They also attract <b>wildlife</b>.',
  },
  invest: {
    go: 'Bring signups to your <b>Partner</b>', act: 'Stay here to <b>invest signups</b>',
    need: 'Gather <b>{n} more signups</b>', done: 'Your influence reaches further now',
    title: 'Bring signups to your Partner', text: 'With every level your influence reaches further.',
  },
};

/** Shown once, the first time the situation comes up. The help menu keeps them all. */
export const HINTS = {
  noReach: {
    title: `You earn ${insight} here`,
    text: `Your influence does not reach this tile yet. Until it does, you learn how things are here. That <b>${insight}</b> pays for freeing tiles, for auto-walk and for new Partners.`,
  },
  short: {
    title: `How to get ${insight}`,
    text: `Every tile costs :PITY:{liberation.pityCost}. You get it at peaceful places such as a forest, at farms that do not listen yet, from talks with farmers, and from your friends in :today:Today.`,
  },
  talk: {
    title: 'Talking can free a farm',
    text: 'Few farmers chose it to be like this. <b>Ask what matters to them</b>, and listen. The right words free the farm at once. There are no wrong ones: you can always try again. What they tell you stays in :travel:Travel.',
  },
  hub: {
    title: 'This is an industrial hub',
    text: 'Only an <b>Advisor</b> can change these dark red tiles. Finish a Partner\'s mission to promote it.',
  },
  mission: {
    title: 'Your first mission',
    text: 'Finish it and your Partner becomes an <b>Advisor</b>, who can change industrial hubs. Every mission also brings :CREDITS:, the rarest thing you collect. It unlocks <b>special looks</b> for your buildings.',
  },
  subject: {
    title: 'Wildlife! Take its picture',
    text: '<b>Photograph</b> it before the time is up, and it joins your photos under :animals:Animals.',
  },
  species: {
    title: 'How to get its picture',
    text: 'Build something near the place where it was spotted. Then it may come out for a <b>photo</b>.',
  },
  water: {
    title: 'You can only paddle here',
    text: 'With a <b>boat</b> you cross oceans fast. Several guardians have one for you, see Vehicles in the :shop:shop. Or fly to another place with :travel:Travel.',
  },
  guardian: {
    title: 'A guardian is near',
    text: 'Free every farm around the <b>guardian</b> and you get a vehicle. Every region has its own.',
  },
  travel: {
    title: 'Fly to any place',
    text: 'Open :travel:Travel or tap a face on the globe. You can fly to farmers, to big cities and to your own Partners, for free. Every region has something that already works. <b>Talk with a farmer there</b>, and it works on your whole planet.',
  },
  autoWalk: {
    title: 'Tired of walking?',
    text: ':walk:Auto-walk takes you to the next red tile. It costs :PITY:{pity.autoWalkPerSecond} per second.',
  },
  outside: {
    title: 'Nobody helps you here yet',
    text: 'So a Partner is all you can build here. Press :partner:Find a Partner on any green tile. Then you can build, and free the farms around it.',
  },
  between: {
    title: 'Try standing between farms',
    text: 'Where red tiles meet, you win over <b>several farms at once</b>.',
  },
  wave: {
    title: 'Word gets around',
    text: 'From level {farm.waveEvery} on, a Partner makes your words travel. The farms <b>around the one you stand at</b> hear them too, and further away with every {farm.waveEvery} levels.',
  },
  law: {
    title: 'Your votes can pass a law',
    text: 'Open :travel:Travel and tap your region. A law works in the whole region, for good. Laws like these exist: each one tells you where. Votes also unlock <b>other looks</b> for your buildings.',
  },
  better: {
    title: 'Make your buildings better',
    text: 'With :PITY: you make all buildings of a kind better at once, wherever they are. Look for :up: under :build:Build. A Partner looks after a few of each kind, so for more income you make them better, or find another Partner.',
  },
  leave: {
    title: 'Let nature take over',
    text: 'Press :build:Build on a green tile and choose a <b>wild place</b>. It keeps growing while the game is closed. Then an animal moves in.',
  },
  grown: {
    title: 'Someone waits for you',
    text: 'An animal lives in your wild place now. It waits as long as you need. Go there and <b>photograph</b> it.',
  },
  today: {
    title: 'Something new every day',
    text: ':today:Today, at the bottom right, shows what grows, who you can visit and three small goals. You never lose anything by skipping a day.',
  },
};

/**
 * What every region teaches the others. `title` is what works there, `text` what it does on your planet.
 * The numbers are in economy.js, the rules in js/sim/lessons.js.
 */
export const LESSONS = {
  europe: { title: 'Nobody changes alone', text: 'Missions :VOTES:+{lessons.europe%}' },
  africa: { title: 'Trees from old roots', text: 'Wild places :clock:−{lessons.africa%}' },
  southasia: {
    title: 'A price you can count on',
    text: 'Your land earns {lessons.southasia} hours longer while you are away',
  },
  southamerica: { title: 'Trees bring back the water', text: 'Forests cost {lessons.southamerica%} less' },
  oceania: { title: 'Ask who knows the land', text: 'Reserves :VOTES:+{lessons.oceania%}' },
  eastasia: { title: 'Grandmother’s recipe', text: 'Every step on Crops :PITY:+{lessons.eastasia}' },
  northamerica: { title: 'New life for old barns', text: 'Building on freed land costs {lessons.northamerica%} less' },
  centralamerica: {
    title: 'A forest is worth something',
    text: 'Forests :SIGNUPS:+{lessons.centralamerica%}',
  },
  mena: { title: 'Live with the water there is', text: 'Townships :PITY:+{lessons.mena%}' },
  seasia: { title: 'A kitchen full of neighbours', text: 'Farmers nearby want to talk {lessons.seasia} farms sooner' },
  siberia: { title: 'Make room, and they return', text: 'Animals for a photo :photo:+{lessons.siberia%}' },
  polar: { title: 'Birches climb the hill again', text: 'Wild places +{lessons.polar}' },
};

/** An animal. The last part lists the building styles that it likes. */
const species = (rarity) => (id, name, likes) => ({ id, name, rarity, likes: likes.split(' ') });
const c = species('common'), u = species('uncommon'), r = species('rare');
const land = (id, name, lat, lon, species) => ({ id, name, lat, lon, land: true, species });
const sea = (id, name, lat, lon) => ({ id, name, lat, lon, land: false, species: [] });

/** Each tile belongs to the nearest region centre. */
export const REGIONS = [
  land('africa', 'Sub-Saharan Africa', 0, 20, [
    c('zebra', 'Zebra', 'RESERVE SANCTUARY'),
    c('wildebeest', 'Wildebeest', 'RESERVE CROPS'),
    c('meerkat', 'Meerkat', 'SUNFLOWERS CROPS'),
    u('elephant', 'African Elephant', 'MUD_BATH OLD_TREE'),
    u('giraffe', 'Giraffe', 'FOREST BLOSSOM'),
    u('hippo', 'Hippopotamus', 'WETLAND DUCK_POND'),
    r('lion', 'Lion', 'OLD_TREE RESERVE'),
    r('cheetah', 'Cheetah', 'RESERVE SUNFLOWERS'),
    r('rhino', 'Black Rhino', 'MUD_BATH RESERVE'),
  ]),
  land('mena', 'North Africa & Middle East', 25, 25, [
    c('fennec', 'Fennec Fox', 'SUNFLOWERS CROPS'),
    c('camel', 'Dromedary Camel', 'MARKET SANCTUARY'),
    u('oryx', 'Arabian Oryx', 'RESERVE CROPS'),
    u('ibex', 'Nubian Ibex', 'BLOSSOM RESERVE'),
    r('arabianleopard', 'Arabian Leopard', 'FOREST OLD_TREE'),
  ]),
  land('europe', 'Europe', 50, 15, [
    c('redfox', 'Red Fox', 'FOREST SCHOOL'),
    c('hedgehog', 'Hedgehog', 'AUTUMN TOWNSHIP'),
    c('roedeer', 'Roe Deer', 'SUNFLOWERS BLOSSOM'),
    u('boar', 'Wild Boar', 'MUD_BATH AUTUMN'),
    u('eagleowl', 'Eurasian Eagle-Owl', 'OLD_TREE MARKET'),
    u('lynx', 'Eurasian Lynx', 'RESERVE FOREST'),
    r('brownbear', 'Brown Bear', 'BLOSSOM WETLAND'),
    r('wolf', 'Grey Wolf', 'RESERVE AUTUMN'),
  ]),
  land('siberia', 'Siberia & Northern Asia', 60, 90, [
    c('sable', 'Sable', 'FOREST OLD_TREE'),
    c('arctichare', 'Arctic Hare', 'CROPS BLOSSOM'),
    u('reindeer', 'Reindeer', 'AUTUMN SANCTUARY'),
    u('steppeeagle', 'Steppe Eagle', 'RESERVE SUNFLOWERS'),
    r('siberiantiger', 'Siberian Tiger', 'FOREST WETLAND'),
    r('snowleopard', 'Snow Leopard', 'RESERVE OLD_TREE'),
  ]),
  land('eastasia', 'East Asia', 35, 110, [
    c('macaque', 'Japanese Macaque', 'TOWNSHIP BLOSSOM'),
    c('tanuki', 'Tanuki', 'AUTUMN MARKET'),
    u('moonbear', 'Asian Black Bear', 'FOREST OLD_TREE'),
    u('crane', 'Red-Crowned Crane', 'RICE WETLAND'),
    r('panda', 'Giant Panda', 'FOREST RESERVE'),
    r('redpanda', 'Red Panda', 'OLD_TREE BLOSSOM'),
  ]),
  land('southasia', 'South Asia', 20, 80, [
    c('peacock', 'Peacock', 'BLOSSOM SCHOOL'),
    c('rhesus', 'Rhesus Macaque', 'MARKET TOWNSHIP'),
    u('slothbear', 'Sloth Bear', 'AUTUMN FOREST'),
    u('asianelephant', 'Asian Elephant', 'MUD_BATH FOREST'),
    r('bengaltiger', 'Bengal Tiger', 'WETLAND RESERVE'),
    r('indianrhino', 'Indian Rhino', 'MUD_BATH RICE'),
  ]),
  land('seasia', 'Southeast Asia & Indonesia', 0, 115, [
    c('pangolin', 'Sunda Pangolin', 'OLD_TREE FOREST'),
    c('gibbon', 'Gibbon', 'FOREST BLOSSOM'),
    u('malayantapir', 'Malayan Tapir', 'MUD_BATH WETLAND'),
    u('hornbill', 'Hornbill', 'OLD_TREE BLOSSOM'),
    r('orangutan', 'Orangutan', 'FOREST SANCTUARY'),
    r('sumatrantiger', 'Sumatran Tiger', 'RESERVE WETLAND'),
  ]),
  land('oceania', 'Australia & Oceania', -25, 135, [
    c('kangaroo', 'Red Kangaroo', 'RESERVE CROPS'),
    c('wombat', 'Wombat', 'SANCTUARY RESERVE'),
    c('cockatoo', 'Cockatoo', 'SUNFLOWERS TOWNSHIP'),
    u('koala', 'Koala', 'FOREST OLD_TREE'),
    u('echidna', 'Echidna', 'AUTUMN BLOSSOM'),
    r('platypus', 'Platypus', 'DUCK_POND WETLAND'),
    r('cassowary', 'Cassowary', 'FOREST OLD_TREE'),
  ]),
  land('northamerica', 'North America', 45, -100, [
    c('raccoon', 'Raccoon', 'TOWNSHIP MARKET'),
    c('beaver', 'Beaver', 'WETLAND DUCK_POND'),
    c('whitetail', 'White-Tailed Deer', 'AUTUMN CROPS'),
    u('coyote', 'Coyote', 'SUNFLOWERS SCHOOL'),
    u('baldeagle', 'Bald Eagle', 'OLD_TREE WETLAND'),
    r('grizzly', 'Grizzly Bear', 'FOREST BLOSSOM'),
    r('bison', 'American Bison', 'RESERVE MUD_BATH'),
  ]),
  land('centralamerica', 'Central America & Caribbean', 10, -85, [
    c('iguana', 'Green Iguana', 'FOREST TOWNSHIP'),
    c('toucan', 'Keel-Billed Toucan', 'BLOSSOM OLD_TREE'),
    u('bairdtapir', "Baird's Tapir", 'MUD_BATH WETLAND'),
    u('jaguarundi', 'Jaguarundi', 'RESERVE CROPS'),
    r('jaguar', 'Jaguar', 'FOREST WETLAND'),
    r('quetzal', 'Resplendent Quetzal', 'OLD_TREE FOREST'),
  ]),
  land('southamerica', 'South America', -15, -60, [
    c('capybara', 'Capybara', 'DUCK_POND WETLAND'),
    c('macaw', 'Scarlet Macaw', 'BLOSSOM SUNFLOWERS'),
    u('sloth', 'Three-Toed Sloth', 'OLD_TREE FOREST'),
    u('anteater', 'Giant Anteater', 'AUTUMN RESERVE'),
    r('amazonjaguar', 'Amazon Jaguar', 'FOREST WETLAND'),
    r('condor', 'Andean Condor', 'RESERVE OLD_TREE'),
  ]),
  land('polar', 'Polar Regions', 85, 0, [
    c('arcticfox', 'Arctic Fox', 'SANCTUARY TOWNSHIP'),
    u('walrus', 'Walrus', 'DUCK_POND WETLAND'),
    u('caribou', 'Caribou', 'AUTUMN RESERVE'),
    r('polarbear', 'Polar Bear', 'WETLAND RESERVE'),
    r('snowyowl', 'Snowy Owl', 'OLD_TREE CROPS'),
  ]),
  sea('npacific', 'North Pacific', 20, -160), sea('spacific', 'South Pacific', -20, -140),
  sea('natlantic', 'North Atlantic', 30, -40), sea('satlantic', 'South Atlantic', -20, -20),
  sea('indian', 'Indian Ocean', -15, 70), sea('southern', 'Southern Ocean', -65, 0),
];

/** Added to regions with few species. */
export const MIN_SPECIES = 6;
export const FILLER_SPECIES = [
  c('cat', 'Feral Cat', 'MARKET TOWNSHIP'),
  c('dog', 'Stray Dog', 'SCHOOL SANCTUARY'),
  c('rabbit', 'Wild Rabbit', 'CROPS SUNFLOWERS'),
  c('sparrow', 'Sparrow', 'SCHOOL CROPS'),
  c('mouse', 'House Mouse', 'CROPS MARKET'),
  c('pigeon', 'Pigeon', 'TOWNSHIP MARKET'),
];

export const RESCUED = ['chicken', 'pig', 'cow'];
export const RESCUED_NAMES = { chicken: 'Chickens', pig: 'Pigs', cow: 'Cows' };
/** Animals that live at a Partner once it grows. */
export const RESIDENTS = ['roedeer', 'tortoise', 'wolf', 'pig', 'dog', 'cat'];

/** Real-world actions for the board. */
export const ACTIONS = [
  {
    id: 'schools',
    icon: 'talk',
    title: 'Ask your school or office for plant-based meals',
    how: 'Send this letter to whoever runs the canteen.',
    letter: true,
  },
  {
    id: 'local',
    icon: 'heart',
    title: 'Join a local group for a day',
    how: 'A sanctuary, a food bank or activists near you.',
  },
  {
    id: 'learn',
    icon: 'globe',
    title: 'Share one fact from this game',
    how: 'Pick one under :globe:Planet that surprised you.',
  },
];
export const LETTER = `Hello,

I would like to ask you to offer more plant-based meals in our canteen.

Producing animal products uses about 80% of the world's farmland, yet provides only 17% of its calories and 38% of its protein (Our World in Data). Serving more plant-based food is one of the simplest ways for us to use less land and cause less harm.

Would you be open to a trial, for example two plant-based days a week?

Kind regards,
`;
export const DONATE_URL = 'https://www.farmkind.giving/';

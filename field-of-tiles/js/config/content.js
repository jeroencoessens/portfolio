/** Names, texts and lists. Numbers that affect pacing are in economy.js, texts can show them: {income.interval}. */

export const GAME_TITLE = 'Field of Tiles';
export const GAME_QUESTION = 'How would you use the land on Earth?';

/** On screen. The id in the code is PITY. */
const INSIGHT = 'Insight';
const insight = INSIGHT.toLowerCase();

export const RESOURCES = {
  SIGNUPS: {
    name: 'Signups',
    color: '#6db3ff',
    about: 'Support from residents. Spend them on buildings and on growing your Partners.',
  },
  VOTES: {
    name: 'Votes',
    color: '#ff9a5c',
    about: 'Political support. Found Partners anywhere and grow your Advisors.',
  },
  CREDITS: {
    name: 'Mission credits',
    color: '#c4a5f5',
    about: 'Earned with real-world actions. Trade them in the shop.',
  },
  PITY: {
    name: INSIGHT,
    color: '#ffdb4d',
    about: 'What you learn from people, animals and places. Frees tiles, founds Partners and powers auto-walk.',
  },
};

/** Everything you can build, in every style. The keys are also the models in view/models.js. */
export const BUILDINGS = {
  PARTNER: { name: 'Partner', about: 'Spreads your influence. Invest in it to reach further.' },
  ADVISOR: { name: 'Advisor', about: 'A Partner that can also change industrial hubs. Grows with votes.' },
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
/** The styles of a building. They cost and earn the same, so you choose what you like to look at. */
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

/** Order in the build menu. */
export const BUILD_ORDER = [
  'MEADOW', 'THICKET', 'WOODLAND', 'FOREST', 'CROPS', 'TOWNSHIP', 'SANCTUARY', 'RESERVE', 'NEW_TECH', 'PARTNER',
  'ADVISOR',
];

export const TRADES = {
  SAMPLE: { name: 'Resource sample', note: 'Free once a day' },
  CONVERT: { name: 'Convert signups', note: 'Turn support into votes' },
  BOX: { name: 'Resource box', note: 'For your real-world actions' },
  CRATE: { name: 'Resource crate', note: 'For when you really got going' },
};

export const VEHICLE_KINDS = {
  boat: { name: 'Boat', about: 'Cross oceans fast. Hold sprint on water.' },
  bus: { name: 'Bus', about: 'Sprint across land at almost double speed.' },
  plane: { name: 'Plane', about: 'Fly anywhere. You cannot help tiles from the air.' },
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

/** Where a game starts when nobody chooses. */
export const START = { lat: 49.24, lon: 7.29 };

/** Stops on the globe and places to begin. The last part lists words from time zones that suggest this city. */
const city = (name, lat, lon, clocks) => ({ name, lat, lon, clocks: clocks.split(' ') });
export const CITIES = {
  africa: [
    city('Nairobi', -1.29, 36.82, 'Nairobi Kampala Dar_es_Salaam Addis_Ababa Mogadishu Djibouti Asmara Asmera Indian'),
    city(
      'Lagos',
      6.52,
      3.38,
      'Lagos Accra Abidjan Dakar Porto-Novo Lome Niamey Ouagadougou Bamako Timbuktu Douala Libreville Ndjamena Conakry Freetown Monrovia Banjul Bissau Nouakchott Sao_Tome Cape_Verde',
    ),
    city('Kinshasa', -4.32, 15.31, 'Kinshasa Lubumbashi Brazzaville Luanda Bangui Malabo Kigali Bujumbura Juba'),
    city('Johannesburg', -26.2, 28.05, 'Johannesburg Harare Maputo Lusaka Windhoek Gaborone Blantyre Maseru Mbabane'),
  ],
  mena: [
    city(
      'Cairo',
      30.04,
      31.24,
      'Cairo Tripoli Khartoum Tunis Algiers Casablanca El_Aaiun Amman Beirut Jerusalem Gaza Hebron',
    ),
    city('Riyadh', 24.71, 46.68, 'Riyadh Aden Qatar Bahrain Kuwait Dubai Muscat'),
    city('Baghdad', 33.31, 44.37, 'Baghdad Damascus'),
    city('Tehran', 35.69, 51.39, 'Tehran Baku Yerevan Tbilisi'),
  ],
  europe: [
    city('London', 51.51, -0.13, 'London Dublin Belfast Jersey Guernsey Isle_of_Man'),
    city('Paris', 48.86, 2.35, 'Paris Brussels Luxembourg Monaco'),
    city('Berlin', 52.52, 13.4, 'Berlin Amsterdam Copenhagen Prague Vienna Zurich Warsaw Budapest Europe'),
    city('Madrid', 40.42, -3.7, 'Madrid Lisbon Gibraltar Andorra Ceuta Canary Azores Madeira'),
    city(
      'Rome',
      41.9,
      12.5,
      'Rome Malta Vatican San_Marino Ljubljana Zagreb Sarajevo Belgrade Podgorica Tirane Skopje Athens Sofia Nicosia Famagusta',
    ),
    city('Stockholm', 59.33, 18.07, 'Stockholm Oslo Helsinki Tallinn Riga Vilnius Mariehamn'),
    city('Kyiv', 50.45, 30.52, 'Kyiv Kiev Uzhgorod Zaporozhye Simferopol Chisinau Bucharest'),
    city('Istanbul', 41.01, 28.98, 'Istanbul'),
    city('Moscow', 55.76, 37.62, 'Moscow Minsk Kaliningrad Kirov Volgograd Saratov Samara Astrakhan Ulyanovsk'),
  ],
  siberia: [
    city(
      'Novosibirsk',
      55.03,
      82.92,
      'Novosibirsk Omsk Tomsk Barnaul Novokuznetsk Krasnoyarsk Yekaterinburg Irkutsk Chita Yakutsk Khandyga Vladivostok Ust-Nera Sakhalin Magadan Srednekolymsk Kamchatka Anadyr',
    ),
    city('Almaty', 43.24, 76.95, 'Almaty Qostanay Qyzylorda Aqtobe Aqtau Atyrau Oral Bishkek'),
    city('Tashkent', 41.3, 69.24, 'Tashkent Samarkand Dushanbe Ashgabat'),
  ],
  eastasia: [
    city('Shanghai', 31.23, 121.47, 'Shanghai Hong_Kong Macau Chongqing Harbin Urumqi'),
    city('Tokyo', 35.68, 139.69, 'Tokyo'),
    city('Seoul', 37.57, 126.98, 'Seoul Pyongyang'),
    city('Ulaanbaatar', 47.89, 106.91, 'Ulaanbaatar Ulan_Bator Hovd Choibalsan'),
  ],
  southasia: [
    city('Delhi', 28.61, 77.21, 'Kolkata Calcutta Kathmandu Katmandu'),
    city('Mumbai', 19.08, 72.88, 'Colombo Maldives Chagos'),
    city('Dhaka', 23.81, 90.41, 'Dhaka Dacca Thimphu Yangon Rangoon'),
    city('Karachi', 24.86, 67, 'Karachi Kabul'),
  ],
  seasia: [
    city('Jakarta', -6.2, 106.85, 'Jakarta Pontianak Makassar Jayapura Dili Christmas'),
    city('Manila', 14.6, 120.98, 'Manila Taipei'),
    city('Ho Chi Minh City', 10.82, 106.63, 'Ho_Chi_Minh Saigon Phnom_Penh Vientiane Bangkok'),
    city('Kuala Lumpur', 3.14, 101.69, 'Kuala_Lumpur Singapore Kuching Brunei Cocos'),
  ],
  oceania: [
    city('Sydney', -33.87, 151.21, 'Australia Port_Moresby'),
    city('Perth', -31.95, 115.86, 'Perth Eucla'),
    city('Auckland', -36.85, 174.76, 'Pacific'),
  ],
  northamerica: [
    city('New York', 40.71, -74.01, 'New_York Detroit Louisville Indianapolis Indiana Kentucky'),
    city(
      'Los Angeles',
      34.05,
      -118.24,
      'Los_Angeles Phoenix Denver Boise Vancouver Edmonton Creston Dawson_Creek Fort_Nelson Whitehorse Dawson Tijuana Honolulu',
    ),
    city('Chicago', 41.88, -87.63, 'Chicago Menominee North_Dakota Winnipeg Regina Swift_Current'),
    city(
      'Toronto',
      43.65,
      -79.38,
      'Toronto Montreal Halifax Moncton St_Johns Glace_Bay Goose_Bay Blanc-Sablon Miquelon',
    ),
  ],
  centralamerica: [
    city(
      'Mexico City',
      19.43,
      -99.13,
      'Mexico_City Monterrey Merida Cancun Chihuahua Ciudad_Juarez Ojinaga Matamoros Hermosillo Mazatlan Bahia_Banderas',
    ),
    city('Guatemala City', 14.63, -90.51, 'Guatemala El_Salvador Tegucigalpa Managua Costa_Rica Belize Panama'),
    city('Havana', 23.11, -82.37, 'Havana Nassau Jamaica Cayman Bermuda'),
    city(
      'Santo Domingo',
      18.49,
      -69.93,
      'Santo_Domingo Port-au-Prince Puerto_Rico Port_of_Spain Martinique Guadeloupe Barbados Curacao Aruba Kralendijk Antigua Anguilla Dominica Grenada Grand_Turk Lower_Princes Marigot Montserrat St_Barthelemy St_Kitts St_Lucia St_Thomas St_Vincent Tortola',
    ),
  ],
  southamerica: [
    city(
      'São Paulo',
      -23.55,
      -46.63,
      'Sao_Paulo Bahia Fortaleza Recife Belem Maceio Araguaina Santarem Cuiaba Campo_Grande Manaus Boa_Vista Porto_Velho Rio_Branco Eirunepe Noronha Asuncion Guyana Paramaribo Cayenne',
    ),
    city('Buenos Aires', -34.6, -58.38, 'Buenos_Aires Argentina Cordoba Mendoza Rosario Catamarca Jujuy Montevideo'),
    city('Lima', -12.05, -77.04, 'Lima La_Paz Guayaquil Galapagos Bogota Caracas'),
    city('Santiago', -33.45, -70.67, 'Santiago Coyhaique Punta_Arenas Easter'),
  ],
  polar: [
    city('Reykjavík', 64.15, -21.94, 'Reykjavik Faroe Faeroe'),
    city(
      'Nuuk',
      64.18,
      -51.72,
      'Nuuk Godthab Scoresbysund Danmarkshavn Thule Iqaluit Coral_Harbour Rankin_Inlet Resolute Cambridge_Bay Inuvik',
    ),
    city('Tromsø', 69.65, 18.96, 'Longyearbyen'),
    city('Fairbanks', 64.84, -147.72, 'Anchorage Juneau Nome Sitka Yakutat Metlakatla Adak'),
  ],
};

export const PLANET_SIZES = [
  { divisions: 50, name: 'Small', tiles: 25002 },
  { divisions: 75, name: 'Medium', tiles: 56252 },
  { divisions: 90, name: 'Standard', tiles: 81002 },
  { divisions: 120, name: 'Large', tiles: 144002 },
];

/** The goals of the tutorial. {n} is filled in by the game. */
export const TUTORIAL = {
  partner: {
    go: 'Walk to the <b>glowing tile</b>', act: 'Build your first <b>Partner</b>',
    done: 'Tiles nearby now listen to you', title: 'Found a Partner',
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
    text: `This frees the animals and the land. It costs {liberation.pityCost} <b>${insight}</b> per tile.`,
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
    text: `Every tile costs {liberation.pityCost} <b>${insight}</b>. You get it at peaceful places such as a forest, at farms that do not listen yet, from talks with farmers, and from your friends in Today.`,
  },
  talk: {
    title: 'Talking can free a farm',
    text: 'Few farmers chose it to be like this. <b>Ask what matters to them</b>, and listen. The right words free the farm at once. There are no wrong ones: you can always try again. What they tell you stays in <b>Travel</b>.',
  },
  hub: {
    title: 'This is an industrial hub',
    text: 'Only an <b>Advisor</b> can change these dark red tiles. Finish a Partner\'s mission to promote it.',
  },
  mission: {
    title: 'Your first mission',
    text: 'Finish it and your Partner becomes an <b>Advisor</b>, who can change industrial hubs.',
  },
  subject: {
    title: 'Wildlife! Take its picture',
    text: '<b>Photograph</b> it before the time is up, and it joins the codex under <b>Animals</b>.',
  },
  species: {
    title: 'How to get its picture',
    text: 'Build something near the place where it was spotted. Then it may come out for a <b>photo</b>.',
  },
  water: {
    title: 'You can only paddle here',
    text: 'With a <b>boat</b> you cross oceans fast. Several guardians have one for you, see Vehicles in the shop. Or fly to another place with <b>Travel</b>.',
  },
  guardian: {
    title: 'A guardian is near',
    text: 'Free every farm around the <b>guardian</b> and you get a vehicle. Every region has its own.',
  },
  travel: {
    title: 'Fly to any place',
    text: 'Open <b>Travel</b>, or tap a face on the globe. You can fly to farmers, to big cities and to your own Partners, for free. Every region has something that already works. <b>Talk with a farmer there</b>, and it works on your whole planet.',
  },
  autoWalk: {
    title: 'Tired of walking?',
    text: `<b>Auto-walk</b> takes you to the next red tile. It costs {pity.autoWalkPerSecond} ${insight} per second.`,
  },
  outside: {
    title: 'Found a Partner here',
    text: 'A <b>new Partner</b> spreads your influence to another part of the planet.',
  },
  between: {
    title: 'Try standing between farms',
    text: 'Where red tiles meet, you win over <b>several farms at once</b>.',
  },
  leave: {
    title: 'Let nature take over',
    text: 'Open the build menu on a green tile and choose a <b>wild place</b>. It keeps growing while the game is closed. Then an animal moves in.',
  },
  grown: {
    title: 'Someone waits for you',
    text: 'An animal lives in your wild place now. It waits as long as you need. Go there and <b>photograph</b> it for your codex.',
  },
  today: {
    title: 'Something new every day',
    text: '<b>Today</b>, at the bottom right, shows what grows, who you can visit and three small goals. You never lose anything by skipping a day.',
  },
};

/**
 * What every region teaches the others. `title` is what works there, `text` what it does on your planet.
 * The numbers are in economy.js, the rules in js/sim/lessons.js.
 */
export const LESSONS = {
  europe: { title: 'Nobody changes alone', text: 'Missions bring {lessons.europe%} more votes.' },
  africa: { title: 'Trees from old roots', text: 'Wild places need {lessons.africa%} less time.' },
  southasia: {
    title: 'A price you can count on',
    text: 'Your land earns {lessons.southasia} hours longer while you are away.',
  },
  southamerica: { title: 'Trees bring back the water', text: 'Forests cost {lessons.southamerica%} less.' },
  oceania: { title: 'Ask who knows the land', text: 'Reserves bring {lessons.oceania%} more votes.' },
  eastasia: { title: 'Grandmother’s recipe', text: `Every step on crops brings {lessons.eastasia} more ${insight}.` },
  northamerica: { title: 'New life for old barns', text: 'Building on freed land costs {lessons.northamerica%} less.' },
  centralamerica: {
    title: 'A forest is worth something',
    text: 'Forests bring {lessons.centralamerica%} more signups.',
  },
  mena: { title: 'Live with the water there is', text: `Townships bring {lessons.mena%} more ${insight}.` },
  seasia: { title: 'A kitchen full of neighbours', text: 'Farmers nearby want to talk {lessons.seasia} farms sooner.' },
  siberia: { title: 'Make room, and they return', text: 'Animals come out for a photo {lessons.siberia%} more often.' },
  polar: { title: 'Birches climb the hill again', text: 'There is room for {lessons.polar} more wild place.' },
};

const c = (id, name) => ({ id, name, rarity: 'common' });
const u = (id, name) => ({ id, name, rarity: 'uncommon' });
const r = (id, name) => ({ id, name, rarity: 'rare' });
const land = (id, name, lat, lon, species) => ({ id, name, lat, lon, land: true, species });
const sea = (id, name, lat, lon) => ({ id, name, lat, lon, land: false, species: [] });

/** Each tile belongs to the nearest region centre. */
export const REGIONS = [
  land('africa', 'Sub-Saharan Africa', 0, 20, [
    c('zebra', 'Zebra'), c('wildebeest', 'Wildebeest'), c('meerkat', 'Meerkat'),
    u('elephant', 'African Elephant'), u('giraffe', 'Giraffe'), u('hippo', 'Hippopotamus'),
    r('lion', 'Lion'), r('cheetah', 'Cheetah'), r('rhino', 'Black Rhino')]),
  land('mena', 'North Africa & Middle East', 25, 25, [
    c('fennec', 'Fennec Fox'), c('camel', 'Dromedary Camel'), u('oryx', 'Arabian Oryx'), u('ibex', 'Nubian Ibex'),
    r('arabianleopard', 'Arabian Leopard')]),
  land('europe', 'Europe', 50, 15, [
    c('redfox', 'Red Fox'), c('hedgehog', 'Hedgehog'), c('roedeer', 'Roe Deer'),
    u('boar', 'Wild Boar'), u('eagleowl', 'Eurasian Eagle-Owl'), u('lynx', 'Eurasian Lynx'),
    r('brownbear', 'Brown Bear'), r('wolf', 'Grey Wolf')]),
  land('siberia', 'Siberia & Northern Asia', 60, 90, [
    c('sable', 'Sable'), c('arctichare', 'Arctic Hare'), u('reindeer', 'Reindeer'), u('steppeeagle', 'Steppe Eagle'),
    r('siberiantiger', 'Siberian Tiger'), r('snowleopard', 'Snow Leopard')]),
  land('eastasia', 'East Asia', 35, 110, [
    c('macaque', 'Japanese Macaque'),
    c('tanuki', 'Tanuki'),
    u('moonbear', 'Asian Black Bear'),
    u('crane', 'Red-Crowned Crane'),
    r('panda', 'Giant Panda'),
    r('redpanda', 'Red Panda'),
  ]),
  land('southasia', 'South Asia', 20, 80, [
    c('peacock', 'Peacock'),
    c('rhesus', 'Rhesus Macaque'),
    u('slothbear', 'Sloth Bear'),
    u('asianelephant', 'Asian Elephant'),
    r('bengaltiger', 'Bengal Tiger'),
    r('indianrhino', 'Indian Rhino'),
  ]),
  land('seasia', 'Southeast Asia & Indonesia', 0, 115, [
    c('pangolin', 'Sunda Pangolin'),
    c('gibbon', 'Gibbon'),
    u('malayantapir', 'Malayan Tapir'),
    u('hornbill', 'Hornbill'),
    r('orangutan', 'Orangutan'),
    r('sumatrantiger', 'Sumatran Tiger'),
  ]),
  land('oceania', 'Australia & Oceania', -25, 135, [
    c('kangaroo', 'Red Kangaroo'), c('wombat', 'Wombat'), c('cockatoo', 'Cockatoo'),
    u('koala', 'Koala'), u('echidna', 'Echidna'), r('platypus', 'Platypus'), r('cassowary', 'Cassowary')]),
  land('northamerica', 'North America', 45, -100, [
    c('raccoon', 'Raccoon'), c('beaver', 'Beaver'), c('whitetail', 'White-Tailed Deer'),
    u('coyote', 'Coyote'), u('baldeagle', 'Bald Eagle'), r('grizzly', 'Grizzly Bear'), r('bison', 'American Bison')]),
  land('centralamerica', 'Central America & Caribbean', 10, -85, [
    c('iguana', 'Green Iguana'),
    c('toucan', 'Keel-Billed Toucan'),
    u('bairdtapir', "Baird's Tapir"),
    u('jaguarundi', 'Jaguarundi'),
    r('jaguar', 'Jaguar'),
    r('quetzal', 'Resplendent Quetzal'),
  ]),
  land('southamerica', 'South America', -15, -60, [
    c('capybara', 'Capybara'),
    c('macaw', 'Scarlet Macaw'),
    u('sloth', 'Three-Toed Sloth'),
    u('anteater', 'Giant Anteater'),
    r('amazonjaguar', 'Amazon Jaguar'),
    r('condor', 'Andean Condor'),
  ]),
  land('polar', 'Polar Regions', 85, 0, [
    c('arcticfox', 'Arctic Fox'),
    u('walrus', 'Walrus'),
    u('caribou', 'Caribou'),
    r('polarbear', 'Polar Bear'),
    r('snowyowl', 'Snowy Owl'),
  ]),
  sea('npacific', 'North Pacific', 20, -160), sea('spacific', 'South Pacific', -20, -140),
  sea('natlantic', 'North Atlantic', 30, -40), sea('satlantic', 'South Atlantic', -20, -20),
  sea('indian', 'Indian Ocean', -15, 70), sea('southern', 'Southern Ocean', -65, 0),
];

/** Added to regions with few species. */
export const MIN_SPECIES = 6;
export const FILLER_SPECIES = [
  c('cat', 'Feral Cat'),
  c('dog', 'Stray Dog'),
  c('rabbit', 'Wild Rabbit'),
  c('sparrow', 'Sparrow'),
  c('mouse', 'House Mouse'),
  c('pigeon', 'Pigeon'),
];

export const RESCUED = ['chicken', 'pig', 'cow'];
export const RESCUED_NAMES = { chicken: 'Chickens', pig: 'Pigs', cow: 'Cows' };
/** Animals that live at a Partner once it grows. */
export const RESIDENTS = ['roedeer', 'tortoise', 'wolf', 'pig', 'dog', 'cat'];

/** Real-world actions for the board. */
export const ACTIONS = [
  {
    id: 'schools',
    title: 'Ask your school or office for more plant-based meals',
    how: 'Copy the letter, make it yours, and send it to whoever runs the canteen.',
    letter: true,
  },
  {
    id: 'local',
    title: 'Join a local group for a day',
    how: 'Look up a sanctuary, food bank or activist group near you and offer them an afternoon.',
  },
  {
    id: 'learn',
    title: 'Share one fact from this game',
    how: 'Open the data panel, pick a figure that surprised you, and tell someone about it.',
  },
];
export const LETTER = `Hello,

I would like to ask you to offer more plant-based meals in our canteen.

Producing animal products uses about 80% of the world's farmland, yet provides only 17% of its calories and 38% of its protein (Our World in Data). Serving more plant-based food is one of the simplest ways for us to use less land and cause less harm.

Would you be open to a trial, for example two plant-based days a week?

Kind regards,
`;
export const DONATE_URL = 'https://www.farmkind.giving/';

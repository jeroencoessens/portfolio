/**
 * Names, texts and lists. No numbers that affect pacing: those are in economy.js.
 * Tutorial and hint texts can show one of those numbers: {income.interval}.
 */

export const GAME_TITLE = 'Field of Tiles';
export const GAME_QUESTION = 'How would you use the land on Earth?';

export const RESOURCES = {
  SIGNUPS: { name: 'Signups', color: '#2f80ed', about: 'Support from residents. Spend them on buildings and on growing your Partners.' },
  VOTES: { name: 'Votes', color: '#e8500b', about: 'Political support. Found Partners anywhere and grow your Advisors.' },
  CREDITS: { name: 'Mission credits', color: '#7d55c0', about: 'Earned with real-world actions. Trade them in the shop.' },
  PITY: { name: 'Pity', color: '#57490f', about: 'Compassion for animals you cannot help yet. Powers auto-walk and quick liberation.' },
};

/** Palettes are [dark, light] and come from the Unity build menu. */
export const BUILDINGS = {
  PARTNER: { name: 'Partner', palette: ['#746727', '#cab653'], about: 'Spreads your influence. Invest in it to reach further.' },
  ADVISOR: { name: 'Advisor', palette: ['#746727', '#cab653'], about: 'A Partner that can also change industrial hubs. Grows with votes.' },
  FOREST: { name: 'Forest', palette: ['#345b36', '#6eb771'], about: 'Wild land comes back on its own once grazing stops.' },
  RESERVE: { name: 'Reserve', palette: ['#345b36', '#6eb771'], about: 'Protected land with water and mixed woodland.' },
  SANCTUARY: { name: 'Sanctuary', palette: ['#345b36', '#6eb771'], about: 'A safe home for rescued animals.' },
  TOWNSHIP: { name: 'Township', palette: ['#3f5763', '#82bcd9'], about: 'Room for a community that lives with the land.' },
  CROPS: { name: 'Crops', palette: ['#50685b', '#8dc1a6'], about: 'Food grown for people instead of animals.' },
  NEW_TECH: { name: 'New Tech', palette: ['#63453f', '#d99082'], about: 'A food lab: plant-based and cultivated protein.' },
};

/** Buildings you walk around instead of through: distance from the middle of the tile, in world units. */
export const SOLID = { hub: 1.55, PARTNER: 1.5, ADVISOR: 1.5, NEW_TECH: 1.5, TOWNSHIP: 1.6 };

/** Order in the build menu. */
export const BUILD_ORDER = ['FOREST', 'CROPS', 'TOWNSHIP', 'SANCTUARY', 'RESERVE', 'NEW_TECH', 'PARTNER', 'ADVISOR'];

export const TRADES = {
  SAMPLE: { name: 'Resource sample', note: 'Free once a day' },
  CONVERT: { name: 'Convert signups', note: 'Turn support into votes' },
  BOX: { name: 'Resource box', note: 'For your real-world actions' },
  CRATE: { name: 'Resource crate', note: 'For when you really got going' },
};

export const VEHICLES = {
  boat: { name: 'Boat', about: 'Cross oceans fast. Hold sprint on water.' },
  bus: { name: 'Bus', about: 'Sprint across land at almost double speed.' },
  plane: { name: 'Plane', about: 'Fly anywhere. You cannot help tiles from the air.' },
};

/** Tiles 3037, 3007 and 5553 on the standard planet, stored as places so they work on every size. */
export const GUARDIANS = [
  { id: 'spain', name: 'Guardian of the Meseta', lat: 40.3, lon: -5.3, reward: 'boat' },
  { id: 'sweden', name: 'Guardian of the North', lat: 58.8, lon: 15.3, reward: 'bus' },
  { id: 'ukraine', name: 'Guardian of the Steppe', lat: 49.4, lon: 31.7, reward: 'plane' },
];

/** Where a new game starts: central Germany, as in Unity. */
export const START = { lat: 49.24, lon: 7.29 };

export const PLANET_SIZES = [
  { divisions: 50, name: 'Small', tiles: 25002 },
  { divisions: 75, name: 'Medium', tiles: 56252 },
  { divisions: 90, name: 'Standard', tiles: 81002 },
  { divisions: 120, name: 'Large', tiles: 144002 },
];

/** The five tutorial goals. {n} is filled in by the game. <b> marks the word to remember. All of them fit on one line of a phone. */
export const TUTORIAL = {
  partner: { go: 'Walk to the <b>glowing tile</b>', act: 'Build your first <b>Partner</b>', done: 'Tiles nearby now listen to you',
    title: 'Found a Partner', text: 'The red tiles around it start to listen to you. That is your <b>influence</b>.' },
  gather: { go: 'Stand on a <b>red tile</b>', act: 'Stay while residents <b>sign up</b>', done: 'Purple means ready for change',
    title: 'Stand on red tiles', text: 'Residents sign up, until the tile turns <b>purple</b>.' },
  liberate: { go: 'Go back to the <b>purple tile</b>', act: '<b>Liberate</b> this tile!', done: 'The animals and the land are free',
    title: 'Liberate purple tiles', text: 'This frees the animals and the land. It costs {liberation.pityCost} <b>pity</b> per tile.' },
  grow: { go: 'Walk to the <b>freed tile</b>', act: 'Now grow a <b>Forest</b> here', need: 'Gather <b>{n} more signups</b>', done: 'It earns signups every {income.interval} seconds',
    title: 'Build on freed land', text: 'Most buildings earn something every {income.interval} seconds. They also attract <b>wildlife</b>.' },
  invest: { go: 'Bring signups to your <b>Partner</b>', act: 'Stay here to <b>invest signups</b>', need: 'Gather <b>{n} more signups</b>', done: 'Your influence reaches further now',
    title: 'Bring signups to your Partner', text: 'With every level your influence reaches further.' },
};

/** Shown once each, the first time the situation comes up: only the title, the text opens in a pop-up. The help menu keeps them all. */
export const HINTS = {
  noReach: { title: 'Standing here earns pity', text: 'Your influence does not reach this tile yet. Until it does, you earn <b>pity</b> here. It pays for freeing tiles, for auto-walk and for new Partners.' },
  hub: { title: 'This is an industrial hub', text: 'Only an <b>Advisor</b> can change these dark red tiles. Finish a Partner\'s mission to promote it.' },
  mission: { title: 'Your first mission', text: 'Finish it and your Partner becomes an <b>Advisor</b>, who can change industrial hubs.' },
  subject: { title: 'Wildlife! Take its picture', text: '<b>Photograph</b> it before the time is up, and it joins your animal codex.' },
  species: { title: 'How to get its picture', text: 'Build something near the place where it was spotted. Then it may come out for a <b>photo</b>.' },
  water: { title: 'You can only paddle here', text: 'With a <b>boat</b> you cross oceans fast. A guardian in Spain has one for you.' },
  guardian: { title: 'A guardian is near', text: 'Free every farm around the <b>guardian</b> and you get a vehicle.' },
  autoWalk: { title: 'Tired of walking?', text: '<b>Auto-walk</b> takes you to the next red tile. It costs {pity.autoWalkPerSecond} pity per second.' },
  outside: { title: 'Found a Partner here', text: 'A <b>new Partner</b> spreads your influence to another part of the planet.' },
  between: { title: 'Try standing between farms', text: 'Where red tiles meet, you win over <b>several farms at once</b>.' },
  wild: { title: 'Nature keeps this tile', text: 'You build on <b>land you have freed</b>. Look for the sprouts.' },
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
    c('macaque', 'Japanese Macaque'), c('tanuki', 'Tanuki'), u('moonbear', 'Asian Black Bear'), u('crane', 'Red-Crowned Crane'),
    r('panda', 'Giant Panda'), r('redpanda', 'Red Panda')]),
  land('southasia', 'South Asia', 20, 80, [
    c('peacock', 'Peacock'), c('rhesus', 'Rhesus Macaque'), u('slothbear', 'Sloth Bear'), u('asianelephant', 'Asian Elephant'),
    r('bengaltiger', 'Bengal Tiger'), r('indianrhino', 'Indian Rhino')]),
  land('seasia', 'Southeast Asia & Indonesia', 0, 115, [
    c('pangolin', 'Sunda Pangolin'), c('gibbon', 'Gibbon'), u('malayantapir', 'Malayan Tapir'), u('hornbill', 'Hornbill'),
    r('orangutan', 'Orangutan'), r('sumatrantiger', 'Sumatran Tiger')]),
  land('oceania', 'Australia & Oceania', -25, 135, [
    c('kangaroo', 'Red Kangaroo'), c('wombat', 'Wombat'), c('cockatoo', 'Cockatoo'),
    u('koala', 'Koala'), u('echidna', 'Echidna'), r('platypus', 'Platypus'), r('cassowary', 'Cassowary')]),
  land('northamerica', 'North America', 45, -100, [
    c('raccoon', 'Raccoon'), c('beaver', 'Beaver'), c('whitetail', 'White-Tailed Deer'),
    u('coyote', 'Coyote'), u('baldeagle', 'Bald Eagle'), r('grizzly', 'Grizzly Bear'), r('bison', 'American Bison')]),
  land('centralamerica', 'Central America & Caribbean', 10, -85, [
    c('iguana', 'Green Iguana'), c('toucan', 'Keel-Billed Toucan'), u('bairdtapir', "Baird's Tapir"), u('jaguarundi', 'Jaguarundi'),
    r('jaguar', 'Jaguar'), r('quetzal', 'Resplendent Quetzal')]),
  land('southamerica', 'South America', -15, -60, [
    c('capybara', 'Capybara'), c('macaw', 'Scarlet Macaw'), u('sloth', 'Three-Toed Sloth'), u('anteater', 'Giant Anteater'),
    r('amazonjaguar', 'Amazon Jaguar'), r('condor', 'Andean Condor')]),
  land('polar', 'Polar Regions', 85, 0, [
    c('arcticfox', 'Arctic Fox'), u('walrus', 'Walrus'), u('caribou', 'Caribou'), r('polarbear', 'Polar Bear'), r('snowyowl', 'Snowy Owl')]),
  sea('npacific', 'North Pacific', 20, -160), sea('spacific', 'South Pacific', -20, -140),
  sea('natlantic', 'North Atlantic', 30, -40), sea('satlantic', 'South Atlantic', -20, -20),
  sea('indian', 'Indian Ocean', -15, 70), sea('southern', 'Southern Ocean', -65, 0),
];

/** Regions with fewer species are topped up with city wildlife. */
export const MIN_SPECIES = 6;
export const FILLER_SPECIES = [
  c('cat', 'Feral Cat'), c('dog', 'Stray Dog'), c('rabbit', 'Wild Rabbit'), c('sparrow', 'Sparrow'), c('mouse', 'House Mouse'), c('pigeon', 'Pigeon'),
];

export const RESCUED = ['chicken', 'pig', 'cow'];
export const RESCUED_NAMES = { chicken: 'Chickens', pig: 'Pigs', cow: 'Cows' };
/** Animals a Partner can host once it grows. */
export const RESIDENTS = ['roedeer', 'tortoise', 'wolf', 'pig', 'dog', 'cat'];

/** Real-world actions on the activism board. Pick organisations you trust and edit freely. */
export const ACTIONS = [
  { id: 'schools', title: 'Ask your school or office for more plant-based meals', how: 'Copy the letter, make it yours, and send it to whoever runs the canteen.', letter: true },
  { id: 'local', title: 'Join a local group for a day', how: 'Look up a sanctuary, food bank or activist group near you and offer them an afternoon.' },
  { id: 'learn', title: 'Share one fact from this game', how: 'Open the data panel, pick a figure that surprised you, and tell someone about it.' },
];
export const LETTER = `Hello,

I would like to ask you to offer more plant-based meals in our canteen.

Producing animal products uses about 80% of the world's farmland, yet provides only 17% of its calories and 38% of its protein (Our World in Data). Serving more plant-based food is one of the simplest ways for us to use less land and cause less harm.

Would you be open to a trial, for example two plant-based days a week?

Kind regards,
`;
export const DONATE_URL = 'https://www.farmkind.giving/';

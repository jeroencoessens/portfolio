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

/** The five tutorial goals. {n} is filled in by the game. <b> marks the word to remember. */
export const TUTORIAL = {
  partner: { go: 'Walk to the <b>glowing tile</b>', act: 'Build your first <b>Partner</b> here', done: 'Partners give you influence. The tiles around it now listen to you.' },
  gather: { go: 'Stand on a <b>red tile</b> to gather support', act: 'Stay here while residents <b>sign up</b>', done: 'Purple means the residents are ready for change.' },
  liberate: { go: 'Go back to the <b>purple tile</b>', act: 'The residents are ready. <b>Liberate</b> this tile!', done: 'The animals are free, and so is the land.' },
  grow: { go: 'Walk to the <b>freed tile</b>', act: 'Give the land back: grow a <b>Forest</b>', need: 'Gather <b>{n} more signups</b> on a red tile', done: 'A Forest earns signups for you every {income.interval} seconds.' },
  invest: { go: 'Bring signups to your <b>Partner</b>', act: 'Stay close while you <b>invest signups</b>', need: 'Gather <b>{n} more signups</b> on a red tile', done: 'Your influence reaches further now.' },
};

/** Shown once each, the first time the situation comes up. */
export const HINTS = {
  noReach: 'Your influence does not reach this tile yet. Standing here earns <b>pity</b>, which pays for auto-walk and for your next Partner.',
  hub: 'Dark red tiles are <b>industrial hubs</b>. Only an <b>Advisor</b> can change them. Finish a Partner\'s mission to promote it.',
  mission: 'Partners give <b>missions</b>. Finish this one and the Partner becomes an <b>Advisor</b>.',
  subject: 'Wildlife! <b>Photograph</b> it to add it to your collection.',
  species: 'A new species was spotted here. Build nearby and it may come out for a <b>photo</b>.',
  water: 'Without a boat upgrade you can only paddle. A <b>guardian</b> in Spain may help with that.',
  guardian: 'A <b>guardian</b> watches this area. Free every farm around it to earn a vehicle.',
  autoWalk: 'Tired of walking? <b>Auto-walk</b> finds the next red tile for you and costs {pity.autoWalkPerSecond} pity per second.',
  outside: 'Out here you can found a <b>new Partner</b>. That is how you reach other parts of the planet.',
  between: 'Stand <b>where red tiles meet</b> to win over several farms at once.',
  wild: 'This land is still wild, so nature can keep it. You build on <b>land you have freed</b>: look for the sprouts.',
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

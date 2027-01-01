/** The regions, the animals that live there, and what each region teaches. */

/** How rare an animal can be, from what you see most. */
export const RARITIES = ['common', 'uncommon', 'rare'];

/** An animal. The last part lists the building styles that it likes. */
const species = (rarity) => (id, name, likes) => ({ id, name, rarity, likes: likes.split(' ') });
const [c, u, r] = RARITIES.map(species);
const cat = c('cat', 'Feral Cat', 'MARKET TOWNSHIP'); // where few others live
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
    cat,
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
    cat,
  ]),
  sea('npacific', 'North Pacific', 20, -160), sea('spacific', 'South Pacific', -20, -140),
  sea('natlantic', 'North Atlantic', 30, -40), sea('satlantic', 'South Atlantic', -20, -20),
  sea('indian', 'Indian Ocean', -15, 70), sea('southern', 'Southern Ocean', -65, 0),
];

export const RESCUED = ['chicken', 'pig', 'cow'];
export const RESCUED_NAMES = { chicken: 'Chickens', pig: 'Pigs', cow: 'Cows' };

/** Animals that live at a Partner once it grows. */
export const RESIDENTS = ['roedeer', 'tortoise', 'wolf', 'pig', 'dog', 'cat'];

/**
 * What every region teaches the others. `title` is what works there, `text` what it does on your planet.
 * The numbers are in economy.js, the rules in lessons.js.
 */
export const LESSONS = {
  europe: { title: 'Nobody changes alone', text: 'Missions :VOTES:+{lessons.europe%}', about: 'missions' },
  africa: { title: 'Trees from old roots', text: 'Wild places :clock:−{lessons.africa%}' },
  southasia: {
    title: 'A price you can count on',
    text: 'Your land earns {lessons.southasia} hours longer while you are away',
  },
  southamerica: { title: 'Trees bring back the water', text: 'Forests cost {lessons.southamerica%} less' },
  oceania: { title: 'Ask who knows the land', text: 'Reserves :VOTES:+{lessons.oceania%}', about: 'RESERVE' },
  eastasia: { title: 'Grandmother’s recipe', text: 'Every step on Crops :PITY:+{lessons.eastasia}' },
  northamerica: { title: 'New life for old barns', text: 'Building on freed land costs {lessons.northamerica%} less' },
  centralamerica: {
    title: 'A forest is worth something',
    text: 'Forests :SIGNUPS:+{lessons.centralamerica%}',
  },
  mena: { title: 'Live with the water there is', text: 'Townships :PITY:+{lessons.mena%}', about: 'TOWNSHIP' },
  seasia: { title: 'A kitchen full of neighbours', text: 'Farmers nearby want to talk {lessons.seasia} farms sooner' },
  siberia: { title: 'Make room, and they return', text: 'Animals for a photo :photo:+{lessons.siberia%}' },
  polar: { title: 'Birches climb the hill again', text: 'Wild places +{lessons.polar}' },
};

// The species. This file joins the entries in species/ and fills in what they leave out. Each is in the file of the part of the world where it's at home, or
// in everywhere.js when that's three or more. Its fields, where a list is written as words in a string:
//   id       kebab-case, unique and PERMANENT: saves and the seeded picks go by it
//   name     its common name, in British English
//   sci      its scientific name
//   group    bird mammal insect spider mollusc amphibian reptile fish shore (crabs, starfish) plant tree fungus, or farm (kept by people: never wild).
//            Lichens count as fungus, mosses and ferns as plant.
//   role     what it does for the rest of nature, a key of ROLES in types.js: what it's best known for, as a walker could see it
//   approach how you photograph it with respect, a key of APPROACHES in types.js: wary (keeps its distance, or you should) · quick (never sits still) ·
//            tiny · night · calm · scenic (trees, and plants that make a landscape)
//   kin      farm animals only: the group of their wild relatives (core/wildlife/groups.js)
//   art      the shape of its model and its icon, a key of CREATURES in data/models/models.js: one per kind of animal, not per species
//            birds    songbird cardinal (with a crest) crow swallow kingfisher (also bee-eaters, rollers) parrot cockatoo toucan (also
//                     hornbills) waterbird (swan, goose) duck heron (also storks, cranes) wader (also ibises) rail gull (also terns,
//                     gannets) penguin owl raptor hen turkey hummingbird (also sunbirds) ostrich (also emus) flamingo pelican cormorant
//                     kiwi peafowl puffin
//            mammals  rodent (marmot, capybara) squirrel (also possums) rabbit deer stag moose antelope goat sheep cow bison pig boar horse
//                     zebra giraffe elephant rhino hippo llama fox wolf (also jackals, hyenas) cat lynx leopard (also jaguars; without
//                     spots a puma) lion tiger bear raccoon badger skunk otter (also weasels, martens) meerkat hedgehog mouse beaver
//                     platypus armadillo (also pangolins) anteater sloth koala kangaroo monkey ape bat seal dolphin
//            small    butterfly (also moths) ladybird beetle bee (also wasps) dragonfly ant cricket cicada mantis glowworm spider snail
//                     shell crab starfish frog reptile (lizards, newts) chameleon snake crocodile turtle fish
//            plants   flower (daisy) poppy dandelion heather bellflower foxglove orchid thistle waterlily clover fern nettle ivy grass
//                     cattail bamboo berry shrub tree baobab acacia conifer palm yucca agave cactus mushroom inkcap puffball bracket lichen
//   tint     its colour in icons, dots and rings: mid-tone, because a white icon stands on it
//   coat     its real colours on the model, by the keys of PAINT in data/models/models.js. main is the one that a skin or shiny changes (left out: the
//            tint). A part with `only` in its shape is drawn only when the coat has its colour: a leopard's spots, a second horn, a long tail.
//   lives, winters, brought, away, visits
//            where it is, as regions (data/world/regions.js), the smallest ones that are true: 'nordic british-isles', not 'europe'. Farm animals: none.
//              lives    at home by itself
//              winters  only there in the cold half of the northern year
//              brought  at home, because people took it there
//              away     at home, but not about in winter
//              visits   turns up very rarely: { regions, seasons }
//   biomes   forest park meadow wetland water beach farmland mountain urban: any of them will do
//   seasons  spring summer autumn winter, the LOCAL ones, when a walker could see it; flowers while they flower, trees all year. Left out: all year.
//   time     day twilight night. Left out: at any time.
//   weather  rain snow clear: more of them in this weather. Left out: it doesn't matter.
//   rarity   1 common · 2 uncommon · 3 rare · 4 very rare, for a walker in the right place: not how it's doing in the world
//   fact     one true, friendly sentence or two short ones, at most 150 characters: no gore, nothing about eating the species, no shaky numbers

import { EVERYWHERE } from './species/everywhere.js';
import { EUROPE } from './species/europe.js';
import { ASIA } from './species/asia.js';
import { AFRICA } from './species/africa.js';
import { AMERICAS } from './species/americas.js';
import { OCEANIA } from './species/oceania.js';
import { FARM } from './species/farm.js';

/** Count it on when species come, go or move: the seeded picks change with it. */
export const CATALOG_VERSION = 5;

const words = (text) => (text ? text.split(' ') : []);
const ALL_YEAR = 'spring summer autumn winter';
const ALL_DAY = 'day twilight night';

export const CATALOG = [...EVERYWHERE, ...EUROPE, ...ASIA, ...AFRICA, ...AMERICAS, ...OCEANIA, ...FARM].map((e) => ({
  ...e,
  lives: words(e.lives),
  winters: words(e.winters),
  brought: words(e.brought),
  away: words(e.away),
  visits: e.visits ? { regions: words(e.visits.regions), seasons: words(e.visits.seasons ?? ALL_YEAR) } : null,
  biomes: words(e.biomes),
  seasons: words(e.seasons ?? ALL_YEAR),
  time: words(e.time ?? ALL_DAY),
  weather: e.weather ? words(e.weather) : null,
}));

// The species in GeoSpotter: who they are, where and when you can meet them, and what they look like. The entries themselves are in
// species/, a file per part of the world; this one says what the fields mean, joins them and fills in what an entry leaves out.
// What the collection tells about them is in data/wildlife/species-info.js. Both apps use it (exported to the Unity app), so constants only.
//
// Which file: the part of the world where it's at home, or `everywhere` when that's three or more. The order in a file doesn't matter.
//
// Fields (only the words listed here). A list is written as words in a string; the game gets it as an array.
//   id       kebab-case, unique and PERMANENT: players' collections refer to it. Never rename or reuse one.
//   name     Its common name, in British English, shown to players.
//   sci      Its scientific name.
//   group    bird mammal insect spider mollusc amphibian reptile fish shore (crabs, starfish) plant tree fungus, or farm (kept by
//            people: rescued only, never wild). Lichens count as fungus, mosses and ferns as plant.
//   role     What it does for the rest of nature, one of ROLES in data/wildlife/types.js: what it's best known for, as a walker could see it.
//   approach How you photograph it with respect, one of APPROACHES in data/wildlife/types.js: wary (keeps its distance, or you should) · quick
//            (never sits still) · tiny · night · calm · scenic (trees, and plants that make a landscape).
//   kin      Farm animals only: the group their wild relatives are in (bird, mammal, fish). It decides whether one can be your buddy, and
//            whose company it keeps (core/wildlife/groups.js).
//   art      The shape of its model and its icon, a key of CREATURES in data/models/models.js: one per kind of animal, not per species.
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
//   tint     The colour of its round icon, its ring on the map and its place in the lists: mid-tone, because a white icon stands on it.
//   coat     Its real colours on the model, where the shape's own aren't right: { main, … } with the keys of PAINT in data/models/models.js.
//            main is the colour its looks and its shiny change (without it: the tint); the others stay as they are. Some parts are only
//            drawn when the coat has their colour (`only` in the shape): a leopard's spots, a second horn, a long tail, a hood.
//   lives, winters, brought, away, visits
//            Where it is, as regions (data/world/regions.js); core/world/regions.js says what each of the five means. The smallest ones that are
//            true: 'nordic british-isles' rather than 'europe'. `visits` is { regions, seasons }. Farm animals have none.
//   biomes   forest park meadow wetland water beach farmland mountain urban: any of them will do.
//   seasons  spring summer autumn winter: when a walker could see it, in LOCAL seasons (the game flips the hemispheres). Flowers count
//            while they flower, trees all year. Left out: all year.
//   time     day twilight night. Left out: at any time.
//   weather  rain snow clear: more of them in this weather (snails after rain, lizards in the sun). Left out: it doesn't matter.
//   rarity   1 common · 2 uncommon · 3 rare · 4 very rare, for a walker in the right place there. Not how it's doing in the world.
//   fact     One true, friendly sentence (or two short ones), at most 150 characters, for families: no gore, nothing about eating the
//            species, no shaky numbers.
//
// The facts and types are drafts until a person has checked them (tools/species.html).

import { EVERYWHERE } from './species/everywhere.js';
import { EUROPE } from './species/europe.js';
import { ASIA } from './species/asia.js';
import { AFRICA } from './species/africa.js';
import { AMERICAS } from './species/americas.js';
import { OCEANIA } from './species/oceania.js';
import { FARM } from './species/farm.js';

/** Counts up when species come, go or move: the seeded picks change with it. */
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

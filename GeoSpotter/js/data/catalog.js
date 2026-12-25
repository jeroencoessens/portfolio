// Species catalogue for GeoSpotter spawns and the field guide.
//
// Each entry is one species that can spawn inside real natural areas. Whether it can appear at a
// spot is decided by real-world context. Every list is an "any of" filter: an entry is eligible
// when the spot matches at least one value in each of realms, biomes, seasons and time.
//
// Fields (closed vocabularies: use only these strings)
//   id       kebab-case, unique and PERMANENT. Never rename or reuse an id: players' collections
//            refer to them. If a species has to go, keep its id reserved forever.
//   name     English common name, shown to players (double-quoted so apostrophes are easy).
//   sci      Scientific name.
//   group    bird | mammal | insect | spider | mollusc | amphibian | reptile | fish | farm | plant | tree | fungus
//            (lichens count as fungus; mosses and ferns as plant; shrubs that grow into trees as tree;
//            farm = domesticated and farmed animals of any kind: rescued only, never wild).
//   role     What it does for the rest of nature, one of ROLES in data/types.js: the one it's best known for, as an ordinary
//            walker could see it. Farm animals: free.
//   approach How you photograph it with respect, one of APPROACHES in data/types.js: wary (keeps its distance) | quick (never sits
//            still) | tiny | night | calm | scenic (trees, and plants that make a landscape).
//   kin      Farm animals only: the group their wild relatives are in (bird | mammal | fish). It decides
//            whether one can be your buddy, and whose company it keeps (core/groups.js).
//   art      The shape of its model and its icon, one of the keys of CREATURES in data/models.js:
//            birds    songbird cardinal (with a crest) crow swallow kingfisher parrot cockatoo toucan owl
//                     raptor waterbird (swan, goose) duck heron wader rail (swamphen, coot) gull penguin hen
//                     turkey
//            mammals  fox wolf cat tiger badger raccoon hedgehog otter seal deer goat horse cow pig sheep
//                     rabbit kangaroo rodent (marmot, capybara) squirrel ape bat
//            small    butterfly bee ladybird dragonfly ant glowworm spider snail shell frog reptile (lizard)
//                     turtle fish
//            plants   flower (daisy) poppy dandelion heather bellflower waterlily clover fern nettle
//                     ivy grass berry shrub tree baobab conifer mushroom inkcap puffball bracket (shelf fungus)
//                     lichen, and palm and cactus, which no species has yet
//            One per kind of animal, not per species. Conventions: jackals and wild dogs → wolf; mink,
//            stoats, martens → otter; possums → squirrel; newts → reptile; moths → butterfly; bees and wasps
//            → bee; other beetles → ladybird; damselflies → dragonfly; kookaburras → kingfisher; ibises →
//            wader; mosses → lichen. (The Unity app gives some species their own models, docs/UNITY.md.)
//   tint     Accent colour (hex) of its round icon, its ring on the map and its place in the lists:
//            mid-tone, because a white icon stands on it, so never pale or black.
//   coat     Its real colours on the 3D model, where the shape's own aren't right: { main, … } with the
//            keys of PAINT in data/models.js. main = the colour its looks and its shiny change (without it:
//            the tint); the others stay as they are in every look.
//   realms   palearctic | nearctic | neotropic | afrotropic | indomalayan | australasian, or ['*'] for
//            near-global species. List a realm only where the species is native or well established.
//            Farm animals have [] (nowhere): they never spawn, roam or appear as wild patients.
//   biomes   forest | park | meadow | wetland | water | beach | farmland | mountain | urban
//   seasons  spring | summer | autumn | winter: when an ordinary walker could see it at the spot, in
//            LOCAL seasons (the game flips hemispheres itself). Migrants and hibernators are left out
//            in their off season, flowers count only while flowering, trees all year.
//            Tropical entries list all four.
//   time     day | twilight | night
//   weather  null, or a list of rain | snow | clear meaning "extra spawns in this weather" (snails,
//            frogs and toads after rain; butterflies and lizards in sunshine). Null for most.
//   rarity   1 common · 2 uncommon · 3 rare · 4 very rare, for an ordinary walker in that habitat
//            (not conservation status).
//   fact     One true, friendly sentence (or two short ones), max ~140 characters. Read by kids and
//            families: no gore, nothing about eating the species, no shaky numbers.
//
// Adding entries: append anywhere (order doesn't matter to the game), check every fact against a
// reliable source, use only the closed values above, and bump CATALOG_VERSION.

// v2: plants, trees and fungi are there at night too. v3 (build 13): species that match the Unity
// prototype's animal models (wildcat, golden jackal, konik, red junglefowl, Bengal tiger, little
// penguin, chimpanzee, grey wolf, European pond turtle). Adding species changes the seeded picks.
// v4 (build 15): farm animals, met only by rescuing them, so the seeded picks stay as they were.
export const CATALOG_VERSION = 4;

export const CATALOG = [
  // ───────────────────────── Western Europe (palearctic): birds ─────────────────────────

  { id: 'european-robin', name: "European robin", sci: 'Erithacus rubecula', group: 'bird', role: 'catcher', approach: 'calm', art: 'songbird', tint: '#d9662e',
    coat: { main: '#7c6b52', light: '#e5632b', cheek: '#e5632b', dark: '#5f513d', beak: '#3b332c', leg: '#8a5a3c' },
    realms: ['palearctic'], biomes: ['park', 'forest', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Robins sing almost all year, even in winter, to defend their patch. Females sing too." },

  { id: 'common-blackbird', name: "Common blackbird", sci: 'Turdus merula', group: 'bird', role: 'sower', approach: 'calm', art: 'songbird', tint: '#c07c0e',
    coat: { main: '#27272c', light: '#313137', dark: '#1b1b1f', beak: '#f2a22b', leg: '#4a3a30' },
    realms: ['palearctic'], biomes: ['park', 'forest', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Male blackbirds are black with an orange beak, but females are brown. Listen for their mellow song at dusk." },

  { id: 'great-tit', name: "Great tit", sci: 'Parus major', group: 'bird', role: 'catcher', approach: 'quick', art: 'songbird', tint: '#b38c10',
    coat: { main: '#7f9449', light: '#f0cf3a', head: '#1f2228', cheek: '#f4f4ee', dark: '#5f7d9c', bar: '#eef1ee', beak: '#2b2b2e', leg: '#5a6470' },
    realms: ['palearctic'], biomes: ['park', 'forest', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "A great tit wears a black 'tie' down its yellow chest. Males have a wider tie than females." },

  { id: 'eurasian-blue-tit', name: "Blue tit", sci: 'Cyanistes caeruleus', group: 'bird', role: 'catcher', approach: 'quick', art: 'songbird', tint: '#3b80c2',
    coat: { main: '#7fa04a', light: '#f3d94a', head: '#f4f5f0', crest: '#3f86d6', dark: '#3a78c4', bar: '#e8f0f4', beak: '#2e3036', leg: '#4f6a8a' },
    realms: ['palearctic'], biomes: ['park', 'forest', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Blue tits are little acrobats: they hang upside down from thin twigs to search for tiny insects." },

  { id: 'common-starling', name: "Common starling", sci: 'Sturnus vulgaris', group: 'bird', role: 'catcher', approach: 'quick', art: 'songbird', tint: '#6b4fa0',
    coat: { main: '#3d3357', light: '#31504e', head: '#322a4c', dark: '#2a2433', beak: '#e8c44a', leg: '#b5654a' },
    realms: ['palearctic', 'nearctic'], biomes: ['urban', 'park', 'farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Starlings are brilliant mimics and can copy other birds, phones and even car alarms." },

  { id: 'european-goldfinch', name: "European goldfinch", sci: 'Carduelis carduelis', group: 'bird', role: 'nibbler', approach: 'quick', art: 'songbird', tint: '#c83a33',
    coat: { main: '#b98a5c', light: '#f1e6d3', head: '#c7332c', crest: '#26262a', cheek: '#f6f2e8', dark: '#26262a', bar: '#f2c62e', beak: '#e8d5bd', leg: '#c9a08a' },
    realms: ['palearctic'], biomes: ['park', 'meadow', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Goldfinches have a red face and gold wing bars, and love the seeds of thistles and teasels." },

  { id: 'carrion-crow', name: "Carrion crow", sci: 'Corvus corone', group: 'bird', role: 'recycler', approach: 'wary', art: 'crow', tint: '#525a6e',
    coat: { main: '#2b2e36', light: '#343842', dark: '#1f2228', beak: '#1d1f24', leg: '#1d1f24' },
    realms: ['palearctic'], biomes: ['urban', 'farmland', 'park', 'meadow', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Crows belong to the corvid family, some of the cleverest birds on Earth, able to solve puzzles." },

  { id: 'eurasian-jay', name: "Eurasian jay", sci: 'Garrulus glandarius', group: 'bird', role: 'sower', approach: 'wary', art: 'songbird', tint: '#ad6f55',
    coat: { main: '#c9967a', light: '#dcae94', crest: '#e6cdbb', cheek: '#2b2a2c', dark: '#2a2a2e', bar: '#3f8fe0', beak: '#2b2b2e', leg: '#8a6a58' },
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Jays bury thousands of acorns in autumn. The ones they forget can grow into new oak trees." },

  { id: 'great-spotted-woodpecker', name: "Great spotted woodpecker", sci: 'Dendrocopos major', group: 'bird', role: 'builder', approach: 'wary', art: 'songbird', tint: '#c0303a',
    coat: { main: '#232427', light: '#efe6d6', head: '#26272b', crest: '#d2332c', cheek: '#f5f1e8', dark: '#26272b', bar: '#f5f3ec', beak: '#3a3b40', leg: '#5a5a60' },
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "In late winter and spring, woodpeckers drum fast on dead branches to say 'this is my patch'." },

  { id: 'mallard', name: "Mallard", sci: 'Anas platyrhynchos', group: 'bird', role: 'nibbler', approach: 'calm', art: 'duck', tint: '#2f8a5a',
    coat: { main: '#b5b1a8', light: '#6b3f2c', head: '#1f7a4a', cheek: '#f6f5ee', dark: '#7a7268', bar: '#3f62d0', beak: '#e8c33a' },
    realms: ['palearctic', 'nearctic'], biomes: ['water', 'wetland', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Only female mallards make the loud 'quack'. Males have a softer, raspy call." },

  { id: 'mute-swan', name: "Mute swan", sci: 'Cygnus olor', group: 'bird', role: 'nibbler', approach: 'calm', art: 'waterbird', tint: '#d06a28',
    coat: { main: '#f6f5f0', light: '#ffffff', dark: '#e2e2df', cheek: '#2b2b2e', beak: '#f07f2a' },
    realms: ['palearctic'], biomes: ['water', 'wetland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Mute swans aren't really silent: their wings make a loud throbbing hum when they fly." },

  { id: 'grey-heron', name: "Grey heron", sci: 'Ardea cinerea', group: 'bird', role: 'hunter', approach: 'wary', art: 'heron', tint: '#6a7f96',
    coat: { main: '#8f9fb3', light: '#eef0f0', head: '#f0f1f0', crest: '#23262d', dark: '#56647a', beak: '#e9ad38', leg: '#a08a58' },
    realms: ['palearctic', 'afrotropic', 'indomalayan'], biomes: ['water', 'wetland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "Herons stand as still as statues by the water. In flight they tuck their neck into an S-shape." },

  { id: 'black-headed-gull', name: "Black-headed gull", sci: 'Chroicocephalus ridibundus', group: 'bird', role: 'recycler', approach: 'quick', art: 'gull', tint: '#b8423a',
    coat: { main: '#b9c2cc', head: '#4a2e25', beak: '#a5322c', leg: '#b03a32' },
    realms: ['palearctic'], biomes: ['beach', 'water', 'urban', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Its 'black' head is really chocolate brown, and in winter it turns white with a dark ear spot." },

  { id: 'european-herring-gull', name: "Herring gull", sci: 'Larus argentatus', group: 'bird', role: 'recycler', approach: 'calm', art: 'gull', tint: '#b38712',
    coat: { main: '#a9b4bf', head: '#f7f7f2', beak: '#f0c23a', leg: '#e8a5a0' },
    realms: ['palearctic'], biomes: ['beach', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Herring gull chicks tap the red spot on a parent's beak to ask to be fed." },

  { id: 'eurasian-oystercatcher', name: "Eurasian oystercatcher", sci: 'Haematopus ostralegus', group: 'bird', role: 'hunter', approach: 'wary', art: 'wader', tint: '#d0601f',
    coat: { main: '#1f2024', light: '#f7f6f1', dark: '#1b1c20', beak: '#ee5a24', leg: '#e58a86', eye: '#d8342a' },
    realms: ['palearctic'], biomes: ['beach', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Oystercatchers are black and white with a long orange beak and a loud, piping 'kleep' call." },

  { id: 'common-buzzard', name: "Common buzzard", sci: 'Buteo buteo', group: 'bird', role: 'hunter', approach: 'wary', art: 'raptor', tint: '#966838',
    coat: { main: '#7d5636', light: '#e0cba6', dark: '#573a26', beak: '#3a3a3e', leg: '#e5b83a' },
    realms: ['palearctic'], biomes: ['farmland', 'meadow', 'forest', 'mountain'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Buzzards soar in slow circles on rising warm air, calling with a high, cat-like mew." },

  { id: 'common-kestrel', name: "Common kestrel", sci: 'Falco tinnunculus', group: 'bird', role: 'hunter', approach: 'quick', art: 'raptor', tint: '#b4622c',
    coat: { main: '#b8683a', light: '#ecd3a8', head: '#8795a6', dark: '#3a302c', beak: '#4a5058', leg: '#e5b83a' },
    realms: ['palearctic'], biomes: ['meadow', 'farmland', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Kestrels can hover in one spot, wings fluttering, while they watch the grass below." },

  { id: 'tawny-owl', name: "Tawny owl", sci: 'Strix aluco', group: 'bird', role: 'hunter', approach: 'night', art: 'owl', tint: '#946436',
    coat: { main: '#8a5f3c', light: '#cfa878', cheek: '#d3b088', dark: '#5c3d27', beak: '#d8bf7a', leg: '#b08a5e' },
    realms: ['palearctic'], biomes: ['forest', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "'Twit-twoo' is often two tawny owls: one calls 'ke-wick' and another answers 'hoo-hoo'." },

  { id: 'barn-owl', name: "Barn owl", sci: 'Tyto alba', group: 'bird', role: 'hunter', approach: 'night', art: 'owl', tint: '#b8833c',
    coat: { main: '#d9a24f', light: '#faf5ea', cheek: '#fbf8f0', dark: '#b98540', beak: '#e8d9b8', leg: '#e9dfcc' },
    realms: ['palearctic'], biomes: ['farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 3,
    fact: "Barn owls fly almost silently, thanks to soft, fringed edges on their feathers." },

  { id: 'common-swift', name: "Common swift", sci: 'Apus apus', group: 'bird', role: 'catcher', approach: 'quick', art: 'swallow', tint: '#5d6884',
    coat: { main: '#3b342f', light: '#453d37', cheek: '#d9d2c6', dark: '#2b2623' },
    realms: ['palearctic'], biomes: ['urban', 'park', 'meadow', 'water'], seasons: ['spring', 'summer'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Swifts can stay up in the air for months without landing, and only come down to nest." },

  { id: 'barn-swallow', name: "Barn swallow", sci: 'Hirundo rustica', group: 'bird', role: 'catcher', approach: 'quick', art: 'swallow', tint: '#2f5a9e',
    coat: { main: '#27406f', light: '#f3e6d3', cheek: '#b8442a', dark: '#1e2f52' },
    realms: ['palearctic', 'nearctic'], biomes: ['farmland', 'meadow', 'water', 'wetland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Swallows fly thousands of kilometres each autumn and often come back to the very same nest." },

  { id: 'eurasian-skylark', name: "Skylark", sci: 'Alauda arvensis', group: 'bird', role: 'nibbler', approach: 'wary', art: 'cardinal', tint: '#9a7744',
    coat: { main: '#b08d5c', light: '#efe2c8', head: '#a88352', cheek: '#d9bf94', dark: '#7d6240', beak: '#8a7458', leg: '#c79a76' },
    realms: ['palearctic'], biomes: ['farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Skylarks sing as they climb high into the sky, and can keep singing for minutes on end." },

  { id: 'alpine-chough', name: "Alpine chough", sci: 'Pyrrhocorax graculus', group: 'bird', role: 'catcher', approach: 'calm', art: 'crow', tint: '#b89612',
    coat: { main: '#1f2126', light: '#2a2c33', dark: '#17191d', beak: '#f0c52e', leg: '#e0452e' },
    realms: ['palearctic'], biomes: ['mountain'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Alpine choughs are black mountain birds with yellow beaks that love to play on the wind near summits." },

  { id: 'common-raven', name: "Common raven", sci: 'Corvus corax', group: 'bird', role: 'recycler', approach: 'wary', art: 'crow', tint: '#4d5878',
    coat: { main: '#23262f', light: '#2c313d', dark: '#1a1d25', beak: '#16181c', leg: '#16181c' },
    realms: ['palearctic', 'nearctic'], biomes: ['mountain', 'forest', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Ravens are among the biggest crows and make many sounds, from deep croaks to bell-like notes." },

  { id: 'common-kingfisher', name: "Common kingfisher", sci: 'Alcedo atthis', group: 'bird', role: 'hunter', approach: 'quick', art: 'kingfisher', tint: '#1a84ba',
    coat: { main: '#1fa3c9', light: '#f0823a', head: '#1784b8', cheek: '#f0823a', dark: '#12739e', beak: '#26282c', leg: '#e2502e' },
    realms: ['palearctic', 'indomalayan'], biomes: ['water', 'wetland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "Kingfishers are usually spotted as a flash of electric blue zooming low over the water." },

  // ───────────────────────── Western Europe: mammals ─────────────────────────

  { id: 'red-fox', name: "Red fox", sci: 'Vulpes vulpes', group: 'mammal', role: 'hunter', approach: 'night', art: 'fox', tint: '#c96226',
    realms: ['palearctic', 'nearctic'], biomes: ['urban', 'park', 'forest', 'farmland', 'meadow', 'mountain', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "Foxes sleep curled up with their bushy tail, called a brush, wrapped around them like a warm scarf." },

  { id: 'european-badger', name: "European badger", sci: 'Meles meles', group: 'mammal', role: 'builder', approach: 'night', art: 'badger', tint: '#6b7282',
    realms: ['palearctic'], biomes: ['forest', 'meadow', 'farmland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 3,
    fact: "Badgers live in family groups in underground tunnels called setts, used for many generations." },

  { id: 'european-hedgehog', name: "European hedgehog", sci: 'Erinaceus europaeus', group: 'mammal', role: 'catcher', approach: 'night', art: 'hedgehog', tint: '#94704e',
    realms: ['palearctic'], biomes: ['park', 'urban', 'meadow', 'forest', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "Hedgehogs roam far at night, so a small gap under a garden fence helps them get around." },

  { id: 'red-squirrel', name: "Red squirrel", sci: 'Sciurus vulgaris', group: 'mammal', role: 'sower', approach: 'quick', art: 'squirrel', tint: '#c0542a',
    coat: { main: '#c0542a', light: '#f7efe4', dark: '#8a3418' },
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Red squirrels don't hibernate: they bury nuts and seeds in autumn and dig them up in winter." },

  { id: 'european-rabbit', name: "European rabbit", sci: 'Oryctolagus cuniculus', group: 'mammal', role: 'nibbler', approach: 'wary', art: 'rabbit', tint: '#9c7e62',
    realms: ['palearctic'], biomes: ['meadow', 'park', 'farmland', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Rabbits live together in burrows called warrens and thump their back feet to warn of danger." },

  { id: 'european-hare', name: "European hare", sci: 'Lepus europaeus', group: 'mammal', role: 'nibbler', approach: 'quick', art: 'rabbit', tint: '#a87644',
    realms: ['palearctic'], biomes: ['farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "In spring, hares sometimes 'box'. Usually it's a female telling an over-keen male to back off." },

  { id: 'roe-deer', name: "Roe deer", sci: 'Capreolus capreolus', group: 'mammal', role: 'nibbler', approach: 'wary', art: 'deer', tint: '#aa6438',
    realms: ['palearctic'], biomes: ['forest', 'farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "Roe deer have a white patch on their rump that flashes when they bound away." },

  { id: 'common-pipistrelle', name: "Common pipistrelle", sci: 'Pipistrellus pipistrellus', group: 'mammal', role: 'catcher', approach: 'night', art: 'bat', tint: '#7a5ba3',
    coat: { main: '#7a5234', light: '#a87f58', dark: '#3a2c28' },
    realms: ['palearctic'], biomes: ['urban', 'park', 'water', 'forest', 'meadow'], seasons: ['spring', 'summer', 'autumn'],
    time: ['twilight', 'night'], weather: null, rarity: 1,
    fact: "This tiny bat finds flying insects in the dark by listening to the echoes of its own calls." },

  { id: 'daubentons-bat', name: "Daubenton's bat", sci: 'Myotis daubentonii', group: 'mammal', role: 'catcher', approach: 'night', art: 'bat', tint: '#5f5596',
    coat: { main: '#7a6250', light: '#d5c8b6', dark: '#46382f' },
    realms: ['palearctic'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "Daubenton's bats skim low over ponds and rivers, scooping insects off the water with their big feet." },

  { id: 'eurasian-otter', name: "Eurasian otter", sci: 'Lutra lutra', group: 'mammal', role: 'hunter', approach: 'night', art: 'otter', tint: '#7a5a3c',
    realms: ['palearctic'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 4,
    fact: "Otters can close their ears and nostrils underwater, and their thick fur keeps them warm." },

  { id: 'chamois', name: "Chamois", sci: 'Rupicapra rupicapra', group: 'mammal', role: 'nibbler', approach: 'wary', art: 'goat', tint: '#8a6442',
    coat: { main: '#9a6e46', light: '#d8bf98', dark: '#4a3526', white: '#8a5f3a', cream: '#3b322b' },
    realms: ['palearctic'], biomes: ['mountain'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Chamois are expert climbers: their hooves have soft, grippy pads for steep, rocky slopes." },

  { id: 'alpine-marmot', name: "Alpine marmot", sci: 'Marmota marmota', group: 'mammal', role: 'builder', approach: 'wary', art: 'rodent', tint: '#a07246',
    realms: ['palearctic'], biomes: ['mountain'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Marmots give a loud whistle to warn each other of danger, then dash into their burrows." },

  { id: 'harbour-seal', name: "Harbour seal", sci: 'Phoca vitulina', group: 'mammal', role: 'hunter', approach: 'wary', art: 'seal', tint: '#748499',
    coat: { main: '#8a949c', light: '#d9dcda', dark: '#5a636b' },
    realms: ['palearctic', 'nearctic'], biomes: ['beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "Harbour seals rest on sandbanks at low tide, often in a 'banana' pose. Watch from a distance!" },

  { id: 'european-wildcat', name: "European wildcat", sci: 'Felis silvestris', group: 'mammal', role: 'hunter', approach: 'night', art: 'cat', tint: '#8c7a5e',
    realms: ['palearctic'], biomes: ['forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 3,
    fact: "Wildcats look like stripy tabby cats, but their bushy tail has thick black rings and a blunt black tip." },

  { id: 'golden-jackal', name: "Golden jackal", sci: 'Canis aureus', group: 'mammal', role: 'recycler', approach: 'night', art: 'wolf', tint: '#b5894a',
    realms: ['palearctic', 'indomalayan'], biomes: ['farmland', 'wetland', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 3,
    fact: "Golden jackals howl together at dusk. All on their own, they are slowly spreading north and west across Europe." },

  { id: 'grey-wolf', name: "Grey wolf", sci: 'Canis lupus', group: 'mammal', role: 'hunter', approach: 'wary', art: 'wolf', tint: '#7c818c',
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'mountain', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 4,
    fact: "Wolves live in family packs and howl to keep in touch, even across several kilometres." },

  { id: 'konik', name: "Konik", sci: 'Equus ferus caballus', group: 'mammal', role: 'nibbler', approach: 'calm', art: 'horse', tint: '#857b6a',
    coat: { main: '#9a9286', dark: '#4a443e' },
    realms: ['palearctic'], biomes: ['meadow', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "'Konik' means 'little horse' in Polish. These hardy, mouse-grey horses graze nature reserves, keeping wet meadows open." },

  // ───────────────────────── Western Europe: insects, spiders, molluscs ─────────────────────────

  { id: 'peacock-butterfly', name: "Peacock butterfly", sci: 'Aglais io', group: 'insect', role: 'pollinator', approach: 'tiny', art: 'butterfly', tint: '#b3323a',
    coat: { main: '#b8342c', light: '#8fbcf0', dark: '#4a332c' },
    realms: ['palearctic'], biomes: ['park', 'meadow', 'forest', 'urban'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: ['clear'], rarity: 1,
    fact: "Peacock butterflies flash four big 'eyes' on their wings to startle birds." },

  { id: 'red-admiral', name: "Red admiral", sci: 'Vanessa atalanta', group: 'insect', role: 'pollinator', approach: 'tiny', art: 'butterfly', tint: '#c43f2d',
    coat: { main: '#e04a28', light: '#f6f4ee', dark: '#241f22' },
    realms: ['palearctic', 'nearctic'], biomes: ['park', 'meadow', 'urban', 'forest'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Red admirals are strong fliers, and many travel long distances north each spring." },

  { id: 'brimstone', name: "Brimstone", sci: 'Gonepteryx rhamni', group: 'insect', role: 'pollinator', approach: 'tiny', art: 'butterfly', tint: '#a8920e',
    coat: { main: '#ece35a', light: '#e08a2e', dark: '#cfc548' },
    realms: ['palearctic'], biomes: ['forest', 'park', 'meadow'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: ['clear'], rarity: 2,
    fact: "Brimstones spend winter as adults, hidden among ivy or holly leaves, and wake on the first warm days." },

  { id: 'common-blue', name: "Common blue", sci: 'Polyommatus icarus', group: 'insect', role: 'pollinator', approach: 'tiny', art: 'butterfly', tint: '#4a74c6',
    coat: { main: '#6f9be8', light: '#f6f8fa', dark: '#46598f' },
    realms: ['palearctic'], biomes: ['meadow', 'beach', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: ['clear'], rarity: 2,
    fact: "Only male common blues are bright blue. The females are mostly brown with orange spots." },

  { id: 'buff-tailed-bumblebee', name: "Buff-tailed bumblebee", sci: 'Bombus terrestris', group: 'insect', role: 'pollinator', approach: 'tiny', art: 'bee', tint: '#b8861e',
    coat: { main: '#efb92b' },
    realms: ['palearctic'], biomes: ['park', 'meadow', 'urban', 'farmland', 'forest'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Bumblebees shiver their flight muscles to warm up, so they can fly on cool days." },

  { id: 'seven-spot-ladybird', name: "Seven-spot ladybird", sci: 'Coccinella septempunctata', group: 'insect', role: 'catcher', approach: 'tiny', art: 'ladybird', tint: '#cc352b',
    realms: ['palearctic', 'nearctic'], biomes: ['park', 'meadow', 'farmland', 'urban'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Ladybirds spend the winter tucked away in sheltered spots, often huddled together in groups." },

  { id: 'common-darter', name: "Common darter", sci: 'Sympetrum striolatum', group: 'insect', role: 'catcher', approach: 'quick', art: 'dragonfly', tint: '#c0482d',
    realms: ['palearctic'], biomes: ['water', 'wetland', 'park', 'meadow'], seasons: ['summer', 'autumn'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Common darters are among the last dragonflies of the year, still flying on sunny autumn days." },

  { id: 'banded-demoiselle', name: "Banded demoiselle", sci: 'Calopteryx splendens', group: 'insect', role: 'catcher', approach: 'tiny', art: 'dragonfly', tint: '#2c6ab4',
    realms: ['palearctic'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Male banded demoiselles flutter like butterflies over slow rivers, flashing dark blue wing bands." },

  { id: 'glow-worm', name: "Glow-worm", sci: 'Lampyris noctiluca', group: 'insect', role: 'hunter', approach: 'night', art: 'glowworm', tint: '#7f9a28',
    realms: ['palearctic'], biomes: ['meadow', 'forest', 'park'], seasons: ['summer'],
    time: ['night'], weather: null, rarity: 3,
    fact: "Glow-worms are beetles. On summer nights the wingless females glow green to attract males." },

  { id: 'large-yellow-underwing', name: "Large yellow underwing", sci: 'Noctua pronuba', group: 'insect', role: 'pollinator', approach: 'night', art: 'butterfly', tint: '#ad7a1c',
    coat: { main: '#eba032', light: '#c9a274', dark: '#6b5038' },
    realms: ['palearctic', 'nearctic'], biomes: ['park', 'meadow', 'urban', 'forest', 'farmland'], seasons: ['summer', 'autumn'],
    time: ['night'], weather: null, rarity: 1,
    fact: "This moth hides its bright yellow hindwings at rest, then flashes them to startle predators." },

  { id: 'garden-spider', name: "Garden spider", sci: 'Araneus diadematus', group: 'spider', role: 'catcher', approach: 'tiny', art: 'spider', tint: '#a86f36',
    realms: ['palearctic', 'nearctic'], biomes: ['park', 'forest', 'urban', 'meadow'], seasons: ['summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Garden spiders spin a fresh round web almost every day, often recycling the old silk." },

  { id: 'garden-snail', name: "Garden snail", sci: 'Cornu aspersum', group: 'mollusc', role: 'recycler', approach: 'tiny', art: 'snail', tint: '#9c7248',
    realms: ['palearctic'], biomes: ['park', 'urban', 'forest', 'meadow', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: ['rain'], rarity: 1,
    fact: "In dry weather, snails seal their shell with a thin layer of dried slime to stay moist." },

  { id: 'common-periwinkle', name: "Common periwinkle", sci: 'Littorina littorea', group: 'mollusc', role: 'nibbler', approach: 'tiny', art: 'shell', tint: '#6e5a4c',
    realms: ['palearctic', 'nearctic'], biomes: ['beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Periwinkles graze algae on rocks and shut a little trapdoor to stay wet when the tide goes out." },

  // ───────────────────────── Western Europe: amphibians and reptiles ─────────────────────────

  { id: 'common-frog', name: "Common frog", sci: 'Rana temporaria', group: 'amphibian', role: 'catcher', approach: 'tiny', art: 'frog', tint: '#7a8634',
    realms: ['palearctic'], biomes: ['wetland', 'water', 'park', 'meadow', 'forest'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: ['rain'], rarity: 1,
    fact: "Common frogs gather in ponds in early spring to lay big clumps of frogspawn." },

  { id: 'common-toad', name: "Common toad", sci: 'Bufo bufo', group: 'amphibian', role: 'catcher', approach: 'night', art: 'frog', tint: '#957044',
    realms: ['palearctic'], biomes: ['forest', 'park', 'meadow', 'wetland', 'urban'], seasons: ['spring', 'summer', 'autumn'],
    time: ['twilight', 'night'], weather: ['rain'], rarity: 2,
    fact: "Each spring, toads walk back to the pond where they hatched, and volunteers help them cross roads." },

  { id: 'smooth-newt', name: "Smooth newt", sci: 'Lissotriton vulgaris', group: 'amphibian', role: 'catcher', approach: 'tiny', art: 'reptile', tint: '#c46a28',
    coat: { main: '#7d7442', light: '#ec8a2e', dark: '#55502c' },
    realms: ['palearctic'], biomes: ['wetland', 'water', 'park'], seasons: ['spring', 'summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "In spring, male smooth newts grow a wavy crest along their back and tail to impress females." },

  { id: 'common-lizard', name: "Common lizard", sci: 'Zootoca vivipara', group: 'reptile', role: 'catcher', approach: 'quick', art: 'reptile', tint: '#787040',
    coat: { main: '#8f7d48', light: '#d9cc98', dark: '#54462c' },
    realms: ['palearctic'], biomes: ['meadow', 'beach', 'mountain', 'forest'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: ['clear'], rarity: 2,
    fact: "In most places, common lizards give birth to live babies instead of laying eggs." },

  { id: 'european-pond-turtle', name: "European pond turtle", sci: 'Emys orbicularis', group: 'reptile', role: 'catcher', approach: 'wary', art: 'turtle', tint: '#66703e',
    coat: { main: '#4c5138', light: '#d8c267', head: '#5f6438', dark: '#363b28' },
    realms: ['palearctic'], biomes: ['wetland', 'water'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: ['clear'], rarity: 3,
    fact: "European pond turtles bask on logs in the sun, and plop into the water at the first sign of danger." },

  // ───────────────────────── Western Europe: fish ─────────────────────────

  { id: 'three-spined-stickleback', name: "Three-spined stickleback", sci: 'Gasterosteus aculeatus', group: 'fish', role: 'catcher', approach: 'tiny', art: 'fish', tint: '#c0443a',
    coat: { main: '#6f8f86', light: '#dc4630', dark: '#56706a', bar: '#5b7a72' },
    realms: ['palearctic', 'nearctic'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "In spring, male sticklebacks get a red throat and build a little nest of plant bits for the eggs." },

  { id: 'common-roach', name: "Roach", sci: 'Rutilus rutilus', group: 'fish', role: 'catcher', approach: 'quick', art: 'fish', tint: '#5f82a8',
    coat: { main: '#8fa9bd', light: '#eef2f2', dark: '#d2603c', bar: '#8fa9bd' },
    realms: ['palearctic'], biomes: ['water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Roach are silvery fish with red eyes and reddish fins that swim in shoals in lakes and slow rivers." },

  { id: 'european-perch', name: "European perch", sci: 'Perca fluviatilis', group: 'fish', role: 'hunter', approach: 'quick', art: 'fish', tint: '#6a8834',
    coat: { main: '#8a9a3e', light: '#ece6bd', dark: '#dd5a2c', bar: '#46562a' },
    realms: ['palearctic'], biomes: ['water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Perch have dark stripes down their sides and a spiky fin on their back." },

  // ───────────────────────── Western Europe: wildflowers, plants, ferns ─────────────────────────

  { id: 'snowdrop', name: "Snowdrop", sci: 'Galanthus nivalis', group: 'plant', role: 'blossom', approach: 'tiny', art: 'bellflower', tint: '#5a9a68',
    coat: { main: '#fbfcf8', yellow: '#8fc06a' },
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['winter', 'spring'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Snowdrops are among the first flowers of the year, sometimes poking up through the snow." },

  { id: 'common-bluebell', name: "Bluebell", sci: 'Hyacinthoides non-scripta', group: 'plant', role: 'blossom', approach: 'tiny', art: 'bellflower', tint: '#5a5fc4',
    coat: { main: '#6a6fe0', yellow: '#f3efc4' },
    realms: ['palearctic'], biomes: ['forest'], seasons: ['spring'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Bluebells turn old woods into blue carpets. Walk around them: trampled plants take years to recover." },

  { id: 'wood-anemone', name: "Wood anemone", sci: 'Anemone nemorosa', group: 'plant', role: 'blossom', approach: 'tiny', art: 'flower', tint: '#9670b4',
    coat: { main: '#fbf8f8' },
    realms: ['palearctic'], biomes: ['forest'], seasons: ['spring'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Wood anemones spread very slowly, so a big carpet of them can be a sign of a very old wood." },

  { id: 'common-daisy', name: "Daisy", sci: 'Bellis perennis', group: 'plant', role: 'blossom', approach: 'tiny', art: 'flower', tint: '#c95f84',
    coat: { main: '#ffffff' },
    realms: ['palearctic'], biomes: ['meadow', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "'Daisy' comes from 'day's eye': the flower opens in the morning and closes in the evening." },

  { id: 'common-poppy', name: "Common poppy", sci: 'Papaver rhoeas', group: 'plant', role: 'blossom', approach: 'tiny', art: 'poppy', tint: '#d0382b',
    coat: { main: '#e4392b', yellow: '#2b2a2c' },
    realms: ['palearctic'], biomes: ['farmland', 'meadow', 'urban'], seasons: ['summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Poppy seeds can wait in the soil for many years and sprout when the ground is dug up." },

  { id: 'white-clover', name: "White clover", sci: 'Trifolium repens', group: 'plant', role: 'blossom', approach: 'tiny', art: 'clover', tint: '#4b964a',
    coat: { main: '#f3e9ea', light: '#f0c3cf', leaf: '#4f9e4d' },
    realms: ['palearctic'], biomes: ['park', 'meadow', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Clover leaves almost always have three leaflets, which is why a four-leaf clover feels so lucky." },

  { id: 'heather', name: "Heather", sci: 'Calluna vulgaris', group: 'plant', role: 'blossom', approach: 'scenic', art: 'heather', tint: '#9c4e96',
    coat: { main: '#b35bab', light: '#d9a3d2' },
    realms: ['palearctic'], biomes: ['meadow', 'mountain', 'forest'], seasons: ['summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "In late summer, heather turns whole heaths purple and buzzes with bees." },

  { id: 'gorse', name: "Gorse", sci: 'Ulex europaeus', group: 'plant', role: 'builder', approach: 'scenic', art: 'shrub', tint: '#b38a10',
    coat: { main: '#5f8238', dark: '#46662c', yellow: '#f5c81f' },
    realms: ['palearctic'], biomes: ['meadow', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "You can find gorse in flower in almost any month, and its blossom smells a bit like coconut." },

  { id: 'ivy', name: "Ivy", sci: 'Hedera helix', group: 'plant', role: 'feeder', approach: 'scenic', art: 'ivy', tint: '#3d7a3c',
    coat: { main: '#3f8242', light: '#6fa35c', dark: '#2c5f38' },
    realms: ['palearctic'], biomes: ['forest', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Ivy flowers in autumn when little else does, feeding late bees, and its berries feed birds in winter." },

  { id: 'stinging-nettle', name: "Stinging nettle", sci: 'Urtica dioica', group: 'plant', role: 'feeder', approach: 'tiny', art: 'nettle', tint: '#4c7d38',
    coat: { main: '#4f8c3c', light: '#c2cf8e' },
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park', 'meadow', 'farmland', 'wetland', 'urban'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Nettles sting to protect themselves, but they are a nursery for many caterpillars, like the peacock's." },

  { id: 'white-water-lily', name: "White water lily", sci: 'Nymphaea alba', group: 'plant', role: 'blossom', approach: 'scenic', art: 'waterlily', tint: '#46965e',
    coat: { main: '#fdfcf6' },
    realms: ['palearctic'], biomes: ['water'], seasons: ['summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Water lily flowers open in the morning sun and close again in the afternoon." },

  { id: 'marram-grass', name: "Marram grass", sci: 'Ammophila arenaria', group: 'plant', role: 'builder', approach: 'scenic', art: 'grass', tint: '#8c8742',
    coat: { main: '#a9b37a', light: '#e6d49c', leaf: '#93a878' },
    realms: ['palearctic'], biomes: ['beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Marram grass holds sand dunes together with long roots, and keeps growing up through fresh sand." },

  { id: 'sea-holly', name: "Sea holly", sci: 'Eryngium maritimum', group: 'plant', role: 'blossom', approach: 'tiny', art: 'flower', tint: '#6688b0',
    coat: { main: '#86a8dc', yellow: '#5f7fb8', leaf: '#9fbac2', stem: '#86a3b0' },
    realms: ['palearctic'], biomes: ['beach'], seasons: ['summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 3,
    fact: "Sea holly has spiky blue-grey leaves with a waxy coat that saves water on dry sand dunes." },

  { id: 'edelweiss', name: "Edelweiss", sci: 'Leontopodium nivale subsp. alpinum', group: 'plant', role: 'blossom', approach: 'tiny', art: 'flower', tint: '#84957a',
    coat: { main: '#f3f3ec', yellow: '#e0c65a', leaf: '#b3c0a4', stem: '#9cb08c' },
    realms: ['palearctic'], biomes: ['mountain'], seasons: ['summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 4,
    fact: "Woolly hairs protect edelweiss from cold and strong sun. It's protected, so leave it where it grows." },

  { id: 'trumpet-gentian', name: "Trumpet gentian", sci: 'Gentiana acaulis', group: 'plant', role: 'blossom', approach: 'tiny', art: 'poppy', tint: '#2f55c2',
    coat: { main: '#2b52dc', yellow: '#dfe6ff' },
    realms: ['palearctic'], biomes: ['mountain'], seasons: ['spring', 'summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Trumpet gentians have deep blue flowers that close up when clouds cover the sun." },

  { id: 'male-fern', name: "Male fern", sci: 'Dryopteris filix-mas', group: 'plant', role: 'builder', approach: 'scenic', art: 'fern', tint: '#5a8a3a',
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Ferns have no flowers or seeds: they spread with tiny spores from brown dots under their leaves." },

  // ───────────────────────── Western Europe: trees ─────────────────────────

  { id: 'english-oak', name: "English oak", sci: 'Quercus robur', group: 'tree', role: 'feeder', approach: 'scenic', art: 'tree', tint: '#678834',
    realms: ['palearctic'], biomes: ['forest', 'park', 'farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Oaks support more kinds of wildlife than almost any other tree, from tiny insects to birds and bats." },

  { id: 'european-beech', name: "European beech", sci: 'Fagus sylvatica', group: 'tree', role: 'feeder', approach: 'scenic', art: 'tree', tint: '#a06e2c',
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Young beech trees and hedges often keep their dry brown leaves all winter, rustling in the wind." },

  { id: 'silver-birch', name: "Silver birch", sci: 'Betula pendula', group: 'tree', role: 'feeder', approach: 'scenic', art: 'tree', tint: '#7c9a3e',
    coat: { main: '#8fb04a', wood: '#eceae4' },
    realms: ['palearctic'], biomes: ['forest', 'park', 'meadow', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Silver birches are pioneers: they are often the first trees to grow on bare, open ground." },

  { id: 'horse-chestnut', name: "Horse chestnut", sci: 'Aesculus hippocastanum', group: 'tree', role: 'blossom', approach: 'scenic', art: 'tree', tint: '#9c4e2a',
    realms: ['palearctic'], biomes: ['park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Its shiny brown seeds are conkers, and children have played conker games for generations." },

  { id: 'scots-pine', name: "Scots pine", sci: 'Pinus sylvestris', group: 'tree', role: 'feeder', approach: 'scenic', art: 'conifer', tint: '#3f7a56',
    realms: ['palearctic'], biomes: ['forest', 'mountain', 'meadow', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "High up the trunk, Scots pine bark turns orange-red and glows in the evening sun." },

  { id: 'white-willow', name: "White willow", sci: 'Salix alba', group: 'tree', role: 'blossom', approach: 'scenic', art: 'tree', tint: '#749752',
    realms: ['palearctic'], biomes: ['water', 'wetland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Willow bark contains salicin, a natural substance that helped inspire the invention of aspirin." },

  { id: 'london-plane', name: "London plane", sci: 'Platanus × hispanica', group: 'tree', role: 'feeder', approach: 'scenic', art: 'tree', tint: '#728a48',
    realms: ['palearctic'], biomes: ['urban', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "London planes have patchy, camouflage-like bark that peels off in flakes, and they thrive in busy cities." },

  { id: 'hawthorn', name: "Hawthorn", sci: 'Crataegus monogyna', group: 'tree', role: 'feeder', approach: 'scenic', art: 'shrub', tint: '#b4413b',
    coat: { main: '#64904a', dark: '#46703a', yellow: '#f6eff0' },
    realms: ['palearctic'], biomes: ['farmland', 'park', 'meadow', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Hawthorn is also called the May tree for its spring blossom, and its red berries feed birds in winter." },

  { id: 'norway-spruce', name: "Norway spruce", sci: 'Picea abies', group: 'tree', role: 'feeder', approach: 'scenic', art: 'conifer', tint: '#3a664a',
    realms: ['palearctic'], biomes: ['mountain', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Norway spruce is a classic Christmas tree. Spruce cones hang down, while fir cones stand up." },

  { id: 'rowan', name: "Rowan", sci: 'Sorbus aucuparia', group: 'tree', role: 'feeder', approach: 'scenic', art: 'berry', tint: '#c44a28',
    realms: ['palearctic'], biomes: ['mountain', 'forest', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Rowan can grow higher up mountains than most trees, and its red berries feed thrushes in autumn." },

  { id: 'holly', name: "Holly", sci: 'Ilex aquifolium', group: 'tree', role: 'feeder', approach: 'scenic', art: 'berry', tint: '#b0262e',
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Only female holly trees grow red berries. Male trees have flowers but never berries." },

  // ───────────────────────── Western Europe: fungi and lichens ─────────────────────────

  { id: 'fly-agaric', name: "Fly agaric", sci: 'Amanita muscaria', group: 'fungus', role: 'feeder', approach: 'tiny', art: 'mushroom', tint: '#d03328',
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park'], seasons: ['autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 3,
    fact: "This fairy-tale toadstool lives in partnership with the roots of birch and pine trees. Look, don't touch!" },

  { id: 'jelly-ear', name: "Jelly ear", sci: 'Auricularia auricula-judae', group: 'fungus', role: 'recycler', approach: 'tiny', art: 'bracket', tint: '#8a4a3a',
    coat: { main: '#8f4f3e', white: '#a8654f', dark: '#74392c', wood: '#8a7a66' },
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['autumn', 'winter', 'spring'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Jelly ear fungus looks and feels like a soft brown ear, and often grows on elder branches." },

  { id: 'sulphur-tuft', name: "Sulphur tuft", sci: 'Hypholoma fasciculare', group: 'fungus', role: 'recycler', approach: 'tiny', art: 'mushroom', tint: '#b08410',
    coat: { main: '#eec23c', white: '#e0932c', cream: '#ecdc8a' },
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park'], seasons: ['summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Sulphur tuft grows in bright yellow clusters on old stumps and helps turn dead wood back into soil." },

  { id: 'turkey-tail', name: "Turkey tail", sci: 'Trametes versicolor', group: 'fungus', role: 'recycler', approach: 'tiny', art: 'bracket', tint: '#86684a',
    coat: { main: '#8a6a4c', white: '#efe6d2', dark: '#5e4632' },
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Turkey tail grows in stripy fans on dead wood, like the spread-out tail of a turkey." },

  { id: 'shaggy-inkcap', name: "Shaggy inkcap", sci: 'Coprinus comatus', group: 'fungus', role: 'recycler', approach: 'tiny', art: 'inkcap', tint: '#857c6a',
    coat: { main: '#f3ede0', white: '#c9ab88' },
    realms: ['palearctic', 'nearctic'], biomes: ['park', 'meadow', 'urban'], seasons: ['autumn'],
    time: ['day', 'twilight', 'night'], weather: ['rain'], rarity: 2,
    fact: "As it ages, the shaggy inkcap's cap melts into black, inky drips, starting from the edge." },

  { id: 'common-puffball', name: "Common puffball", sci: 'Lycoperdon perlatum', group: 'fungus', role: 'recycler', approach: 'tiny', art: 'puffball', tint: '#9c8862',
    coat: { main: '#efe6d4', light: '#ddcfb4', white: '#cdb894', dark: '#6b5a42' },
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'meadow', 'park'], seasons: ['summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: ['rain'], rarity: 2,
    fact: "When a raindrop hits a ripe puffball, it puffs out a little cloud of spores like smoke." },

  { id: 'birch-polypore', name: "Birch polypore", sci: 'Fomitopsis betulina', group: 'fungus', role: 'recycler', approach: 'tiny', art: 'bracket', tint: '#9a7e58',
    coat: { main: '#cdb594', white: '#efe3cd', dark: '#b3956f', wood: '#e9e7e1' },
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Birch polypore grows only on birch trees. Ötzi the Iceman carried pieces of it over 5,000 years ago." },

  { id: 'common-orange-lichen', name: "Common orange lichen", sci: 'Xanthoria parietina', group: 'fungus', role: 'builder', approach: 'tiny', art: 'lichen', tint: '#cc7a18',
    coat: { main: '#f0a22e', dark: '#cf6d18', light: '#f7c866' },
    realms: ['palearctic'], biomes: ['urban', 'park', 'beach', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "This bright orange lichen grows on walls, roofs and tree bark, and loves places rich in nitrogen." },

  // ───────────────────────── Near-global ─────────────────────────

  { id: 'rock-pigeon', name: "Rock pigeon", sci: 'Columba livia', group: 'bird', role: 'nibbler', approach: 'calm', art: 'songbird', tint: '#76839f',
    coat: { main: '#8e9bb0', light: '#7f73a6', head: '#5b6b82', cheek: '#4f9a86', dark: '#7b879a', bar: '#2f343d', beak: '#3a3b3f', leg: '#d2604f' },
    realms: ['*'], biomes: ['urban', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "City pigeons descend from wild rock doves, which nest on sea cliffs." },

  { id: 'house-sparrow', name: "House sparrow", sci: 'Passer domesticus', group: 'bird', role: 'nibbler', approach: 'calm', art: 'songbird', tint: '#98693c',
    coat: { main: '#a8703f', light: '#d9cfbf', head: '#8a5a38', crest: '#7d7a78', cheek: '#e4ddd0', dark: '#6b4a30', bar: '#efe6d6', beak: '#3b3632', leg: '#b07a58' },
    realms: ['*'], biomes: ['urban', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "House sparrows love a dust bath, fluffing up in dry earth to keep their feathers clean." },

  { id: 'common-dandelion', name: "Dandelion", sci: 'Taraxacum officinale', group: 'plant', role: 'blossom', approach: 'tiny', art: 'dandelion', tint: '#c48c0e',
    coat: { main: '#f8c81f', yellow: '#f0a51c' },
    realms: ['*'], biomes: ['meadow', 'park', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "A dandelion clock is a ball of seeds, each with its own tiny parachute to ride the wind." },

  { id: 'silvery-thread-moss', name: "Silvery thread-moss", sci: 'Bryum argenteum', group: 'plant', role: 'builder', approach: 'tiny', art: 'lichen', tint: '#71905a',
    coat: { main: '#86a860', dark: '#6b9048', light: '#cbdcb4' },
    realms: ['*'], biomes: ['urban', 'park', 'mountain'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "This silvery moss grows in pavement cracks on every continent, even Antarctica." },

  { id: 'chewing-gum-lichen', name: "Chewing-gum lichen", sci: 'Protoparmeliopsis muralis', group: 'fungus', role: 'builder', approach: 'tiny', art: 'lichen', tint: '#808d64',
    coat: { main: '#c3cbaa', dark: '#97a27b', light: '#dfe5cd' },
    realms: ['*'], biomes: ['urban', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "A lichen is a fungus and an alga living as a team. This one makes pale spots on pavements, like chewing gum." },

  { id: 'common-reed', name: "Common reed", sci: 'Phragmites australis', group: 'plant', role: 'builder', approach: 'scenic', art: 'grass', tint: '#8c7e46',
    coat: { main: '#93a657', light: '#9a7566', leaf: '#7ea45a' },
    realms: ['*'], biomes: ['wetland', 'water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Reed beds are hidden homes for many birds, and the tall stems stay standing all winter." },

  // ───────────────────────── Nearctic ─────────────────────────

  { id: 'american-robin', name: "American robin", sci: 'Turdus migratorius', group: 'bird', role: 'catcher', approach: 'calm', art: 'songbird', tint: '#c4602a',
    coat: { main: '#6b6660', light: '#cf5a26', head: '#2f2d2e', dark: '#55504b', beak: '#e8b93c', leg: '#5a4a40' },
    realms: ['nearctic'], biomes: ['park', 'urban', 'forest', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Despite its name, the American robin is a thrush, a cousin of the European blackbird." },

  { id: 'northern-cardinal', name: "Northern cardinal", sci: 'Cardinalis cardinalis', group: 'bird', role: 'nibbler', approach: 'quick', art: 'cardinal', tint: '#c02430',
    coat: { main: '#cf2a30', light: '#dc4a42', cheek: '#2a2022', dark: '#a82329', beak: '#f0722f', leg: '#7d4a42' },
    realms: ['nearctic'], biomes: ['park', 'urban', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Male cardinals are bright red. Unlike in many songbirds, female cardinals sing too." },

  { id: 'eastern-grey-squirrel', name: "Eastern grey squirrel", sci: 'Sciurus carolinensis', group: 'mammal', role: 'sower', approach: 'calm', art: 'squirrel', tint: '#74737f',
    coat: { main: '#8b8a8c', light: '#f3f0ea', dark: '#b9b7b4' },
    realms: ['nearctic'], biomes: ['park', 'urban', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Grey squirrels bury nuts one by one all over the place, and find many again by memory and smell." },

  { id: 'raccoon', name: "Raccoon", sci: 'Procyon lotor', group: 'mammal', role: 'recycler', approach: 'night', art: 'raccoon', tint: '#5f6d7c',
    coat: { main: '#8d8f93', light: '#c9c8c4', dark: '#4a4b50' },
    realms: ['nearctic'], biomes: ['urban', 'park', 'forest', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "Raccoons have super-sensitive front paws and often feel things carefully, even underwater." },

  { id: 'white-tailed-deer', name: "White-tailed deer", sci: 'Odocoileus virginianus', group: 'mammal', role: 'nibbler', approach: 'wary', art: 'deer', tint: '#a46c38',
    realms: ['nearctic'], biomes: ['forest', 'meadow', 'farmland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "When alarmed, white-tailed deer raise their tail like a white flag as they bound away." },

  { id: 'monarch-butterfly', name: "Monarch butterfly", sci: 'Danaus plexippus', group: 'insect', role: 'pollinator', approach: 'tiny', art: 'butterfly', tint: '#cf6a18',
    coat: { main: '#ee7f1e', light: '#ffffff', dark: '#201c1c' },
    realms: ['nearctic'], biomes: ['meadow', 'park', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Each autumn, millions of monarchs fly thousands of kilometres to spend winter in Mexico's mountain forests." },

  { id: 'sugar-maple', name: "Sugar maple", sci: 'Acer saccharum', group: 'tree', role: 'feeder', approach: 'scenic', art: 'tree', tint: '#c94c24',
    realms: ['nearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Sugar maples glow orange and red in autumn, and their sweet spring sap is made into maple syrup." },

  { id: 'canada-goose', name: "Canada goose", sci: 'Branta canadensis', group: 'bird', role: 'nibbler', approach: 'calm', art: 'waterbird', tint: '#6a5a4a',
    coat: { main: '#8a7660', light: '#e3dacb', head: '#1f1f22', cheek: '#f4f2ea', dark: '#5f5040', beak: '#1d1d20' },
    realms: ['nearctic', 'palearctic'], biomes: ['water', 'park', 'wetland', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Canada geese fly in V-shaped flocks and honk to keep in touch. Some now live wild in Europe too." },

  // ───────────────────────── Neotropic ─────────────────────────

  { id: 'rufous-hornero', name: "Rufous hornero", sci: 'Furnarius rufus', group: 'bird', role: 'builder', approach: 'calm', art: 'songbird', tint: '#b87032',
    coat: { main: '#b5713a', light: '#e9d6b8', head: '#a8683a', dark: '#9a5a2e', beak: '#6b5a4a', leg: '#8a7a6a' },
    realms: ['neotropic'], biomes: ['urban', 'park', 'farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Horneros build round mud nests shaped like old clay ovens, which is how they got their name." },

  { id: 'great-kiskadee', name: "Great kiskadee", sci: 'Pitangus sulphuratus', group: 'bird', role: 'catcher', approach: 'quick', art: 'songbird', tint: '#b88a12',
    coat: { main: '#8a7442', light: '#f3d02f', head: '#f6f4ec', crest: '#26252a', cheek: '#26252a', dark: '#9a6a3a', beak: '#2b2b2e', leg: '#3a3a3c' },
    realms: ['neotropic'], biomes: ['park', 'urban', 'water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "The great kiskadee is named after its loud call, which sounds like 'kis-ka-dee!'" },

  { id: 'toco-toucan', name: "Toco toucan", sci: 'Ramphastos toco', group: 'bird', role: 'sower', approach: 'wary', art: 'toucan', tint: '#d4741c',
    coat: { main: '#1d1e22', light: '#f7f5ec', cheek: '#f0a12c', dark: '#17181b', beak: '#f58a1f', leg: '#5a83b0', eye: '#23346b' },
    realms: ['neotropic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "A toucan's huge beak is light, full of air spaces, and helps the bird lose heat on hot days." },

  { id: 'green-iguana', name: "Green iguana", sci: 'Iguana iguana', group: 'reptile', role: 'nibbler', approach: 'calm', art: 'reptile', tint: '#5a9438',
    coat: { main: '#5fa83e', light: '#a8cf7a', head: '#79b862', dark: '#3f7a34' },
    realms: ['neotropic'], biomes: ['park', 'forest', 'water', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Green iguanas love to bask in trees beside water, and they are excellent swimmers." },

  { id: 'capybara', name: "Capybara", sci: 'Hydrochoerus hydrochaeris', group: 'mammal', role: 'nibbler', approach: 'calm', art: 'rodent', tint: '#96683c',
    realms: ['neotropic'], biomes: ['wetland', 'water', 'park', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "Capybaras are the world's largest rodents, and they like to stay close to water." },

  { id: 'blue-morpho', name: "Blue morpho", sci: 'Morpho peleides', group: 'insect', role: 'recycler', approach: 'quick', art: 'butterfly', tint: '#2a6ad0',
    coat: { main: '#2f86f5', light: '#dbeaff', dark: '#17192c' },
    realms: ['neotropic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "The blue morpho's shimmer isn't blue paint: tiny scales on its wings bend the light." },

  { id: 'leafcutter-ant', name: "Leafcutter ant", sci: 'Atta cephalotes', group: 'insect', role: 'builder', approach: 'tiny', art: 'ant', tint: '#a0522a',
    realms: ['neotropic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'night'], weather: null, rarity: 2,
    fact: "Leafcutter ants don't eat the leaves they carry: they use them to grow a fungus garden underground." },

  { id: 'jacaranda', name: "Jacaranda", sci: 'Jacaranda mimosifolia', group: 'tree', role: 'blossom', approach: 'scenic', art: 'tree', tint: '#825ec0',
    coat: { main: '#a184ea' },
    realms: ['neotropic'], biomes: ['urban', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "When jacarandas bloom, whole streets turn purple with their bell-shaped flowers." },

  // ───────────────────────── Afrotropic ─────────────────────────

  { id: 'hadeda-ibis', name: "Hadeda ibis", sci: 'Bostrychia hagedash', group: 'bird', role: 'catcher', approach: 'calm', art: 'wader', tint: '#787454',
    coat: { main: '#7d7259', light: '#8f8468', head: '#857a62', dark: '#4f6a50', beak: '#3b3530', leg: '#5a4a44' },
    realms: ['afrotropic'], biomes: ['urban', 'park', 'meadow', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Hadedas are named after their loud 'ha-ha-hadeda' call, often heard at dawn." },

  { id: 'common-bulbul', name: "Common bulbul", sci: 'Pycnonotus barbatus', group: 'bird', role: 'sower', approach: 'quick', art: 'cardinal', tint: '#9a7a46',
    coat: { main: '#8a7358', light: '#cfc2ac', head: '#4a3c30', dark: '#6b5844', beak: '#2b2826', leg: '#3a3532' },
    realms: ['afrotropic'], biomes: ['urban', 'park', 'farmland', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "The common bulbul is one of Africa's most widespread garden birds, with a cheerful, bubbly song." },

  { id: 'african-fish-eagle', name: "African fish eagle", sci: 'Haliaeetus vocifer', group: 'bird', role: 'hunter', approach: 'wary', art: 'raptor', tint: '#8a4a2a',
    coat: { main: '#7a3a20', light: '#f7f4ec', head: '#f9f7f0', dark: '#2b2422', beak: '#2e3036', leg: '#edbf3a' },
    realms: ['afrotropic'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "The African fish eagle's ringing call is so famous it's often called 'the voice of Africa'." },

  { id: 'spotted-eagle-owl', name: "Spotted eagle-owl", sci: 'Bubo africanus', group: 'bird', role: 'hunter', approach: 'night', art: 'owl', tint: '#8c7858',
    coat: { main: '#8f8069', light: '#ddd2bd', cheek: '#cfc3ac', dark: '#5f5342', beak: '#4a4640', leg: '#b5a88f' },
    realms: ['afrotropic'], biomes: ['urban', 'park', 'meadow', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "Spotted eagle-owls have ear tufts and yellow eyes, and often live in quiet suburbs." },

  { id: 'rock-hyrax', name: "Rock hyrax", sci: 'Procavia capensis', group: 'mammal', role: 'nibbler', approach: 'wary', art: 'rodent', tint: '#8a6a4a',
    realms: ['afrotropic'], biomes: ['mountain', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Rock hyraxes look like big guinea pigs, yet their closest living relatives include elephants." },

  { id: 'red-headed-rock-agama', name: "Red-headed rock agama", sci: 'Agama agama', group: 'reptile', role: 'catcher', approach: 'quick', art: 'reptile', tint: '#cc562c',
    coat: { main: '#3f5796', light: '#6d86c4', head: '#e8562c', dark: '#26376b' },
    realms: ['afrotropic'], biomes: ['urban', 'park', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Male rock agamas have bright orange heads and do push-ups to show off to rivals." },

  { id: 'baobab', name: "Baobab", sci: 'Adansonia digitata', group: 'tree', role: 'builder', approach: 'scenic', art: 'baobab', tint: '#967654',
    coat: { main: '#7ea04c', wood: '#a48a74' },
    realms: ['afrotropic'], biomes: ['meadow', 'farmland', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Baobabs store water in their huge trunks, and some have lived for well over a thousand years." },

  { id: 'plain-tiger', name: "Plain tiger", sci: 'Danaus chrysippus', group: 'insect', role: 'pollinator', approach: 'tiny', art: 'butterfly', tint: '#c87624',
    coat: { main: '#e0912f', light: '#fbf6ea', dark: '#33241e' },
    realms: ['afrotropic', 'indomalayan'], biomes: ['meadow', 'park', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Its bold orange wings warn birds to stay away, and some harmless butterflies copy its look." },

  { id: 'chimpanzee', name: "Chimpanzee", sci: 'Pan troglodytes', group: 'mammal', role: 'sower', approach: 'wary', art: 'ape', tint: '#6f5646',
    coat: { main: '#37302d', dark: '#443b37', cheek: '#c99b7a', skin: '#6b5246' },
    realms: ['afrotropic'], biomes: ['forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "Chimpanzees use tools, like sticks to fish for termites. Every night they build a fresh, leafy nest high in a tree." },

  // ───────────────────────── Indomalayan ─────────────────────────

  { id: 'common-myna', name: "Common myna", sci: 'Acridotheres tristis', group: 'bird', role: 'catcher', approach: 'calm', art: 'songbird', tint: '#8a5428',
    coat: { main: '#7d4a2c', light: '#8f5a38', head: '#26221f', cheek: '#f0bd2e', dark: '#5f3a24', bar: '#f4f0e6', beak: '#f0b52c', leg: '#eab52e' },
    realms: ['indomalayan'], biomes: ['urban', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Common mynas are bold city birds with a yellow patch around each eye, and they can copy sounds." },

  { id: 'rose-ringed-parakeet', name: "Rose-ringed parakeet", sci: 'Psittacula krameri', group: 'bird', role: 'nibbler', approach: 'quick', art: 'parrot', tint: '#34994f',
    coat: { main: '#4fae3f', light: '#8fcf4f', head: '#5fbf4c', dark: '#3a9448', beak: '#d8343f', leg: '#8a8f7a' },
    realms: ['indomalayan', 'afrotropic', 'palearctic'], biomes: ['urban', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "These green parakeets come from Africa and South Asia, but wild flocks now live in many European cities too." },

  { id: 'asian-koel', name: "Asian koel", sci: 'Eudynamys scolopaceus', group: 'bird', role: 'sower', approach: 'wary', art: 'songbird', tint: '#55508a',
    coat: { main: '#23283f', light: '#2b3150', dark: '#1b1f33', beak: '#9fb58a', leg: '#6a6f78', eye: '#c4302b' },
    realms: ['indomalayan'], biomes: ['urban', 'park', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "Koels are named after their rising 'ko-el' call, and they lay their eggs in crows' nests." },

  { id: 'oriental-magpie-robin', name: "Oriental magpie-robin", sci: 'Copsychus saularis', group: 'bird', role: 'catcher', approach: 'calm', art: 'songbird', tint: '#4a6696',
    coat: { main: '#20263a', light: '#f4f3ee', head: '#20263a', dark: '#20263a', bar: '#f6f5f0', beak: '#26282c', leg: '#3a3c42' },
    realms: ['indomalayan'], biomes: ['urban', 'park', 'farmland', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "This black-and-white songbird is a garden favourite and the national bird of Bangladesh." },

  { id: 'sacred-lotus', name: "Sacred lotus", sci: 'Nelumbo nucifera', group: 'plant', role: 'blossom', approach: 'scenic', art: 'waterlily', tint: '#c45282',
    coat: { main: '#f28fb4' },
    realms: ['indomalayan'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Lotus leaves repel water so well that drops roll off and carry dirt away. It's called the lotus effect." },

  { id: 'banyan', name: "Banyan", sci: 'Ficus benghalensis', group: 'tree', role: 'feeder', approach: 'scenic', art: 'tree', tint: '#588836',
    realms: ['indomalayan'], biomes: ['urban', 'park', 'forest', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Banyan roots hang down from the branches and grow into new trunks, so one tree can look like a forest." },

  { id: 'asian-water-monitor', name: "Asian water monitor", sci: 'Varanus salvator', group: 'reptile', role: 'recycler', approach: 'wary', art: 'reptile', tint: '#687646',
    coat: { main: '#5f5f42', light: '#d3c88c', dark: '#3a3a2a' },
    realms: ['indomalayan'], biomes: ['water', 'wetland', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "These big lizards are strong swimmers, and some live in city parks in Bangkok and Singapore." },

  { id: 'indian-flying-fox', name: "Indian flying fox", sci: 'Pteropus medius', group: 'mammal', role: 'sower', approach: 'night', art: 'bat', tint: '#8a5a38',
    coat: { main: '#b5672e', light: '#c98848', dark: '#3a2c2a' },
    realms: ['indomalayan'], biomes: ['urban', 'park', 'forest', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 1,
    fact: "These big fruit bats roost in noisy groups in tall trees by day and fly out at dusk to find fruit." },

  { id: 'red-junglefowl', name: "Red junglefowl", sci: 'Gallus gallus', group: 'bird', role: 'nibbler', approach: 'wary', art: 'hen', tint: '#c4502a',
    coat: { main: '#a83c24', light: '#1f3b34', head: '#f0a233', dark: '#1c4a40', beak: '#c9a25a' },
    realms: ['indomalayan'], biomes: ['forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "The red junglefowl is the wild ancestor of the chicken. At dawn, the roosters crow from the forest edge." },

  { id: 'bengal-tiger', name: "Bengal tiger", sci: 'Panthera tigris tigris', group: 'mammal', role: 'hunter', approach: 'wary', art: 'tiger', tint: '#d4761e',
    coat: { main: '#e0802a' },
    realms: ['indomalayan'], biomes: ['forest', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 4,
    fact: "No two tigers have the same stripes. Unlike most cats, tigers love water and are strong swimmers." },

  // ───────────────────────── Australasian ─────────────────────────

  { id: 'rainbow-lorikeet', name: "Rainbow lorikeet", sci: 'Trichoglossus moluccanus', group: 'bird', role: 'pollinator', approach: 'quick', art: 'parrot', tint: '#2f80c4',
    coat: { main: '#3fae49', light: '#f0632a', head: '#2f62c8', dark: '#2f9443', beak: '#e8452e', leg: '#7d8578' },
    realms: ['australasian'], biomes: ['urban', 'park', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Rainbow lorikeets have brush-tipped tongues for lapping up nectar and pollen from flowers." },

  { id: 'laughing-kookaburra', name: "Laughing kookaburra", sci: 'Dacelo novaeguineae', group: 'bird', role: 'hunter', approach: 'calm', art: 'kingfisher', tint: '#8a6a3c',
    coat: { main: '#7d6146', light: '#f1eadc', head: '#efe6d6', cheek: '#6b4a34', dark: '#5c4634', beak: '#3a3a3e', leg: '#8a8474' },
    realms: ['australasian'], biomes: ['park', 'forest', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Kookaburras 'laugh' together at dawn and dusk to tell other families which patch is theirs." },

  { id: 'sulphur-crested-cockatoo', name: "Sulphur-crested cockatoo", sci: 'Cacatua galerita', group: 'bird', role: 'nibbler', approach: 'calm', art: 'cockatoo', tint: '#b09210',
    coat: { main: '#f7f6ef', light: '#ffffff', dark: '#e4e2d6', cheek: '#f7efb8', crest: '#f2d22f', beak: '#3a3b3f', leg: '#4a4b50' },
    realms: ['australasian'], biomes: ['urban', 'park', 'forest', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "In Sydney, cockatoos have learned to lift wheelie bin lids, and they pick up the trick from each other." },

  { id: 'common-brushtail-possum', name: "Common brushtail possum", sci: 'Trichosurus vulpecula', group: 'mammal', role: 'nibbler', approach: 'night', art: 'squirrel', tint: '#747080',
    coat: { main: '#8a8788', light: '#ece3d3', dark: '#2b292c' },
    realms: ['australasian'], biomes: ['urban', 'park', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 1,
    fact: "Brushtail possums are marsupials: babies grow in their mum's pouch, then ride on her back." },

  { id: 'eastern-grey-kangaroo', name: "Eastern grey kangaroo", sci: 'Macropus giganteus', group: 'mammal', role: 'nibbler', approach: 'wary', art: 'kangaroo', tint: '#957860',
    coat: { main: '#9b8a76', light: '#e8dfcf', dark: '#4a4038' },
    realms: ['australasian'], biomes: ['meadow', 'farmland', 'forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "A baby kangaroo, called a joey, lives in its mother's pouch for many months." },

  { id: 'river-red-gum', name: "River red gum", sci: 'Eucalyptus camaldulensis', group: 'tree', role: 'builder', approach: 'scenic', art: 'tree', tint: '#62897b',
    coat: { main: '#7f9670', wood: '#d3bfa6' },
    realms: ['australasian'], biomes: ['water', 'wetland', 'meadow', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "River red gums line Australia's rivers, and their hollow branches give homes to birds and possums." },

  { id: 'golden-wattle', name: "Golden wattle", sci: 'Acacia pycnantha', group: 'tree', role: 'feeder', approach: 'scenic', art: 'berry', tint: '#b38e0e',
    coat: { main: '#f8d02c', leaf: '#7f9f78' },
    realms: ['australasian'], biomes: ['forest', 'park', 'meadow', 'urban'], seasons: ['winter', 'spring'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Golden wattle is Australia's national floral emblem, celebrated on Wattle Day, 1 September." },

  { id: 'australasian-swamphen', name: "Australasian swamphen", sci: 'Porphyrio melanotus', group: 'bird', role: 'nibbler', approach: 'calm', art: 'rail', tint: '#3d55a8',
    coat: { main: '#3a4fb8', light: '#3f63d2', head: '#2b3a8a', dark: '#1f2233', beak: '#e03a2b', leg: '#c8604c' },
    realms: ['australasian'], biomes: ['wetland', 'water', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Swamphens are purple-blue with a bright red beak, and they flick their white tails as they walk." },

  { id: 'little-penguin', name: "Little penguin", sci: 'Eudyptula minor', group: 'bird', role: 'hunter', approach: 'night', art: 'penguin', tint: '#4f6f9c',
    coat: { main: '#4a6f9f', light: '#f5f6f4', dark: '#3d5f8c', beak: '#2e333b', leg: '#e8a9a0' },
    realms: ['australasian'], biomes: ['beach', 'water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 3,
    fact: "Little penguins are the smallest penguins in the world. They waddle ashore in groups after sunset to reach their burrows." },

  // ───────────────────────── Farm animals: met by rescuing one, never in the wild ─────────────────────────

  { id: 'laying-hen', name: "Laying hen", sci: 'Gallus gallus domesticus', group: 'farm', role: 'free', approach: 'calm', kin: 'bird', art: 'hen', tint: '#a8562f',
    realms: [], biomes: ['meadow', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Hens cluck to their chicks before they hatch, and the chicks peep back from inside the egg." },

  { id: 'broiler-chicken', name: "Broiler chicken", sci: 'Gallus gallus domesticus', group: 'farm', role: 'free', approach: 'calm', kin: 'bird', art: 'hen', tint: '#b3924f',
    coat: { main: '#f3efe4', light: '#ffffff', dark: '#dcd5c4' },
    realms: [], biomes: ['farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Chickens love a dust bath: they roll in dry soil to keep their feathers clean." },

  { id: 'domestic-turkey', name: "Domestic turkey", sci: 'Meleagris gallopavo domesticus', group: 'farm', role: 'free', approach: 'calm', kin: 'bird', art: 'turkey', tint: '#7a5240',
    realms: [], biomes: ['forest', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "A turkey's bare head changes colour with its mood: red, white or blue." },

  { id: 'domestic-duck', name: "Domestic duck", sci: 'Anas platyrhynchos domesticus', group: 'farm', role: 'free', approach: 'calm', kin: 'bird', art: 'duck', tint: '#b59a4c',
    coat: { main: '#f7f4ea', light: '#ffffff', dark: '#e6e0d0', beak: '#f29a34' },
    realms: [], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Ducks need water deep enough to dip their whole head, to keep their eyes and feathers clean." },

  { id: 'pig', name: "Pig", sci: 'Sus domesticus', group: 'farm', role: 'free', approach: 'calm', kin: 'mammal', art: 'pig', tint: '#d2808c',
    coat: { main: '#f0a8ae' },
    realms: [], biomes: ['forest', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Pigs are clever and curious. They learn their own names and come when you call." },

  { id: 'dairy-cow', name: "Dairy cow", sci: 'Bos taurus', group: 'farm', role: 'free', approach: 'calm', kin: 'mammal', art: 'cow', tint: '#5b4c49',
    coat: { main: '#2f2c2e' },
    realms: [], biomes: ['meadow', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Cows have best friends, and they are calmer when their friend is close by." },

  { id: 'sheep', name: "Sheep", sci: 'Ovis aries', group: 'farm', role: 'free', approach: 'wary', kin: 'mammal', art: 'sheep', tint: '#a08f78',
    coat: { main: '#efe7d6', dark: '#4a4038' },
    realms: [], biomes: ['meadow', 'mountain'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Sheep can remember the faces of fifty other sheep for two years." },

  { id: 'goat', name: "Goat", sci: 'Capra hircus', group: 'farm', role: 'free', approach: 'calm', kin: 'mammal', art: 'goat', tint: '#8f6b49',
    realms: [], biomes: ['mountain', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "A goat's sideways pupils let it see almost all the way around without turning its head." },

  { id: 'domestic-rabbit', name: "Domestic rabbit", sci: 'Oryctolagus cuniculus domesticus', group: 'farm', role: 'free', approach: 'wary', kin: 'mammal', art: 'rabbit', tint: '#8f8078',
    realms: [], biomes: ['meadow', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "A happy rabbit leaps and twists in the air. That jump is called a binky." },

  { id: 'farmed-mink', name: "American mink", sci: 'Neogale vison', group: 'farm', role: 'free', approach: 'quick', kin: 'mammal', art: 'otter', tint: '#62453a',
    realms: [], biomes: ['wetland', 'water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Mink are strong swimmers with partly webbed feet. On fur farms they have no water to swim in." },

  { id: 'farmed-carp', name: "Common carp", sci: 'Cyprinus carpio', group: 'farm', role: 'free', approach: 'calm', kin: 'fish', art: 'fish', tint: '#a98338',
    coat: { main: '#b08a3a', light: '#ecdca8', dark: '#8a6430', bar: '#b08a3a' },
    realms: [], biomes: ['water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Carp can live for more than twenty years. They taste with the whiskers beside their mouth." },
];

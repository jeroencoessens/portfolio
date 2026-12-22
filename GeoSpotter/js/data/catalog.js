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
//   kin      Farm animals only: the group their wild relatives are in (bird | mammal | fish). It decides
//            whether one can be your buddy, and whose company it keeps (core/groups.js).
//   art      Shared visual archetype (art is never per species), one of:
//            songbird waterbird raptor rodent squirrel rabbit deer carnivore bat butterfly bug spider
//            snail frog reptile fish shell flower tree conifer palm shrub berry nut leaf mushroom grass
//            sprout cactus clover hen turkey pig cow sheep goat.
//            Conventions: owls → raptor; ducks, swans, herons, gulls, waders, penguins → waterbird;
//            other birds (pigeons, parrots, kingfishers, crows, junglefowl) → songbird; hedgehog,
//            badger, fox, otter, seal, cats, jackals, wolves → carnivore; horses → deer (hooves);
//            apes → squirrel (an upright climber); newts, turtles → reptile (lizard shape); moths →
//            butterfly; bees, beetles, ladybirds, dragonflies, ants → bug; ferns, ivy, nettles → leaf;
//            mosses, lichens → sprout. (The Unity app gives some species their own models,
//            docs/UNITY.md; on the web every species stays on its archetype.)
//   tint     Accent colour (hex) for the solid circle behind the white line icon: mid-tone, never
//            pale or black.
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

  { id: 'european-robin', name: "European robin", sci: 'Erithacus rubecula', group: 'bird', art: 'songbird', tint: '#d9662e',
    realms: ['palearctic'], biomes: ['park', 'forest', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Robins sing almost all year, even in winter, to defend their patch. Females sing too." },

  { id: 'common-blackbird', name: "Common blackbird", sci: 'Turdus merula', group: 'bird', art: 'songbird', tint: '#c07c0e',
    realms: ['palearctic'], biomes: ['park', 'forest', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Male blackbirds are black with an orange beak, but females are brown. Listen for their mellow song at dusk." },

  { id: 'great-tit', name: "Great tit", sci: 'Parus major', group: 'bird', art: 'songbird', tint: '#b38c10',
    realms: ['palearctic'], biomes: ['park', 'forest', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "A great tit wears a black 'tie' down its yellow chest. Males have a wider tie than females." },

  { id: 'eurasian-blue-tit', name: "Blue tit", sci: 'Cyanistes caeruleus', group: 'bird', art: 'songbird', tint: '#3b80c2',
    realms: ['palearctic'], biomes: ['park', 'forest', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Blue tits are little acrobats: they hang upside down from thin twigs to search for tiny insects." },

  { id: 'common-starling', name: "Common starling", sci: 'Sturnus vulgaris', group: 'bird', art: 'songbird', tint: '#6b4fa0',
    realms: ['palearctic', 'nearctic'], biomes: ['urban', 'park', 'farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Starlings are brilliant mimics and can copy other birds, phones and even car alarms." },

  { id: 'european-goldfinch', name: "European goldfinch", sci: 'Carduelis carduelis', group: 'bird', art: 'songbird', tint: '#c83a33',
    realms: ['palearctic'], biomes: ['park', 'meadow', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Goldfinches have a red face and gold wing bars, and love the seeds of thistles and teasels." },

  { id: 'carrion-crow', name: "Carrion crow", sci: 'Corvus corone', group: 'bird', art: 'songbird', tint: '#525a6e',
    realms: ['palearctic'], biomes: ['urban', 'farmland', 'park', 'meadow', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Crows belong to the corvid family, some of the cleverest birds on Earth, able to solve puzzles." },

  { id: 'eurasian-jay', name: "Eurasian jay", sci: 'Garrulus glandarius', group: 'bird', art: 'songbird', tint: '#ad6f55',
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Jays bury thousands of acorns in autumn. The ones they forget can grow into new oak trees." },

  { id: 'great-spotted-woodpecker', name: "Great spotted woodpecker", sci: 'Dendrocopos major', group: 'bird', art: 'songbird', tint: '#c0303a',
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "In late winter and spring, woodpeckers drum fast on dead branches to say 'this is my patch'." },

  { id: 'mallard', name: "Mallard", sci: 'Anas platyrhynchos', group: 'bird', art: 'waterbird', tint: '#2f8a5a',
    realms: ['palearctic', 'nearctic'], biomes: ['water', 'wetland', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Only female mallards make the loud 'quack'. Males have a softer, raspy call." },

  { id: 'mute-swan', name: "Mute swan", sci: 'Cygnus olor', group: 'bird', art: 'waterbird', tint: '#d06a28',
    realms: ['palearctic'], biomes: ['water', 'wetland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Mute swans aren't really silent: their wings make a loud throbbing hum when they fly." },

  { id: 'grey-heron', name: "Grey heron", sci: 'Ardea cinerea', group: 'bird', art: 'waterbird', tint: '#6a7f96',
    realms: ['palearctic', 'afrotropic', 'indomalayan'], biomes: ['water', 'wetland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "Herons stand as still as statues by the water. In flight they tuck their neck into an S-shape." },

  { id: 'black-headed-gull', name: "Black-headed gull", sci: 'Chroicocephalus ridibundus', group: 'bird', art: 'waterbird', tint: '#b8423a',
    realms: ['palearctic'], biomes: ['beach', 'water', 'urban', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Its 'black' head is really chocolate brown, and in winter it turns white with a dark ear spot." },

  { id: 'european-herring-gull', name: "Herring gull", sci: 'Larus argentatus', group: 'bird', art: 'waterbird', tint: '#b38712',
    realms: ['palearctic'], biomes: ['beach', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Herring gull chicks tap the red spot on a parent's beak to ask to be fed." },

  { id: 'eurasian-oystercatcher', name: "Eurasian oystercatcher", sci: 'Haematopus ostralegus', group: 'bird', art: 'waterbird', tint: '#d0601f',
    realms: ['palearctic'], biomes: ['beach', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Oystercatchers are black and white with a long orange beak and a loud, piping 'kleep' call." },

  { id: 'common-buzzard', name: "Common buzzard", sci: 'Buteo buteo', group: 'bird', art: 'raptor', tint: '#966838',
    realms: ['palearctic'], biomes: ['farmland', 'meadow', 'forest', 'mountain'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Buzzards soar in slow circles on rising warm air, calling with a high, cat-like mew." },

  { id: 'common-kestrel', name: "Common kestrel", sci: 'Falco tinnunculus', group: 'bird', art: 'raptor', tint: '#b4622c',
    realms: ['palearctic'], biomes: ['meadow', 'farmland', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Kestrels can hover in one spot, wings fluttering, while they watch the grass below." },

  { id: 'tawny-owl', name: "Tawny owl", sci: 'Strix aluco', group: 'bird', art: 'raptor', tint: '#946436',
    realms: ['palearctic'], biomes: ['forest', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "'Twit-twoo' is often two tawny owls: one calls 'ke-wick' and another answers 'hoo-hoo'." },

  { id: 'barn-owl', name: "Barn owl", sci: 'Tyto alba', group: 'bird', art: 'raptor', tint: '#b8833c',
    realms: ['palearctic'], biomes: ['farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 3,
    fact: "Barn owls fly almost silently, thanks to soft, fringed edges on their feathers." },

  { id: 'common-swift', name: "Common swift", sci: 'Apus apus', group: 'bird', art: 'songbird', tint: '#5d6884',
    realms: ['palearctic'], biomes: ['urban', 'park', 'meadow', 'water'], seasons: ['spring', 'summer'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Swifts can stay up in the air for months without landing, and only come down to nest." },

  { id: 'barn-swallow', name: "Barn swallow", sci: 'Hirundo rustica', group: 'bird', art: 'songbird', tint: '#2f5a9e',
    realms: ['palearctic', 'nearctic'], biomes: ['farmland', 'meadow', 'water', 'wetland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Swallows fly thousands of kilometres each autumn and often come back to the very same nest." },

  { id: 'eurasian-skylark', name: "Skylark", sci: 'Alauda arvensis', group: 'bird', art: 'songbird', tint: '#9a7744',
    realms: ['palearctic'], biomes: ['farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Skylarks sing as they climb high into the sky, and can keep singing for minutes on end." },

  { id: 'alpine-chough', name: "Alpine chough", sci: 'Pyrrhocorax graculus', group: 'bird', art: 'songbird', tint: '#b89612',
    realms: ['palearctic'], biomes: ['mountain'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Alpine choughs are black mountain birds with yellow beaks that love to play on the wind near summits." },

  { id: 'common-raven', name: "Common raven", sci: 'Corvus corax', group: 'bird', art: 'songbird', tint: '#4d5878',
    realms: ['palearctic', 'nearctic'], biomes: ['mountain', 'forest', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Ravens are among the biggest crows and make many sounds, from deep croaks to bell-like notes." },

  { id: 'common-kingfisher', name: "Common kingfisher", sci: 'Alcedo atthis', group: 'bird', art: 'songbird', tint: '#1a84ba',
    realms: ['palearctic', 'indomalayan'], biomes: ['water', 'wetland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "Kingfishers are usually spotted as a flash of electric blue zooming low over the water." },

  // ───────────────────────── Western Europe: mammals ─────────────────────────

  { id: 'red-fox', name: "Red fox", sci: 'Vulpes vulpes', group: 'mammal', art: 'carnivore', tint: '#c96226',
    realms: ['palearctic', 'nearctic'], biomes: ['urban', 'park', 'forest', 'farmland', 'meadow', 'mountain', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "Foxes sleep curled up with their bushy tail, called a brush, wrapped around them like a warm scarf." },

  { id: 'european-badger', name: "European badger", sci: 'Meles meles', group: 'mammal', art: 'carnivore', tint: '#6b7282',
    realms: ['palearctic'], biomes: ['forest', 'meadow', 'farmland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 3,
    fact: "Badgers live in family groups in underground tunnels called setts, used for many generations." },

  { id: 'european-hedgehog', name: "European hedgehog", sci: 'Erinaceus europaeus', group: 'mammal', art: 'carnivore', tint: '#94704e',
    realms: ['palearctic'], biomes: ['park', 'urban', 'meadow', 'forest', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "Hedgehogs roam far at night, so a small gap under a garden fence helps them get around." },

  { id: 'red-squirrel', name: "Red squirrel", sci: 'Sciurus vulgaris', group: 'mammal', art: 'squirrel', tint: '#c0542a',
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Red squirrels don't hibernate: they bury nuts and seeds in autumn and dig them up in winter." },

  { id: 'european-rabbit', name: "European rabbit", sci: 'Oryctolagus cuniculus', group: 'mammal', art: 'rabbit', tint: '#9c7e62',
    realms: ['palearctic'], biomes: ['meadow', 'park', 'farmland', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Rabbits live together in burrows called warrens and thump their back feet to warn of danger." },

  { id: 'european-hare', name: "European hare", sci: 'Lepus europaeus', group: 'mammal', art: 'rabbit', tint: '#a87644',
    realms: ['palearctic'], biomes: ['farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "In spring, hares sometimes 'box'. Usually it's a female telling an over-keen male to back off." },

  { id: 'roe-deer', name: "Roe deer", sci: 'Capreolus capreolus', group: 'mammal', art: 'deer', tint: '#aa6438',
    realms: ['palearctic'], biomes: ['forest', 'farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "Roe deer have a white patch on their rump that flashes when they bound away." },

  { id: 'common-pipistrelle', name: "Common pipistrelle", sci: 'Pipistrellus pipistrellus', group: 'mammal', art: 'bat', tint: '#7a5ba3',
    realms: ['palearctic'], biomes: ['urban', 'park', 'water', 'forest', 'meadow'], seasons: ['spring', 'summer', 'autumn'],
    time: ['twilight', 'night'], weather: null, rarity: 1,
    fact: "This tiny bat finds flying insects in the dark by listening to the echoes of its own calls." },

  { id: 'daubentons-bat', name: "Daubenton's bat", sci: 'Myotis daubentonii', group: 'mammal', art: 'bat', tint: '#5f5596',
    realms: ['palearctic'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "Daubenton's bats skim low over ponds and rivers, scooping insects off the water with their big feet." },

  { id: 'eurasian-otter', name: "Eurasian otter", sci: 'Lutra lutra', group: 'mammal', art: 'carnivore', tint: '#7a5a3c',
    realms: ['palearctic'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 4,
    fact: "Otters can close their ears and nostrils underwater, and their thick fur keeps them warm." },

  { id: 'chamois', name: "Chamois", sci: 'Rupicapra rupicapra', group: 'mammal', art: 'deer', tint: '#8a6442',
    realms: ['palearctic'], biomes: ['mountain'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Chamois are expert climbers: their hooves have soft, grippy pads for steep, rocky slopes." },

  { id: 'alpine-marmot', name: "Alpine marmot", sci: 'Marmota marmota', group: 'mammal', art: 'rodent', tint: '#a07246',
    realms: ['palearctic'], biomes: ['mountain'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Marmots give a loud whistle to warn each other of danger, then dash into their burrows." },

  { id: 'harbour-seal', name: "Harbour seal", sci: 'Phoca vitulina', group: 'mammal', art: 'carnivore', tint: '#748499',
    realms: ['palearctic', 'nearctic'], biomes: ['beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "Harbour seals rest on sandbanks at low tide, often in a 'banana' pose. Watch from a distance!" },

  { id: 'european-wildcat', name: "European wildcat", sci: 'Felis silvestris', group: 'mammal', art: 'carnivore', tint: '#8c7a5e',
    realms: ['palearctic'], biomes: ['forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 3,
    fact: "Wildcats look like stripy tabby cats, but their bushy tail has thick black rings and a blunt black tip." },

  { id: 'golden-jackal', name: "Golden jackal", sci: 'Canis aureus', group: 'mammal', art: 'carnivore', tint: '#b5894a',
    realms: ['palearctic', 'indomalayan'], biomes: ['farmland', 'wetland', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 3,
    fact: "Golden jackals howl together at dusk. All on their own, they are slowly spreading north and west across Europe." },

  { id: 'grey-wolf', name: "Grey wolf", sci: 'Canis lupus', group: 'mammal', art: 'carnivore', tint: '#7c818c',
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'mountain', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 4,
    fact: "Wolves live in family packs and howl to keep in touch, even across several kilometres." },

  { id: 'konik', name: "Konik", sci: 'Equus ferus caballus', group: 'mammal', art: 'deer', tint: '#857b6a',
    realms: ['palearctic'], biomes: ['meadow', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "'Konik' means 'little horse' in Polish. These hardy, mouse-grey horses graze nature reserves, keeping wet meadows open." },

  // ───────────────────────── Western Europe: insects, spiders, molluscs ─────────────────────────

  { id: 'peacock-butterfly', name: "Peacock butterfly", sci: 'Aglais io', group: 'insect', art: 'butterfly', tint: '#b3323a',
    realms: ['palearctic'], biomes: ['park', 'meadow', 'forest', 'urban'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: ['clear'], rarity: 1,
    fact: "Peacock butterflies flash four big 'eyes' on their wings to startle birds." },

  { id: 'red-admiral', name: "Red admiral", sci: 'Vanessa atalanta', group: 'insect', art: 'butterfly', tint: '#c43f2d',
    realms: ['palearctic', 'nearctic'], biomes: ['park', 'meadow', 'urban', 'forest'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Red admirals are strong fliers, and many travel long distances north each spring." },

  { id: 'brimstone', name: "Brimstone", sci: 'Gonepteryx rhamni', group: 'insect', art: 'butterfly', tint: '#a8920e',
    realms: ['palearctic'], biomes: ['forest', 'park', 'meadow'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: ['clear'], rarity: 2,
    fact: "Brimstones spend winter as adults, hidden among ivy or holly leaves, and wake on the first warm days." },

  { id: 'common-blue', name: "Common blue", sci: 'Polyommatus icarus', group: 'insect', art: 'butterfly', tint: '#4a74c6',
    realms: ['palearctic'], biomes: ['meadow', 'beach', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: ['clear'], rarity: 2,
    fact: "Only male common blues are bright blue. The females are mostly brown with orange spots." },

  { id: 'buff-tailed-bumblebee', name: "Buff-tailed bumblebee", sci: 'Bombus terrestris', group: 'insect', art: 'bug', tint: '#b8861e',
    realms: ['palearctic'], biomes: ['park', 'meadow', 'urban', 'farmland', 'forest'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Bumblebees shiver their flight muscles to warm up, so they can fly on cool days." },

  { id: 'seven-spot-ladybird', name: "Seven-spot ladybird", sci: 'Coccinella septempunctata', group: 'insect', art: 'bug', tint: '#cc352b',
    realms: ['palearctic', 'nearctic'], biomes: ['park', 'meadow', 'farmland', 'urban'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Ladybirds spend the winter tucked away in sheltered spots, often huddled together in groups." },

  { id: 'common-darter', name: "Common darter", sci: 'Sympetrum striolatum', group: 'insect', art: 'bug', tint: '#c0482d',
    realms: ['palearctic'], biomes: ['water', 'wetland', 'park', 'meadow'], seasons: ['summer', 'autumn'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Common darters are among the last dragonflies of the year, still flying on sunny autumn days." },

  { id: 'banded-demoiselle', name: "Banded demoiselle", sci: 'Calopteryx splendens', group: 'insect', art: 'bug', tint: '#2c6ab4',
    realms: ['palearctic'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Male banded demoiselles flutter like butterflies over slow rivers, flashing dark blue wing bands." },

  { id: 'glow-worm', name: "Glow-worm", sci: 'Lampyris noctiluca', group: 'insect', art: 'bug', tint: '#7f9a28',
    realms: ['palearctic'], biomes: ['meadow', 'forest', 'park'], seasons: ['summer'],
    time: ['night'], weather: null, rarity: 3,
    fact: "Glow-worms are beetles. On summer nights the wingless females glow green to attract males." },

  { id: 'large-yellow-underwing', name: "Large yellow underwing", sci: 'Noctua pronuba', group: 'insect', art: 'butterfly', tint: '#ad7a1c',
    realms: ['palearctic', 'nearctic'], biomes: ['park', 'meadow', 'urban', 'forest', 'farmland'], seasons: ['summer', 'autumn'],
    time: ['night'], weather: null, rarity: 1,
    fact: "This moth hides its bright yellow hindwings at rest, then flashes them to startle predators." },

  { id: 'garden-spider', name: "Garden spider", sci: 'Araneus diadematus', group: 'spider', art: 'spider', tint: '#a86f36',
    realms: ['palearctic', 'nearctic'], biomes: ['park', 'forest', 'urban', 'meadow'], seasons: ['summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Garden spiders spin a fresh round web almost every day, often recycling the old silk." },

  { id: 'garden-snail', name: "Garden snail", sci: 'Cornu aspersum', group: 'mollusc', art: 'snail', tint: '#9c7248',
    realms: ['palearctic'], biomes: ['park', 'urban', 'forest', 'meadow', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: ['rain'], rarity: 1,
    fact: "In dry weather, snails seal their shell with a thin layer of dried slime to stay moist." },

  { id: 'common-periwinkle', name: "Common periwinkle", sci: 'Littorina littorea', group: 'mollusc', art: 'shell', tint: '#6e5a4c',
    realms: ['palearctic', 'nearctic'], biomes: ['beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Periwinkles graze algae on rocks and shut a little trapdoor to stay wet when the tide goes out." },

  // ───────────────────────── Western Europe: amphibians and reptiles ─────────────────────────

  { id: 'common-frog', name: "Common frog", sci: 'Rana temporaria', group: 'amphibian', art: 'frog', tint: '#7a8634',
    realms: ['palearctic'], biomes: ['wetland', 'water', 'park', 'meadow', 'forest'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: ['rain'], rarity: 1,
    fact: "Common frogs gather in ponds in early spring to lay big clumps of frogspawn." },

  { id: 'common-toad', name: "Common toad", sci: 'Bufo bufo', group: 'amphibian', art: 'frog', tint: '#957044',
    realms: ['palearctic'], biomes: ['forest', 'park', 'meadow', 'wetland', 'urban'], seasons: ['spring', 'summer', 'autumn'],
    time: ['twilight', 'night'], weather: ['rain'], rarity: 2,
    fact: "Each spring, toads walk back to the pond where they hatched, and volunteers help them cross roads." },

  { id: 'smooth-newt', name: "Smooth newt", sci: 'Lissotriton vulgaris', group: 'amphibian', art: 'reptile', tint: '#c46a28',
    realms: ['palearctic'], biomes: ['wetland', 'water', 'park'], seasons: ['spring', 'summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "In spring, male smooth newts grow a wavy crest along their back and tail to impress females." },

  { id: 'common-lizard', name: "Common lizard", sci: 'Zootoca vivipara', group: 'reptile', art: 'reptile', tint: '#787040',
    realms: ['palearctic'], biomes: ['meadow', 'beach', 'mountain', 'forest'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: ['clear'], rarity: 2,
    fact: "In most places, common lizards give birth to live babies instead of laying eggs." },

  { id: 'european-pond-turtle', name: "European pond turtle", sci: 'Emys orbicularis', group: 'reptile', art: 'reptile', tint: '#66703e',
    realms: ['palearctic'], biomes: ['wetland', 'water'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: ['clear'], rarity: 3,
    fact: "European pond turtles bask on logs in the sun, and plop into the water at the first sign of danger." },

  // ───────────────────────── Western Europe: fish ─────────────────────────

  { id: 'three-spined-stickleback', name: "Three-spined stickleback", sci: 'Gasterosteus aculeatus', group: 'fish', art: 'fish', tint: '#c0443a',
    realms: ['palearctic', 'nearctic'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "In spring, male sticklebacks get a red throat and build a little nest of plant bits for the eggs." },

  { id: 'common-roach', name: "Roach", sci: 'Rutilus rutilus', group: 'fish', art: 'fish', tint: '#5f82a8',
    realms: ['palearctic'], biomes: ['water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Roach are silvery fish with red eyes and reddish fins that swim in shoals in lakes and slow rivers." },

  { id: 'european-perch', name: "European perch", sci: 'Perca fluviatilis', group: 'fish', art: 'fish', tint: '#6a8834',
    realms: ['palearctic'], biomes: ['water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Perch have dark stripes down their sides and a spiky fin on their back." },

  // ───────────────────────── Western Europe: wildflowers, plants, ferns ─────────────────────────

  { id: 'snowdrop', name: "Snowdrop", sci: 'Galanthus nivalis', group: 'plant', art: 'flower', tint: '#5a9a68',
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['winter', 'spring'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Snowdrops are among the first flowers of the year, sometimes poking up through the snow." },

  { id: 'common-bluebell', name: "Bluebell", sci: 'Hyacinthoides non-scripta', group: 'plant', art: 'flower', tint: '#5a5fc4',
    realms: ['palearctic'], biomes: ['forest'], seasons: ['spring'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Bluebells turn old woods into blue carpets. Walk around them: trampled plants take years to recover." },

  { id: 'wood-anemone', name: "Wood anemone", sci: 'Anemone nemorosa', group: 'plant', art: 'flower', tint: '#9670b4',
    realms: ['palearctic'], biomes: ['forest'], seasons: ['spring'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Wood anemones spread very slowly, so a big carpet of them can be a sign of a very old wood." },

  { id: 'common-daisy', name: "Daisy", sci: 'Bellis perennis', group: 'plant', art: 'flower', tint: '#c95f84',
    realms: ['palearctic'], biomes: ['meadow', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "'Daisy' comes from 'day's eye': the flower opens in the morning and closes in the evening." },

  { id: 'common-poppy', name: "Common poppy", sci: 'Papaver rhoeas', group: 'plant', art: 'flower', tint: '#d0382b',
    realms: ['palearctic'], biomes: ['farmland', 'meadow', 'urban'], seasons: ['summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Poppy seeds can wait in the soil for many years and sprout when the ground is dug up." },

  { id: 'white-clover', name: "White clover", sci: 'Trifolium repens', group: 'plant', art: 'clover', tint: '#4b964a',
    realms: ['palearctic'], biomes: ['park', 'meadow', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Clover leaves almost always have three leaflets, which is why a four-leaf clover feels so lucky." },

  { id: 'heather', name: "Heather", sci: 'Calluna vulgaris', group: 'plant', art: 'flower', tint: '#9c4e96',
    realms: ['palearctic'], biomes: ['meadow', 'mountain', 'forest'], seasons: ['summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "In late summer, heather turns whole heaths purple and buzzes with bees." },

  { id: 'gorse', name: "Gorse", sci: 'Ulex europaeus', group: 'plant', art: 'shrub', tint: '#b38a10',
    realms: ['palearctic'], biomes: ['meadow', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "You can find gorse in flower in almost any month, and its blossom smells a bit like coconut." },

  { id: 'ivy', name: "Ivy", sci: 'Hedera helix', group: 'plant', art: 'leaf', tint: '#3d7a3c',
    realms: ['palearctic'], biomes: ['forest', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Ivy flowers in autumn when little else does, feeding late bees, and its berries feed birds in winter." },

  { id: 'stinging-nettle', name: "Stinging nettle", sci: 'Urtica dioica', group: 'plant', art: 'leaf', tint: '#4c7d38',
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park', 'meadow', 'farmland', 'wetland', 'urban'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Nettles sting to protect themselves, but they are a nursery for many caterpillars, like the peacock's." },

  { id: 'white-water-lily', name: "White water lily", sci: 'Nymphaea alba', group: 'plant', art: 'flower', tint: '#46965e',
    realms: ['palearctic'], biomes: ['water'], seasons: ['summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Water lily flowers open in the morning sun and close again in the afternoon." },

  { id: 'marram-grass', name: "Marram grass", sci: 'Ammophila arenaria', group: 'plant', art: 'grass', tint: '#8c8742',
    realms: ['palearctic'], biomes: ['beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Marram grass holds sand dunes together with long roots, and keeps growing up through fresh sand." },

  { id: 'sea-holly', name: "Sea holly", sci: 'Eryngium maritimum', group: 'plant', art: 'flower', tint: '#6688b0',
    realms: ['palearctic'], biomes: ['beach'], seasons: ['summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 3,
    fact: "Sea holly has spiky blue-grey leaves with a waxy coat that saves water on dry sand dunes." },

  { id: 'edelweiss', name: "Edelweiss", sci: 'Leontopodium nivale subsp. alpinum', group: 'plant', art: 'flower', tint: '#84957a',
    realms: ['palearctic'], biomes: ['mountain'], seasons: ['summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 4,
    fact: "Woolly hairs protect edelweiss from cold and strong sun. It's protected, so leave it where it grows." },

  { id: 'trumpet-gentian', name: "Trumpet gentian", sci: 'Gentiana acaulis', group: 'plant', art: 'flower', tint: '#2f55c2',
    realms: ['palearctic'], biomes: ['mountain'], seasons: ['spring', 'summer'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Trumpet gentians have deep blue flowers that close up when clouds cover the sun." },

  { id: 'male-fern', name: "Male fern", sci: 'Dryopteris filix-mas', group: 'plant', art: 'leaf', tint: '#5a8a3a',
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Ferns have no flowers or seeds: they spread with tiny spores from brown dots under their leaves." },

  // ───────────────────────── Western Europe: trees ─────────────────────────

  { id: 'english-oak', name: "English oak", sci: 'Quercus robur', group: 'tree', art: 'tree', tint: '#678834',
    realms: ['palearctic'], biomes: ['forest', 'park', 'farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Oaks support more kinds of wildlife than almost any other tree, from tiny insects to birds and bats." },

  { id: 'european-beech', name: "European beech", sci: 'Fagus sylvatica', group: 'tree', art: 'tree', tint: '#a06e2c',
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Young beech trees and hedges often keep their dry brown leaves all winter, rustling in the wind." },

  { id: 'silver-birch', name: "Silver birch", sci: 'Betula pendula', group: 'tree', art: 'tree', tint: '#7c9a3e',
    realms: ['palearctic'], biomes: ['forest', 'park', 'meadow', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Silver birches are pioneers: they are often the first trees to grow on bare, open ground." },

  { id: 'horse-chestnut', name: "Horse chestnut", sci: 'Aesculus hippocastanum', group: 'tree', art: 'tree', tint: '#9c4e2a',
    realms: ['palearctic'], biomes: ['park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Its shiny brown seeds are conkers, and children have played conker games for generations." },

  { id: 'scots-pine', name: "Scots pine", sci: 'Pinus sylvestris', group: 'tree', art: 'conifer', tint: '#3f7a56',
    realms: ['palearctic'], biomes: ['forest', 'mountain', 'meadow', 'beach'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "High up the trunk, Scots pine bark turns orange-red and glows in the evening sun." },

  { id: 'white-willow', name: "White willow", sci: 'Salix alba', group: 'tree', art: 'tree', tint: '#749752',
    realms: ['palearctic'], biomes: ['water', 'wetland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Willow bark contains salicin, a natural substance that helped inspire the invention of aspirin." },

  { id: 'london-plane', name: "London plane", sci: 'Platanus × hispanica', group: 'tree', art: 'tree', tint: '#728a48',
    realms: ['palearctic'], biomes: ['urban', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "London planes have patchy, camouflage-like bark that peels off in flakes, and they thrive in busy cities." },

  { id: 'hawthorn', name: "Hawthorn", sci: 'Crataegus monogyna', group: 'tree', art: 'shrub', tint: '#b4413b',
    realms: ['palearctic'], biomes: ['farmland', 'park', 'meadow', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Hawthorn is also called the May tree for its spring blossom, and its red berries feed birds in winter." },

  { id: 'norway-spruce', name: "Norway spruce", sci: 'Picea abies', group: 'tree', art: 'conifer', tint: '#3a664a',
    realms: ['palearctic'], biomes: ['mountain', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Norway spruce is a classic Christmas tree. Spruce cones hang down, while fir cones stand up." },

  { id: 'rowan', name: "Rowan", sci: 'Sorbus aucuparia', group: 'tree', art: 'berry', tint: '#c44a28',
    realms: ['palearctic'], biomes: ['mountain', 'forest', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Rowan can grow higher up mountains than most trees, and its red berries feed thrushes in autumn." },

  { id: 'holly', name: "Holly", sci: 'Ilex aquifolium', group: 'tree', art: 'berry', tint: '#b0262e',
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Only female holly trees grow red berries. Male trees have flowers but never berries." },

  // ───────────────────────── Western Europe: fungi and lichens ─────────────────────────

  { id: 'fly-agaric', name: "Fly agaric", sci: 'Amanita muscaria', group: 'fungus', art: 'mushroom', tint: '#d03328',
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park'], seasons: ['autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 3,
    fact: "This fairy-tale toadstool lives in partnership with the roots of birch and pine trees. Look, don't touch!" },

  { id: 'jelly-ear', name: "Jelly ear", sci: 'Auricularia auricula-judae', group: 'fungus', art: 'mushroom', tint: '#8a4a3a',
    realms: ['palearctic'], biomes: ['forest', 'park'], seasons: ['autumn', 'winter', 'spring'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Jelly ear fungus looks and feels like a soft brown ear, and often grows on elder branches." },

  { id: 'sulphur-tuft', name: "Sulphur tuft", sci: 'Hypholoma fasciculare', group: 'fungus', art: 'mushroom', tint: '#b08410',
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park'], seasons: ['summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Sulphur tuft grows in bright yellow clusters on old stumps and helps turn dead wood back into soil." },

  { id: 'turkey-tail', name: "Turkey tail", sci: 'Trametes versicolor', group: 'fungus', art: 'mushroom', tint: '#86684a',
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Turkey tail grows in stripy fans on dead wood, like the spread-out tail of a turkey." },

  { id: 'shaggy-inkcap', name: "Shaggy inkcap", sci: 'Coprinus comatus', group: 'fungus', art: 'mushroom', tint: '#857c6a',
    realms: ['palearctic', 'nearctic'], biomes: ['park', 'meadow', 'urban'], seasons: ['autumn'],
    time: ['day', 'twilight', 'night'], weather: ['rain'], rarity: 2,
    fact: "As it ages, the shaggy inkcap's cap melts into black, inky drips, starting from the edge." },

  { id: 'common-puffball', name: "Common puffball", sci: 'Lycoperdon perlatum', group: 'fungus', art: 'mushroom', tint: '#9c8862',
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'meadow', 'park'], seasons: ['summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: ['rain'], rarity: 2,
    fact: "When a raindrop hits a ripe puffball, it puffs out a little cloud of spores like smoke." },

  { id: 'birch-polypore', name: "Birch polypore", sci: 'Fomitopsis betulina', group: 'fungus', art: 'mushroom', tint: '#9a7e58',
    realms: ['palearctic', 'nearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Birch polypore grows only on birch trees. Ötzi the Iceman carried pieces of it over 5,000 years ago." },

  { id: 'common-orange-lichen', name: "Common orange lichen", sci: 'Xanthoria parietina', group: 'fungus', art: 'sprout', tint: '#cc7a18',
    realms: ['palearctic'], biomes: ['urban', 'park', 'beach', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "This bright orange lichen grows on walls, roofs and tree bark, and loves places rich in nitrogen." },

  // ───────────────────────── Near-global ─────────────────────────

  { id: 'rock-pigeon', name: "Rock pigeon", sci: 'Columba livia', group: 'bird', art: 'songbird', tint: '#76839f',
    realms: ['*'], biomes: ['urban', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "City pigeons descend from wild rock doves, which nest on sea cliffs." },

  { id: 'house-sparrow', name: "House sparrow", sci: 'Passer domesticus', group: 'bird', art: 'songbird', tint: '#98693c',
    realms: ['*'], biomes: ['urban', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "House sparrows love a dust bath, fluffing up in dry earth to keep their feathers clean." },

  { id: 'common-dandelion', name: "Dandelion", sci: 'Taraxacum officinale', group: 'plant', art: 'flower', tint: '#c48c0e',
    realms: ['*'], biomes: ['meadow', 'park', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "A dandelion clock is a ball of seeds, each with its own tiny parachute to ride the wind." },

  { id: 'silvery-thread-moss', name: "Silvery thread-moss", sci: 'Bryum argenteum', group: 'plant', art: 'sprout', tint: '#71905a',
    realms: ['*'], biomes: ['urban', 'park', 'mountain'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "This silvery moss grows in pavement cracks on every continent, even Antarctica." },

  { id: 'chewing-gum-lichen', name: "Chewing-gum lichen", sci: 'Protoparmeliopsis muralis', group: 'fungus', art: 'sprout', tint: '#808d64',
    realms: ['*'], biomes: ['urban', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "A lichen is a fungus and an alga living as a team. This one makes pale spots on pavements, like chewing gum." },

  { id: 'common-reed', name: "Common reed", sci: 'Phragmites australis', group: 'plant', art: 'grass', tint: '#8c7e46',
    realms: ['*'], biomes: ['wetland', 'water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Reed beds are hidden homes for many birds, and the tall stems stay standing all winter." },

  // ───────────────────────── Nearctic ─────────────────────────

  { id: 'american-robin', name: "American robin", sci: 'Turdus migratorius', group: 'bird', art: 'songbird', tint: '#c4602a',
    realms: ['nearctic'], biomes: ['park', 'urban', 'forest', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Despite its name, the American robin is a thrush, a cousin of the European blackbird." },

  { id: 'northern-cardinal', name: "Northern cardinal", sci: 'Cardinalis cardinalis', group: 'bird', art: 'songbird', tint: '#c02430',
    realms: ['nearctic'], biomes: ['park', 'urban', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Male cardinals are bright red. Unlike in many songbirds, female cardinals sing too." },

  { id: 'eastern-grey-squirrel', name: "Eastern grey squirrel", sci: 'Sciurus carolinensis', group: 'mammal', art: 'squirrel', tint: '#74737f',
    realms: ['nearctic'], biomes: ['park', 'urban', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Grey squirrels bury nuts one by one all over the place, and find many again by memory and smell." },

  { id: 'raccoon', name: "Raccoon", sci: 'Procyon lotor', group: 'mammal', art: 'carnivore', tint: '#5f6d7c',
    realms: ['nearctic'], biomes: ['urban', 'park', 'forest', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "Raccoons have super-sensitive front paws and often feel things carefully, even underwater." },

  { id: 'white-tailed-deer', name: "White-tailed deer", sci: 'Odocoileus virginianus', group: 'mammal', art: 'deer', tint: '#a46c38',
    realms: ['nearctic'], biomes: ['forest', 'meadow', 'farmland', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "When alarmed, white-tailed deer raise their tail like a white flag as they bound away." },

  { id: 'monarch-butterfly', name: "Monarch butterfly", sci: 'Danaus plexippus', group: 'insect', art: 'butterfly', tint: '#cf6a18',
    realms: ['nearctic'], biomes: ['meadow', 'park', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Each autumn, millions of monarchs fly thousands of kilometres to spend winter in Mexico's mountain forests." },

  { id: 'sugar-maple', name: "Sugar maple", sci: 'Acer saccharum', group: 'tree', art: 'tree', tint: '#c94c24',
    realms: ['nearctic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Sugar maples glow orange and red in autumn, and their sweet spring sap is made into maple syrup." },

  { id: 'canada-goose', name: "Canada goose", sci: 'Branta canadensis', group: 'bird', art: 'waterbird', tint: '#6a5a4a',
    realms: ['nearctic', 'palearctic'], biomes: ['water', 'park', 'wetland', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Canada geese fly in V-shaped flocks and honk to keep in touch. Some now live wild in Europe too." },

  // ───────────────────────── Neotropic ─────────────────────────

  { id: 'rufous-hornero', name: "Rufous hornero", sci: 'Furnarius rufus', group: 'bird', art: 'songbird', tint: '#b87032',
    realms: ['neotropic'], biomes: ['urban', 'park', 'farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Horneros build round mud nests shaped like old clay ovens, which is how they got their name." },

  { id: 'great-kiskadee', name: "Great kiskadee", sci: 'Pitangus sulphuratus', group: 'bird', art: 'songbird', tint: '#b88a12',
    realms: ['neotropic'], biomes: ['park', 'urban', 'water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "The great kiskadee is named after its loud call, which sounds like 'kis-ka-dee!'" },

  { id: 'toco-toucan', name: "Toco toucan", sci: 'Ramphastos toco', group: 'bird', art: 'songbird', tint: '#d4741c',
    realms: ['neotropic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "A toucan's huge beak is light, full of air spaces, and helps the bird lose heat on hot days." },

  { id: 'green-iguana', name: "Green iguana", sci: 'Iguana iguana', group: 'reptile', art: 'reptile', tint: '#5a9438',
    realms: ['neotropic'], biomes: ['park', 'forest', 'water', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Green iguanas love to bask in trees beside water, and they are excellent swimmers." },

  { id: 'capybara', name: "Capybara", sci: 'Hydrochoerus hydrochaeris', group: 'mammal', art: 'rodent', tint: '#96683c',
    realms: ['neotropic'], biomes: ['wetland', 'water', 'park', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "Capybaras are the world's largest rodents, and they like to stay close to water." },

  { id: 'blue-morpho', name: "Blue morpho", sci: 'Morpho peleides', group: 'insect', art: 'butterfly', tint: '#2a6ad0',
    realms: ['neotropic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "The blue morpho's shimmer isn't blue paint: tiny scales on its wings bend the light." },

  { id: 'leafcutter-ant', name: "Leafcutter ant", sci: 'Atta cephalotes', group: 'insect', art: 'bug', tint: '#a0522a',
    realms: ['neotropic'], biomes: ['forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'night'], weather: null, rarity: 2,
    fact: "Leafcutter ants don't eat the leaves they carry: they use them to grow a fungus garden underground." },

  { id: 'jacaranda', name: "Jacaranda", sci: 'Jacaranda mimosifolia', group: 'tree', art: 'tree', tint: '#825ec0',
    realms: ['neotropic'], biomes: ['urban', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "When jacarandas bloom, whole streets turn purple with their bell-shaped flowers." },

  // ───────────────────────── Afrotropic ─────────────────────────

  { id: 'hadeda-ibis', name: "Hadeda ibis", sci: 'Bostrychia hagedash', group: 'bird', art: 'waterbird', tint: '#787454',
    realms: ['afrotropic'], biomes: ['urban', 'park', 'meadow', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Hadedas are named after their loud 'ha-ha-hadeda' call, often heard at dawn." },

  { id: 'common-bulbul', name: "Common bulbul", sci: 'Pycnonotus barbatus', group: 'bird', art: 'songbird', tint: '#9a7a46',
    realms: ['afrotropic'], biomes: ['urban', 'park', 'farmland', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "The common bulbul is one of Africa's most widespread garden birds, with a cheerful, bubbly song." },

  { id: 'african-fish-eagle', name: "African fish eagle", sci: 'Haliaeetus vocifer', group: 'bird', art: 'raptor', tint: '#8a4a2a',
    realms: ['afrotropic'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "The African fish eagle's ringing call is so famous it's often called 'the voice of Africa'." },

  { id: 'spotted-eagle-owl', name: "Spotted eagle-owl", sci: 'Bubo africanus', group: 'bird', art: 'raptor', tint: '#8c7858',
    realms: ['afrotropic'], biomes: ['urban', 'park', 'meadow', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 2,
    fact: "Spotted eagle-owls have ear tufts and yellow eyes, and often live in quiet suburbs." },

  { id: 'rock-hyrax', name: "Rock hyrax", sci: 'Procavia capensis', group: 'mammal', art: 'rodent', tint: '#8a6a4a',
    realms: ['afrotropic'], biomes: ['mountain', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "Rock hyraxes look like big guinea pigs, yet their closest living relatives include elephants." },

  { id: 'red-headed-rock-agama', name: "Red-headed rock agama", sci: 'Agama agama', group: 'reptile', art: 'reptile', tint: '#cc562c',
    realms: ['afrotropic'], biomes: ['urban', 'park', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Male rock agamas have bright orange heads and do push-ups to show off to rivals." },

  { id: 'baobab', name: "Baobab", sci: 'Adansonia digitata', group: 'tree', art: 'tree', tint: '#967654',
    realms: ['afrotropic'], biomes: ['meadow', 'farmland', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Baobabs store water in their huge trunks, and some have lived for well over a thousand years." },

  { id: 'plain-tiger', name: "Plain tiger", sci: 'Danaus chrysippus', group: 'insect', art: 'butterfly', tint: '#c87624',
    realms: ['afrotropic', 'indomalayan'], biomes: ['meadow', 'park', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Its bold orange wings warn birds to stay away, and some harmless butterflies copy its look." },

  { id: 'chimpanzee', name: "Chimpanzee", sci: 'Pan troglodytes', group: 'mammal', art: 'squirrel', tint: '#6f5646',
    realms: ['afrotropic'], biomes: ['forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 3,
    fact: "Chimpanzees use tools, like sticks to fish for termites. Every night they build a fresh, leafy nest high in a tree." },

  // ───────────────────────── Indomalayan ─────────────────────────

  { id: 'common-myna', name: "Common myna", sci: 'Acridotheres tristis', group: 'bird', art: 'songbird', tint: '#8a5428',
    realms: ['indomalayan'], biomes: ['urban', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Common mynas are bold city birds with a yellow patch around each eye, and they can copy sounds." },

  { id: 'rose-ringed-parakeet', name: "Rose-ringed parakeet", sci: 'Psittacula krameri', group: 'bird', art: 'songbird', tint: '#34994f',
    realms: ['indomalayan', 'afrotropic', 'palearctic'], biomes: ['urban', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "These green parakeets come from Africa and South Asia, but wild flocks now live in many European cities too." },

  { id: 'asian-koel', name: "Asian koel", sci: 'Eudynamys scolopaceus', group: 'bird', art: 'songbird', tint: '#55508a',
    realms: ['indomalayan'], biomes: ['urban', 'park', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "Koels are named after their rising 'ko-el' call, and they lay their eggs in crows' nests." },

  { id: 'oriental-magpie-robin', name: "Oriental magpie-robin", sci: 'Copsychus saularis', group: 'bird', art: 'songbird', tint: '#4a6696',
    realms: ['indomalayan'], biomes: ['urban', 'park', 'farmland', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "This black-and-white songbird is a garden favourite and the national bird of Bangladesh." },

  { id: 'sacred-lotus', name: "Sacred lotus", sci: 'Nelumbo nucifera', group: 'plant', art: 'flower', tint: '#c45282',
    realms: ['indomalayan'], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Lotus leaves repel water so well that drops roll off and carry dirt away. It's called the lotus effect." },

  { id: 'banyan', name: "Banyan", sci: 'Ficus benghalensis', group: 'tree', art: 'tree', tint: '#588836',
    realms: ['indomalayan'], biomes: ['urban', 'park', 'forest', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Banyan roots hang down from the branches and grow into new trunks, so one tree can look like a forest." },

  { id: 'asian-water-monitor', name: "Asian water monitor", sci: 'Varanus salvator', group: 'reptile', art: 'reptile', tint: '#687646',
    realms: ['indomalayan'], biomes: ['water', 'wetland', 'park', 'urban'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 2,
    fact: "These big lizards are strong swimmers, and some live in city parks in Bangkok and Singapore." },

  { id: 'indian-flying-fox', name: "Indian flying fox", sci: 'Pteropus medius', group: 'mammal', art: 'bat', tint: '#8a5a38',
    realms: ['indomalayan'], biomes: ['urban', 'park', 'forest', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 1,
    fact: "These big fruit bats roost in noisy groups in tall trees by day and fly out at dusk to find fruit." },

  { id: 'red-junglefowl', name: "Red junglefowl", sci: 'Gallus gallus', group: 'bird', art: 'songbird', tint: '#c4502a',
    realms: ['indomalayan'], biomes: ['forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "The red junglefowl is the wild ancestor of the chicken. At dawn, the roosters crow from the forest edge." },

  { id: 'bengal-tiger', name: "Bengal tiger", sci: 'Panthera tigris tigris', group: 'mammal', art: 'carnivore', tint: '#d4761e',
    realms: ['indomalayan'], biomes: ['forest', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 4,
    fact: "No two tigers have the same stripes. Unlike most cats, tigers love water and are strong swimmers." },

  // ───────────────────────── Australasian ─────────────────────────

  { id: 'rainbow-lorikeet', name: "Rainbow lorikeet", sci: 'Trichoglossus moluccanus', group: 'bird', art: 'songbird', tint: '#2f80c4',
    realms: ['australasian'], biomes: ['urban', 'park', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Rainbow lorikeets have brush-tipped tongues for lapping up nectar and pollen from flowers." },

  { id: 'laughing-kookaburra', name: "Laughing kookaburra", sci: 'Dacelo novaeguineae', group: 'bird', art: 'songbird', tint: '#8a6a3c',
    realms: ['australasian'], biomes: ['park', 'forest', 'urban', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 1,
    fact: "Kookaburras 'laugh' together at dawn and dusk to tell other families which patch is theirs." },

  { id: 'sulphur-crested-cockatoo', name: "Sulphur-crested cockatoo", sci: 'Cacatua galerita', group: 'bird', art: 'songbird', tint: '#b09210',
    realms: ['australasian'], biomes: ['urban', 'park', 'forest', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "In Sydney, cockatoos have learned to lift wheelie bin lids, and they pick up the trick from each other." },

  { id: 'common-brushtail-possum', name: "Common brushtail possum", sci: 'Trichosurus vulpecula', group: 'mammal', art: 'squirrel', tint: '#747080',
    realms: ['australasian'], biomes: ['urban', 'park', 'forest'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 1,
    fact: "Brushtail possums are marsupials: babies grow in their mum's pouch, then ride on her back." },

  { id: 'eastern-grey-kangaroo', name: "Eastern grey kangaroo", sci: 'Macropus giganteus', group: 'mammal', art: 'rabbit', tint: '#957860',
    realms: ['australasian'], biomes: ['meadow', 'farmland', 'forest', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight'], weather: null, rarity: 2,
    fact: "A baby kangaroo, called a joey, lives in its mother's pouch for many months." },

  { id: 'river-red-gum', name: "River red gum", sci: 'Eucalyptus camaldulensis', group: 'tree', art: 'tree', tint: '#62897b',
    realms: ['australasian'], biomes: ['water', 'wetland', 'meadow', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "River red gums line Australia's rivers, and their hollow branches give homes to birds and possums." },

  { id: 'golden-wattle', name: "Golden wattle", sci: 'Acacia pycnantha', group: 'tree', art: 'flower', tint: '#b38e0e',
    realms: ['australasian'], biomes: ['forest', 'park', 'meadow', 'urban'], seasons: ['winter', 'spring'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Golden wattle is Australia's national floral emblem, celebrated on Wattle Day, 1 September." },

  { id: 'australasian-swamphen', name: "Australasian swamphen", sci: 'Porphyrio melanotus', group: 'bird', art: 'waterbird', tint: '#3d55a8',
    realms: ['australasian'], biomes: ['wetland', 'water', 'park', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day'], weather: null, rarity: 1,
    fact: "Swamphens are purple-blue with a bright red beak, and they flick their white tails as they walk." },

  { id: 'little-penguin', name: "Little penguin", sci: 'Eudyptula minor', group: 'bird', art: 'waterbird', tint: '#4f6f9c',
    realms: ['australasian'], biomes: ['beach', 'water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['twilight', 'night'], weather: null, rarity: 3,
    fact: "Little penguins are the smallest penguins in the world. They waddle ashore in groups after sunset to reach their burrows." },

  // ───────────────────────── Farm animals: met by rescuing one, never in the wild ─────────────────────────

  { id: 'laying-hen', name: "Laying hen", sci: 'Gallus gallus domesticus', group: 'farm', kin: 'bird', art: 'hen', tint: '#a8562f',
    realms: [], biomes: ['meadow', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Hens cluck to their chicks before they hatch, and the chicks peep back from inside the egg." },

  { id: 'broiler-chicken', name: "Broiler chicken", sci: 'Gallus gallus domesticus', group: 'farm', kin: 'bird', art: 'hen', tint: '#b3924f',
    realms: [], biomes: ['farmland', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Chickens love a dust bath: they roll in dry soil to keep their feathers clean." },

  { id: 'domestic-turkey', name: "Domestic turkey", sci: 'Meleagris gallopavo domesticus', group: 'farm', kin: 'bird', art: 'turkey', tint: '#7a5240',
    realms: [], biomes: ['forest', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "A turkey's bare head changes colour with its mood: red, white or blue." },

  { id: 'domestic-duck', name: "Domestic duck", sci: 'Anas platyrhynchos domesticus', group: 'farm', kin: 'bird', art: 'waterbird', tint: '#b59a4c',
    realms: [], biomes: ['water', 'wetland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Ducks need water deep enough to dip their whole head, to keep their eyes and feathers clean." },

  { id: 'pig', name: "Pig", sci: 'Sus domesticus', group: 'farm', kin: 'mammal', art: 'pig', tint: '#d2808c',
    realms: [], biomes: ['forest', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Pigs are clever and curious. They learn their own names and come when you call." },

  { id: 'dairy-cow', name: "Dairy cow", sci: 'Bos taurus', group: 'farm', kin: 'mammal', art: 'cow', tint: '#5b4c49',
    realms: [], biomes: ['meadow', 'farmland'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Cows have best friends, and they are calmer when their friend is close by." },

  { id: 'sheep', name: "Sheep", sci: 'Ovis aries', group: 'farm', kin: 'mammal', art: 'sheep', tint: '#a08f78',
    realms: [], biomes: ['meadow', 'mountain'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Sheep can remember the faces of fifty other sheep for two years." },

  { id: 'goat', name: "Goat", sci: 'Capra hircus', group: 'farm', kin: 'mammal', art: 'goat', tint: '#8f6b49',
    realms: [], biomes: ['mountain', 'meadow'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "A goat's sideways pupils let it see almost all the way around without turning its head." },

  { id: 'domestic-rabbit', name: "Domestic rabbit", sci: 'Oryctolagus cuniculus domesticus', group: 'farm', kin: 'mammal', art: 'rabbit', tint: '#8f8078',
    realms: [], biomes: ['meadow', 'park'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "A happy rabbit leaps and twists in the air. That jump is called a binky." },

  { id: 'farmed-mink', name: "American mink", sci: 'Neogale vison', group: 'farm', kin: 'mammal', art: 'carnivore', tint: '#62453a',
    realms: [], biomes: ['wetland', 'water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 2,
    fact: "Mink are strong swimmers with partly webbed feet. On fur farms they have no water to swim in." },

  { id: 'farmed-carp', name: "Common carp", sci: 'Cyprinus carpio', group: 'farm', kin: 'fish', art: 'fish', tint: '#a98338',
    realms: [], biomes: ['water'], seasons: ['spring', 'summer', 'autumn', 'winter'],
    time: ['day', 'twilight', 'night'], weather: null, rarity: 1,
    fact: "Carp can live for more than twenty years. They taste with the whiskers beside their mouth." },
];

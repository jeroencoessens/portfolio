// What the collection tells you about each species, next to the catalogue's own `fact`: how big it gets, how long it
// lives, what it eats, how it's doing and how to find it. Loaded when the collection first needs it (ui/), exported to
// the Unity app by its Tools/sync-web.sh.
//
// Fields (all but `size`, `family`, `spot` and `facts` may be missing: leave out what isn't well known)
//   size     [measure, smallest, largest] in CENTIMETRES, for a grown one. `measure` is a key of MEASURES. The size of
//            one you photograph lies between the two (core/size.js).
//   weight   [lightest, heaviest] in GRAMS. Left out for plants, trees, fungi and most small creatures.
//   family   "Common name (Latin name)".
//   status   How the species is doing in the wild: a key of STATUS, after the IUCN Red List. Left out where it hasn't been
//            assessed or the sources disagree.
//   life     How long it lives. Farm animals: how long they could live, and how long they get on a farm.
//   food     Animals: what they eat. Plants and trees: whom they feed. Fungi and lichens: what they grow on.
//   spot     A tip for finding it outside (farm animals: what to look for at a sanctuary).
//   facts    Two more true, friendly sentences. The catalogue's `fact` is the first; don't repeat it.
//
// House rules: written in our own words, for kids and families, no gore, nothing about eating the species, no shaky
// numbers. Drafted offline with AI (build 17) and to be spot-checked by a person, like the catalogue.

export const MEASURES = {
  length: 'Length',
  height: 'Height',
  shoulder: 'Height at the shoulder',
  body: 'Body length',
  wingspan: 'Wingspan',
  shell: 'Shell',
  cap: 'Width of the cap',
  flower: 'Width of the flower',
  patch: 'Width of the patch',
};

export const STATUS = {
  LC: { label: 'Doing well', colour: '#1f9e6e' },
  NT: { label: 'Nearly threatened', colour: '#b38c10' },
  VU: { label: 'Vulnerable', colour: '#d9822b' },
  EN: { label: 'Endangered', colour: '#cf4a34' },
  CR: { label: 'Critically endangered', colour: '#a32638' },
  DO: { label: 'Kept by people', colour: '#6f7f97' },
};

export const SPECIES_INFO = {
  // ───────────────────────── Western Europe: birds ─────────────────────────

  'european-robin': { size: ['length', 12.5, 14], weight: [14, 21], family: 'Old World flycatchers (Muscicapidae)', status: 'LC',
    life: "Often only 1 or 2 years, a few pass 10", food: "Insects, worms, spiders and berries",
    spot: "Low in hedges, or close to someone who is digging: robins wait for the worms.",
    facts: ["Young robins are speckled brown and don't have a red breast yet.",
      "Under a street lamp a robin may sing in the middle of the night, as if it were dawn."] },

  'common-blackbird': { size: ['length', 23.5, 29], weight: [80, 125], family: 'Thrushes (Turdidae)', status: 'LC',
    life: "About 3 years, a few pass 15", food: "Earthworms, insects, berries and fallen fruit",
    spot: "On lawns after rain, or tossing dry leaves about under a hedge.",
    facts: ["A blackbird runs a few steps, stops and tilts its head: that's how it finds worms.",
      "The sharp 'chink-chink-chink' at dusk is an alarm call, not a song."] },

  'great-tit': { size: ['length', 12.5, 14], weight: [14, 22], family: 'Tits and chickadees (Paridae)', status: 'LC',
    life: "About 3 years, a few pass 10", food: "Caterpillars and other insects, seeds and nuts",
    spot: "Listen for a squeaky 'tea-cher, tea-cher', like a little bicycle pump.",
    facts: ["In noisy cities, great tits sing higher than in the woods, so the traffic doesn't drown them out.",
      "A pair brings its chicks hundreds of caterpillars a day."] },

  'eurasian-blue-tit': { size: ['length', 11, 12], weight: [9, 12.5], family: 'Tits and chickadees (Paridae)', status: 'LC',
    life: "About 3 years, a few pass 10", food: "Insects, caterpillars, seeds and nuts",
    spot: "On the thinnest twigs and at bird feeders. In winter it joins mixed flocks of tits.",
    facts: ["Its blue cap shines in ultraviolet, a colour that birds can see and we can't.",
      "A nest can hold ten eggs or more, together about as heavy as the mother."] },

  'common-starling': { size: ['length', 19, 23], weight: [60, 100], family: 'Starlings (Sturnidae)', status: 'LC',
    life: "About 5 years, a few pass 20", food: "Insects and grubs from the grass, fruit and seeds",
    spot: "On winter evenings, look for a swirling cloud of birds before they settle for the night.",
    facts: ["Such a cloud is a murmuration. Each bird keeps an eye on only the seven or so nearest to it.",
      "The white dots of autumn wear off during winter, which leaves it glossy by spring."] },

  'european-goldfinch': { size: ['length', 12, 13.5], weight: [14, 19], family: 'Finches (Fringillidae)', status: 'LC',
    life: "About 2 years, a few pass 8", food: "Small seeds: thistle, teasel, dandelion",
    spot: "Listen for a tinkling chatter from the tops of thistles and trees.",
    facts: ["A flock of goldfinches is called a charm.",
      "Its fine, pointed beak works like tweezers and picks seeds from between the spikes."] },

  'carrion-crow': { size: ['length', 45, 52], weight: [370, 650], family: 'Crows and jays (Corvidae)', status: 'LC',
    life: "About 4 years, some pass 15", food: "Almost anything: insects, worms, seeds, fruit and leftovers",
    spot: "Alone or in pairs, walking over fields and lawns as if they own the place.",
    facts: ["Crows can tell people apart, and remember who was unkind to them.",
      "Some drop nuts on the road and let the cars crack them."] },

  'eurasian-jay': { size: ['length', 32, 35], weight: [140, 190], family: 'Crows and jays (Corvidae)', status: 'LC',
    life: "About 4 years, a few pass 15", food: "Acorns, nuts, insects and fruit",
    spot: "Listen for a harsh screech between the trees, then look for a white rump flying off.",
    facts: ["The little blue patch on each wing is finely striped with black.",
      "Jays sit down on ants' nests on purpose. The acid the ants spray may help against mites."] },

  'great-spotted-woodpecker': { size: ['length', 20, 24], weight: [70, 98], family: 'Woodpeckers (Picidae)', status: 'LC',
    life: "Up to about 10 years", food: "Grubs under the bark, seeds and nuts",
    spot: "Listen for a sharp 'kick!' and look for a bird that climbs a trunk in jerks, leaning on its tail.",
    facts: ["A drum roll has ten beats or more, in well under a second.",
      "It jams pine cones into a crack in the bark, its anvil, to hammer the seeds out."] },

  'mallard': { size: ['length', 50, 65], weight: [750, 1500], family: 'Ducks, geese and swans (Anatidae)', status: 'LC',
    life: "About 3 years, a few pass 20", food: "Water plants, seeds, insects and snails",
    spot: "Any pond will do. A tail in the air is a mallard feeding upside down.",
    facts: ["Ducklings can swim within a day of hatching.",
      "A mallard can sleep with half of its brain and keep one eye open."] },

  'mute-swan': { size: ['length', 125, 165], weight: [7000, 13000], family: 'Ducks, geese and swans (Anatidae)', status: 'LC',
    life: "About 10 years, some pass 20", food: "Water plants, reached with that long neck",
    spot: "On lakes, canals and slow rivers. In spring, grey cygnets ride on a parent's back.",
    facts: ["It's one of the heaviest birds that can fly, and needs a long run over the water to take off.",
      "The black knob on the beak is bigger in males."] },

  'grey-heron': { size: ['length', 84, 100], weight: [1000, 2000], family: 'Herons and egrets (Ardeidae)', status: 'LC',
    life: "About 5 years, some pass 20", food: "Fish, frogs, voles and big insects",
    spot: "A grey statue at the water's edge, or a slow flier with its legs trailing behind.",
    facts: ["Herons nest high in trees, often many together in a heronry that's used for years.",
      "Some of its feathers crumble into powder, which it combs through the others to clean off fish slime."] },

  'black-headed-gull': { size: ['length', 35, 39], weight: [200, 400], family: 'Gulls and terns (Laridae)', status: 'LC',
    life: "About 11 years, a few pass 30", food: "Worms, insects, fish and leftovers",
    spot: "Smaller and neater than other gulls, with a red beak and red legs. Often far from the sea.",
    facts: ["It tramples on wet grass: the patter brings worms up.",
      "Many that spend the winter in western Europe come from around the Baltic Sea."] },

  'european-herring-gull': { size: ['length', 55, 67], weight: [720, 1500], family: 'Gulls and terns (Laridae)', status: 'LC',
    life: "About 12 years, some pass 30", food: "Fish, crabs, worms, eggs and leftovers",
    spot: "Big, with a pale grey back, pink legs and a loud, laughing call from the rooftops.",
    facts: ["Young ones are speckled brown and take four years to turn grey and white.",
      "They drop mussels on rocks and roads to break them open."] },

  'eurasian-oystercatcher': { size: ['length', 40, 45], weight: [400, 700], family: 'Oystercatchers (Haematopodidae)', status: 'NT',
    life: "About 12 years, a few pass 35", food: "Mussels, cockles and worms",
    spot: "On beaches, mudflats and wet fields, probing with a beak like a carrot.",
    facts: ["Some hammer shells open, others prise them, and the young learn it from their parents.",
      "In some towns they nest on flat roofs covered with gravel."] },

  'common-buzzard': { size: ['length', 46, 58], weight: [550, 1300], family: 'Hawks and eagles (Accipitridae)', status: 'LC',
    life: "About 8 years, some pass 25", food: "Voles, rabbits, worms and beetles",
    spot: "On a fence post along the road, or circling high up with its tail fanned out.",
    facts: ["Hardly two look the same: they range from dark brown to nearly white.",
      "On wet fields they walk around like chickens, looking for worms."] },

  'common-kestrel': { size: ['length', 32, 38], weight: [136, 300], family: 'Falcons (Falconidae)', status: 'LC',
    life: "About 4 years, some pass 15", food: "Voles, mice, insects and small birds",
    spot: "Look up along roads and field edges for a bird hanging still in the air.",
    facts: ["While it hovers, its head stays fixed on one spot in the air, even when the wind moves its body.",
      "Falcons are closer family of parrots than of hawks and eagles."] },

  'tawny-owl': { size: ['length', 37, 43], weight: [350, 650], family: 'True owls (Strigidae)', status: 'LC',
    life: "About 4 years, a few pass 20", food: "Mice, voles, small birds, frogs and worms",
    spot: "You hear it long before you see it. By day, small birds making a fuss may have found one asleep.",
    facts: ["Its ears sit at slightly different heights, which tells it exactly where a rustle comes from.",
      "It stays in the same wood all its life and knows it by heart."] },

  'barn-owl': { size: ['length', 33, 39], weight: [250, 450], family: 'Barn owls (Tytonidae)', status: 'LC',
    life: "About 4 years, a few pass 15", food: "Voles, mice and shrews",
    spot: "At dusk, look for a white shape drifting low along ditches and field edges.",
    facts: ["Its heart-shaped face works like a dish that catches sound.",
      "Barn owls don't hoot: they screech and hiss."] },

  'common-swift': { size: ['length', 16, 17], weight: [36, 50], family: 'Swifts (Apodidae)', status: 'LC',
    life: "About 9 years, a few pass 20", food: "Flying insects and drifting spiders",
    spot: "On summer evenings, look for sickle-shaped birds that scream past the rooftops.",
    facts: ["Swifts eat, drink and even sleep in the air.",
      "When bad weather keeps the parents away, the chicks slow down and can go without food for days."] },

  'barn-swallow': { size: ['length', 15, 19.5], weight: [16, 23], family: 'Swallows and martins (Hirundinidae)', status: 'LC',
    life: "About 2 years, a few pass 10", food: "Flying insects",
    spot: "Long tail streamers low over fields and water, and mud nests in barns and stables.",
    facts: ["A nest takes a pair about a thousand beakfuls of mud.",
      "They drink on the wing, skimming the water with an open beak."] },

  'eurasian-skylark': { size: ['length', 16.5, 19], weight: [27, 50], family: 'Larks (Alaudidae)', status: 'LC',
    life: "About 2 years, a few pass 8", food: "Seeds, leaves and insects",
    spot: "A stream of song from a tiny dot, high over open fields.",
    facts: ["It nests on the ground, in a little cup in the grass. A dog on a lead makes all the difference in spring.",
      "When it's excited, a short crest stands up on its head."] },

  'alpine-chough': { size: ['length', 36, 39], weight: [188, 252], family: 'Crows and jays (Corvidae)', status: 'LC',
    life: "Some reach 20 years", food: "Insects in summer, berries in winter, crumbs near mountain huts",
    spot: "Around summits and mountain restaurants: they know exactly when it's lunchtime.",
    facts: ["It may nest higher than any other bird: above 6,000 metres in the Himalayas.",
      "Pairs stay together and return to the same cliff."] },

  'common-raven': { size: ['length', 54, 67], weight: [800, 1800], family: 'Crows and jays (Corvidae)', status: 'LC',
    life: "About 10 to 15 years, some pass 20", food: "Carrion, insects, grain, fruit and small animals",
    spot: "Listen for a deep 'cronk' and look for a wedge-shaped tail, high above hills and forests.",
    facts: ["Ravens play: they slide down snowy slopes and roll over in mid-air.",
      "In tests, ravens kept a tool for the next day instead of taking a small treat now."] },

  'common-kingfisher': { size: ['length', 16, 17], weight: [34, 46], family: 'Kingfishers (Alcedinidae)', status: 'LC',
    life: "About 2 years, a few pass 10", food: "Small fish and water insects",
    spot: "A thin, high whistle over the water, then a blue streak.",
    facts: ["The blue isn't a dye: tiny structures in the feathers scatter the light.",
      "It nests at the end of a tunnel in a riverbank, often more than half a metre deep."] },

  // ───────────────────────── Western Europe: mammals ─────────────────────────

  'red-fox': { size: ['body', 60, 85], weight: [3500, 9000], family: 'Dogs (Canidae)', status: 'LC',
    life: "Often 2 to 4 years, up to about 10", food: "Voles, rabbits, worms, beetles, berries and leftovers",
    spot: "At dusk along hedges and quiet streets. A fox trots in a straight line, as if it has an appointment.",
    facts: ["Foxes hunt by ear: they hear a mouse under the snow, leap up high and dive in nose first.",
      "Their pupils are upright slits, like a cat's."] },

  'european-badger': { size: ['body', 60, 90], weight: [7000, 17000], family: 'Weasels, badgers and otters (Mustelidae)', status: 'LC',
    life: "Up to about 14 years", food: "Worms above all, beetles, fruit, nuts and bulbs",
    spot: "Sit downwind of a sett at dusk and keep quiet. Fresh heaps of earth mean someone is home.",
    facts: ["Badgers are tidy: they air their bedding and drag in fresh grass, walking backwards.",
      "One badger can find more than a hundred worms in a night."] },

  'european-hedgehog': { size: ['body', 20, 30], weight: [450, 1200], family: 'Hedgehogs (Erinaceidae)', status: 'NT',
    life: "Often 2 or 3 years. One in Denmark reached 16", food: "Beetles, caterpillars, worms and slugs",
    spot: "On warm nights, listen for snuffling and rustling under the hedges.",
    facts: ["A grown hedgehog has more than 5,000 spines, which are really stiff, hollow hairs.",
      "Never give it milk, which makes it ill. A dish of water is perfect."] },

  'red-squirrel': { size: ['body', 18.5, 24], weight: [250, 400], family: 'Squirrels (Sciuridae)', status: 'LC',
    life: "About 3 years, up to 7 in the wild", food: "Seeds of pine and spruce, nuts, buds, berries and mushrooms",
    spot: "Look for pine cones gnawed like apple cores, then look up.",
    facts: ["The tufts on its ears are longest in winter and almost gone in summer.",
      "Its nest, a drey, is a ball of twigs as big as a football, lined with moss."] },

  'european-rabbit': { size: ['body', 34, 45], weight: [1200, 2300], family: 'Rabbits and hares (Leporidae)',
    life: "Often 1 or 2 years, up to 9", food: "Grass, clover and other green plants",
    spot: "Early or late in the day, at the edge of a field and never far from cover.",
    facts: ["Rabbits come from Spain and Portugal. They've become scarce there, and lynx and eagles need them.",
      "Eyes on the sides of its head let it see almost all the way around."] },

  'european-hare': { size: ['body', 55, 70], weight: [3000, 5000], family: 'Rabbits and hares (Leporidae)', status: 'LC',
    life: "About 3 or 4 years, up to 12", food: "Grass, herbs and crops, in winter buds and bark",
    spot: "A brown lump in an open field that turns out to have long ears with black tips.",
    facts: ["A hare can run at about 70 km an hour and swerve at full speed.",
      "Baby hares are born above the ground with fur and open eyes, unlike baby rabbits."] },

  'roe-deer': { size: ['shoulder', 60, 75], weight: [17000, 30000], family: 'Deer (Cervidae)', status: 'LC',
    life: "Around 7 to 10 years", food: "Buds, leaves, herbs, berries and mushrooms",
    spot: "At dawn and dusk where the forest meets a field. Stand still and let them come out.",
    facts: ["A startled roe deer barks like a dog.",
      "A fawn lies still in the grass while its mother is away. If you find one, leave it: she's coming back."] },

  'common-pipistrelle': { size: ['wingspan', 18, 25], weight: [3.5, 8.5], family: 'Vesper bats (Vespertilionidae)', status: 'LC',
    life: "About 4 years, a few pass 15", food: "Midges, mosquitoes and small moths",
    spot: "Just after sunset, a fast, fluttering shape beside trees and street lamps.",
    facts: ["It's small enough to fit in a matchbox.",
      "One bat can catch hundreds of tiny insects in a night, sometimes thousands."] },

  'daubentons-bat': { size: ['wingspan', 24, 27.5], weight: [7, 14], family: 'Vesper bats (Vespertilionidae)', status: 'LC',
    life: "About 4 years, a few pass 20", food: "Midges, mayflies and caddisflies",
    spot: "Stand on a bridge at dusk and watch just above the still water.",
    facts: ["It flies a hand's width above the surface, to and fro like a tiny hovercraft.",
      "Bats are the only mammals that can really fly."] },

  'eurasian-otter': { size: ['body', 57, 90], weight: [5000, 12000], family: 'Weasels, badgers and otters (Mustelidae)', status: 'NT',
    life: "Often 4 or 5 years, up to about 15", food: "Fish, frogs and crayfish",
    spot: "At dawn by clean rivers. Look for a line of bubbles, or droppings on a stone in the water.",
    facts: ["Its droppings, called spraints, smell surprisingly sweet, a bit like hay.",
      "Otters had vanished from many rivers in Europe and are coming back where the water is clean again."] },

  'chamois': { size: ['shoulder', 70, 80], weight: [25000, 55000], family: 'Cattle, goats and sheep (Bovidae)', status: 'LC',
    life: "Often 10 to 15 years, up to about 20", food: "Grass, herbs and buds, in winter lichens and needles",
    spot: "Scan steep meadows and ledges above the last trees, early in the morning.",
    facts: ["Males and females both have short horns with a hook at the end.",
      "A kid follows its mother over the rocks almost as soon as it's born."] },

  'alpine-marmot': { size: ['body', 43, 60], weight: [2800, 7000], family: 'Squirrels (Sciuridae)', status: 'LC',
    life: "Up to about 15 years", food: "Grass, herbs, flowers and roots",
    spot: "Listen for a whistle in summer meadows, then look for a furry sentry on a rock.",
    facts: ["Marmots sleep for more than six months, all cuddled up together.",
      "While they hibernate, their heart beats only a few times a minute."] },

  'harbour-seal': { size: ['length', 130, 185], weight: [55000, 130000], family: 'True seals (Phocidae)', status: 'LC',
    life: "About 20 to 30 years", food: "Fish, squid and shrimp",
    spot: "Take binoculars to a sandbank at low tide and stay at least 100 metres away.",
    facts: ["With its whiskers, a seal can follow the trail a fish leaves in the water.",
      "A pup can swim within hours of being born."] },

  'european-wildcat': { size: ['body', 45, 80], weight: [3000, 7500], family: 'Cats (Felidae)', status: 'LC',
    life: "About 7 to 10 years", food: "Mice and voles above all",
    spot: "Very shy. A quiet forest edge at dusk is your best chance, with a lot of patience.",
    facts: ["It isn't a house cat gone wild: house cats come from wildcats in Africa and the Middle East.",
      "It needs big, quiet forests, and is slowly coming back to parts of western Europe."] },

  'golden-jackal': { size: ['body', 69, 85], weight: [7000, 14000], family: 'Dogs (Canidae)', status: 'LC',
    life: "Up to 8 or 9 years", food: "Mice, insects, fruit and carrion",
    spot: "Listen at dusk near reeds and farmland: one howl, and a whole family answers.",
    facts: ["Older brothers and sisters help to raise the new pups.",
      "It's bigger than a fox and smaller than a wolf, with a shorter tail than a fox's."] },

  'grey-wolf': { size: ['shoulder', 65, 85], weight: [25000, 55000], family: 'Dogs (Canidae)', status: 'LC',
    life: "About 6 to 8 years, up to 13", food: "Deer, wild boar and smaller animals",
    spot: "You'll almost never see one. Look for big, dog-like prints in one straight line.",
    facts: ["A pack is a family: two parents and their young of the last few years.",
      "Every dog, even the smallest, has wolves for ancestors."] },

  'konik': { size: ['shoulder', 130, 140], weight: [350000, 400000], family: 'Horses (Equidae)', status: 'DO',
    life: "About 25 years", food: "Grass, reeds, bark and thistles",
    spot: "In big nature reserves with open grassland. Keep at least 25 metres away.",
    facts: ["A dark stripe runs along its back, as it did on the wild horses of long ago.",
      "It lives outside all year, in a thick winter coat, and needs no stable."] },

  // ───────────────────────── Western Europe: insects, spiders, molluscs ─────────────────────────

  'peacock-butterfly': { size: ['wingspan', 5, 6.5], family: 'Brush-footed butterflies (Nymphalidae)', status: 'LC',
    life: "Almost a year, half of it asleep", food: "Nectar. The caterpillars eat nettles",
    spot: "On buddleia and thistles in summer, and out on the first warm days of March.",
    facts: ["When a bird comes too close, it rubs its wings together and hisses.",
      "With its wings shut it looks just like a dead leaf."] },

  'red-admiral': { size: ['wingspan', 5, 6.5], family: 'Brush-footed butterflies (Nymphalidae)', status: 'LC',
    life: "A few weeks, or up to 10 months over winter", food: "Nectar and ripe fruit. The caterpillars eat nettles",
    spot: "In autumn, check fallen apples and flowering ivy.",
    facts: ["Red admirals are bold and sometimes land on people.",
      "The caterpillar folds a nettle leaf into a tent and eats it from the inside."] },

  'brimstone': { size: ['wingspan', 5, 6.5], family: 'Whites and yellows (Pieridae)', status: 'LC',
    life: "About a year: longer than almost any other butterfly in Europe", food: "Nectar. The caterpillars eat buckthorn",
    spot: "Often the first butterfly of the year, along sunny forest edges in March.",
    facts: ["It may have given butterflies their name: the butter-coloured fly.",
      "It always rests with its wings closed, and looks like a leaf, veins and all."] },

  'common-blue': { size: ['wingspan', 2.8, 3.6], family: 'Blues, coppers and hairstreaks (Lycaenidae)', status: 'LC',
    life: "About 3 weeks as a butterfly", food: "Nectar. The caterpillars eat trefoil and clover",
    spot: "On sunny, flowery grassland, low down between the stems.",
    facts: ["The caterpillars make a sugary drop that ants love, and the ants guard them in return.",
      "They sleep head down on grass stems, often a few close together."] },

  'buff-tailed-bumblebee': { size: ['body', 1.1, 2.3], family: 'Bees (Apidae)', status: 'LC',
    life: "Workers a few weeks, queens about a year", food: "Nectar and pollen",
    spot: "The big, slow bees of early spring are queens, looking for a hole to nest in.",
    facts: ["Bees leave smelly footprints on a flower, so the next one knows it's empty.",
      "They can learn to roll a little ball for a reward, just by watching another bee."] },

  'seven-spot-ladybird': { size: ['body', 0.5, 0.8], family: 'Ladybirds (Coccinellidae)',
    life: "About a year", food: "Aphids, lots of them",
    spot: "On nettles and roses with greenfly.",
    facts: ["In danger, yellow drops come out of its knees. They taste awful, and birds know it.",
      "The number of spots tells you which kind it is, not how old."] },

  'common-darter': { size: ['body', 3.5, 4.4], family: 'Skimmers and darters (Libellulidae)', status: 'LC',
    life: "About a year in the water, then a few weeks in the air", food: "Small flying insects",
    spot: "On sunny posts, paths and stones near a pond. It returns to the same perch again and again.",
    facts: ["Pairs fly linked together, while the female dips her eggs into the water.",
      "Each of its big eyes is made of thousands of tiny lenses."] },

  'banded-demoiselle': { size: ['body', 4.3, 4.9], family: 'Demoiselles (Calopterygidae)', status: 'LC',
    life: "About two years in the water, then a few weeks in the air", food: "Small flying insects",
    spot: "Along slow streams with plants on the banks, on a sunny day without wind.",
    facts: ["The dark band on his wing looks like an inky fingerprint.",
      "Females are shiny green, with clear wings."] },

  'glow-worm': { size: ['body', 1, 2.3], family: 'Fireflies (Lampyridae)',
    life: "About two years as a larva, a few weeks as an adult", food: "Snails, as a larva. The adults don't eat at all",
    spot: "In rough grass on warm, dark nights in June and July. Switch off your torch.",
    facts: ["Its green light gives off almost no heat.",
      "Once a male has found her, she turns the light off."] },

  'large-yellow-underwing': { size: ['wingspan', 4.5, 6], family: 'Owlet moths (Noctuidae)',
    life: "Up to a few months as a moth", food: "Nectar. The caterpillars eat grass and garden plants",
    spot: "Leave a light on beside an open window in August, and wait.",
    facts: ["It reached Canada by accident around 1979, and spread across North America within a few decades.",
      "In some summers they migrate in huge numbers."] },

  'garden-spider': { size: ['body', 0.6, 1.8], family: 'Orb-weavers (Araneidae)',
    life: "One or two years", food: "Flies, wasps and other insects from its web",
    spot: "On a dewy morning in September, when every web is full of drops.",
    facts: ["The white cross on its back is made of tiny crystals that shine through the skin.",
      "Young spiders travel by balloon: they let out a thread and the wind carries them off."] },

  'garden-snail': { size: ['shell', 2.5, 4], weight: [7, 15], family: 'Helix snails (Helicidae)',
    life: "A few years, some reach 10", food: "Leaves, algae and rotting plants",
    spot: "After rain or in the evening, on walls and under plant pots.",
    facts: ["A snail has thousands of microscopic teeth, all on its tongue.",
      "Its eyes sit on the tips of the two long feelers."] },

  'common-periwinkle': { size: ['shell', 1.5, 3.8], family: 'Periwinkles (Littorinidae)',
    life: "About 5 to 10 years", food: "Algae, scraped off the rocks",
    spot: "In rock pools and between the seaweed at low tide.",
    facts: ["Each kind of periwinkle keeps to its own height on the shore.",
      "Its eggs float in the sea, and the young drift for weeks before they settle."] },

  // ───────────────────────── Western Europe: amphibians and reptiles ─────────────────────────

  'common-frog': { size: ['body', 6, 9], weight: [14, 35], family: 'True frogs (Ranidae)', status: 'LC',
    life: "About 5 to 10 years", food: "Slugs, snails, worms and insects",
    spot: "At ponds in spring. The rest of the year in damp grass, often far from water.",
    facts: ["In winter a frog can rest at the bottom of a pond and breathe through its skin.",
      "It can turn lighter or darker to match the ground."] },

  'common-toad': { size: ['body', 6, 13], weight: [20, 100], family: 'True toads (Bufonidae)', status: 'LC',
    life: "About 10 to 12 years", food: "Ants, beetles, slugs and worms",
    spot: "On the first mild, wet evenings of March, when they all set off at once.",
    facts: ["Toads would rather walk than hop.",
      "The bumps behind its eyes hold a bitter poison, so most animals leave it alone."] },

  'smooth-newt': { size: ['length', 7, 11], family: 'Salamanders and newts (Salamandridae)', status: 'LC',
    life: "Often 6 years or more, up to about 14", food: "Water fleas, insects, worms and slugs",
    spot: "Look into a clear pond with a torch on a spring evening, without touching the water.",
    facts: ["A newt can grow back a lost leg or tail.",
      "The mother folds a leaf around every single egg."] },

  'common-lizard': { size: ['length', 10, 18], weight: [2, 6], family: 'Wall lizards (Lacertidae)', status: 'LC',
    life: "About 5 or 6 years", food: "Spiders, flies and other small insects",
    spot: "On sunny mornings, on logs and boardwalks where it warms up.",
    facts: ["In danger it drops its tail, which keeps wriggling while the lizard gets away. A new one grows.",
      "It lives farther north than any other reptile, even beyond the Arctic Circle."] },

  'european-pond-turtle': { size: ['shell', 12, 20], weight: [300, 1000], family: 'Pond turtles (Emydidae)', status: 'NT',
    life: "Often 40 to 60 years", food: "Water insects, snails, worms and some plants",
    spot: "Creep up to a quiet, sunny pond and check every log.",
    facts: ["Yellow freckles cover its dark shell and skin.",
      "How warm the nest is decides whether an egg becomes a boy or a girl."] },

  // ───────────────────────── Western Europe: fish ─────────────────────────

  'three-spined-stickleback': { size: ['length', 3.5, 7], family: 'Sticklebacks (Gasterosteidae)', status: 'LC',
    life: "1 to 3 years", food: "Water fleas, insect larvae and worms",
    spot: "Look into clear ditches and ponds in spring, close to the edge.",
    facts: ["The father guards the nest and fans fresh water over the eggs with his fins.",
      "Some live in the sea and swim up a river to breed."] },

  'common-roach': { size: ['length', 12, 35], weight: [50, 600], family: 'Minnows and roaches (Leuciscidae)', status: 'LC',
    life: "About 10 to 15 years", food: "Insects, snails, seeds and water plants",
    spot: "From a low bridge with the sun behind you: a silver shoal that turns all together.",
    facts: ["A hurt roach gives off a smell that warns the rest of the shoal.",
      "It copes with murky water, so it lives in almost every canal."] },

  'european-perch': { size: ['length', 12, 35], weight: [40, 800], family: 'Perches (Percidae)', status: 'LC',
    life: "Up to about 20 years", food: "Small fish, insects and shrimps",
    spot: "Beside jetties, posts and sunken branches: perch like something to hide behind.",
    facts: ["Its eggs hang in long, lacy ribbons between the water plants.",
      "Young perch hunt together and drive little fish into a corner."] },

  // ───────────────────────── Western Europe: wildflowers, plants, ferns ─────────────────────────

  'snowdrop': { size: ['height', 7, 15], family: 'Amaryllis family (Amaryllidaceae)', status: 'NT',
    life: "The bulb comes back year after year", food: "The first bees of the year",
    spot: "January and February, in parks, old gardens and damp woods.",
    facts: ["In the cold the flower stays shut. It opens when it's mild enough for bees to fly.",
      "Ants carry its seeds away for the tasty bit that's attached to them."] },

  'common-bluebell': { size: ['height', 15, 50], family: 'Asparagus family (Asparagaceae)',
    life: "Many years. From seed to first flower takes about five", food: "Bees, hoverflies and butterflies",
    spot: "April and May in old woods, just before the trees are in leaf.",
    facts: ["A large part of all the wild bluebells in the world grows in Britain.",
      "Its flowers hang to one side of a drooping stem. The Spanish bluebell stands up straight."] },

  'wood-anemone': { size: ['height', 5, 15], family: 'Buttercup family (Ranunculaceae)',
    life: "Many years from the same creeping root", food: "Hoverflies and early bees",
    spot: "March to May, in woods where the light still reaches the ground.",
    facts: ["The flowers follow the sun, and close at night and before rain.",
      "In a hundred years, a patch grows only about two metres wider."] },

  'common-daisy': { size: ['height', 3, 15], family: 'Daisy family (Asteraceae)',
    life: "Several years", food: "Small bees, beetles and hoverflies",
    spot: "Any lawn that isn't mown too often, nearly all year.",
    facts: ["One daisy is really a whole bunch: its yellow heart is made of many tiny flowers.",
      "The leaves lie flat on the ground, safe from mowers and hungry sheep."] },

  'common-poppy': { size: ['height', 20, 70], family: 'Poppy family (Papaveraceae)',
    life: "One summer", food: "Bees, with heaps of pollen",
    spot: "June and July, along fields and on freshly dug ground.",
    facts: ["A single flower lasts only a day or two, but the plant keeps making new ones.",
      "The ripe seed head is a little pepper pot: the wind shakes the seeds out through its holes."] },

  'white-clover': { size: ['height', 5, 25], family: 'Pea family (Fabaceae)',
    life: "Several years, creeping along the ground", food: "Bumblebees, honeybees and caterpillars",
    spot: "In lawns and meadows, from May to October.",
    facts: ["Bacteria in its roots catch nitrogen from the air, and that feeds the soil.",
      "A visited flower folds down, so bees can see where to go next."] },

  'heather': { size: ['height', 20, 60], family: 'Heath family (Ericaceae)', status: 'LC',
    life: "Up to about 40 years", food: "Bees, moths and the caterpillars of the emperor moth",
    spot: "August and September, on sandy heaths and moors.",
    facts: ["People used to tie it into brooms. Its Latin name comes from the Greek for sweeping.",
      "Without grazing sheep, young trees would soon take over the heath."] },

  'gorse': { size: ['height', 60, 250], family: 'Pea family (Fabaceae)', status: 'LC',
    life: "Up to about 30 years", food: "Early bees and bumblebees",
    spot: "Yellow bushes on heaths, dunes and rocky coasts. Mind the spines.",
    facts: ["On a hot day you can hear its seed pods pop open.",
      "Small birds love to nest in it: nothing with a soft nose dares to follow."] },

  'ivy': { size: ['height', 30, 2000], family: 'Ivy family (Araliaceae)', status: 'LC',
    life: "Can live for hundreds of years", food: "Wasps, hoverflies, butterflies and thrushes",
    spot: "On walls and trunks all year. In October, stand still beside it and listen to the hum.",
    facts: ["Young ivy has pointed leaves. High up in the light, where it flowers, they are plain and oval.",
      "It doesn't feed on the tree it climbs: its little roots only hold on."] },

  'stinging-nettle': { size: ['height', 50, 200], family: 'Nettle family (Urticaceae)', status: 'LC',
    life: "Many years from the same yellow roots", food: "Caterpillars of the peacock and the red admiral",
    spot: "Where the soil is rich: near farms, ditches and old walls.",
    facts: ["Each stinging hair is a tiny glass needle that snaps at a touch.",
      "People have made cloth from its stems since the Bronze Age."] },

  'white-water-lily': { size: ['flower', 9, 20], family: 'Water lily family (Nymphaeaceae)', status: 'LC',
    life: "Many years from the same root", food: "Bees and beetles. Frogs rest on its leaves",
    spot: "June to September on still ponds and lakes, late in the morning.",
    facts: ["Air channels in the stalks bring oxygen down to the roots in the mud.",
      "The stalk grows as long as the water is deep, so the leaf always floats."] },

  'marram-grass': { size: ['height', 50, 120], family: 'Grass family (Poaceae)',
    life: "Many years", food: "Caterpillars. Lizards and larks hide in it",
    spot: "On the first dunes behind the beach. Stay on the path: its roots hold the dune together.",
    facts: ["In dry weather each leaf rolls up into a tube to save water.",
      "It needs a fresh layer of sand now and then to stay strong."] },

  'sea-holly': { size: ['height', 20, 60], family: 'Carrot family (Apiaceae)',
    life: "Many years", food: "Butterflies and bees",
    spot: "June to September, in dry sand above the tide line.",
    facts: ["It isn't a holly at all, but a cousin of the carrot.",
      "Its roots reach more than a metre down to find fresh water."] },

  'edelweiss': { size: ['height', 5, 20], family: 'Daisy family (Asteraceae)', status: 'LC',
    life: "Several years", food: "Flies and small bees, high in the mountains",
    spot: "July to September, on sunny limestone ledges above the trees.",
    facts: ["The white star isn't made of petals but of woolly leaves around a cluster of tiny flowers.",
      "Its name is German for 'noble' and 'white'."] },

  'trumpet-gentian': { size: ['height', 4, 10], family: 'Gentian family (Gentianaceae)',
    life: "Many years", food: "Bumblebees that crawl all the way in",
    spot: "May to August in short mountain grass: blue trumpets with hardly any stem.",
    facts: ["The flower is often bigger than the rest of the plant.",
      "Green specks inside the trumpet tell it apart from its closest cousins."] },

  'male-fern': { size: ['height', 50, 130], family: 'Wood ferns (Dryopteridaceae)',
    life: "Many years from the same crown", food: "Few animals eat it, but many hide under it",
    spot: "In shady woods. In April, look for fronds unrolling like the end of a violin.",
    facts: ["Ferns were already growing long before the dinosaurs.",
      "A fresh frond unrolls from a tight spiral, which is called a fiddlehead."] },

  // ───────────────────────── Western Europe: trees ─────────────────────────

  'english-oak': { size: ['height', 1500, 3500], family: 'Beech family (Fagaceae)', status: 'LC',
    life: "Hundreds of years, some pass 1,000", food: "Jays, squirrels, deer and hundreds of kinds of insects",
    spot: "Wavy leaves with hardly any stalk, and acorns on long ones.",
    facts: ["An oak is about 40 years old before it grows its first good crop of acorns.",
      "People say it grows for 300 years, rests for 300, and takes 300 to say goodbye."] },

  'european-beech': { size: ['height', 2000, 4000], family: 'Beech family (Fagaceae)', status: 'LC',
    life: "About 150 to 300 years", food: "Mice, finches and squirrels, with its nuts",
    spot: "A smooth, grey trunk like an elephant's leg.",
    facts: ["It throws such deep shade that hardly anything grows underneath.",
      "Every few years, all the beeches in a region make masses of nuts together."] },

  'silver-birch': { size: ['height', 1000, 2500], family: 'Birch family (Betulaceae)', status: 'LC',
    life: "About 60 to 90 years", food: "Siskins, moths and hundreds of other insects",
    spot: "White, peeling bark with black diamonds.",
    facts: ["One birch can scatter more than a million winged seeds in a year.",
      "Its white bark reflects the winter sun, so the trunk doesn't warm up and crack in the frost."] },

  'horse-chestnut': { size: ['height', 1500, 3500], family: 'Soapberry family (Sapindaceae)', status: 'VU',
    life: "Up to about 300 years", food: "Bees in May, deer in autumn",
    spot: "Leaves like big hands, and white candles of flowers in May.",
    facts: ["Yellow spots in the flowers turn red after a visit, so bees know to skip them.",
      "Planted everywhere, but its wild home is a few mountain valleys in the Balkans."] },

  'scots-pine': { size: ['height', 1500, 3500], family: 'Pine family (Pinaceae)', status: 'LC',
    life: "Often 150 to 300 years, some pass 700", food: "Red squirrels and crossbills, with its seeds",
    spot: "Needles in pairs, and orange bark high up the trunk.",
    facts: ["A cone takes two years to ripen, and opens on dry days.",
      "It grows from Spain to eastern Siberia, farther across the world than any other pine."] },

  'white-willow': { size: ['height', 1000, 2500], family: 'Willow family (Salicaceae)', status: 'LC',
    life: "About 100 years", food: "Early bees and hundreds of other insects",
    spot: "Beside water, with silvery leaves that shimmer in the wind.",
    facts: ["Push a fresh willow twig into wet soil and it grows into a tree.",
      "Willows that are cut back again and again get hollow heads, where owls and ducks nest."] },

  'london-plane': { size: ['height', 1800, 3500], family: 'Plane family (Platanaceae)',
    life: "Some are over 300 years old", food: "Finches pick at its seed balls in winter",
    spot: "Along streets and squares: blotchy bark, and little balls that hang on all winter.",
    facts: ["It's a cross between a tree from America and one from Asia that met in a European garden.",
      "As it sheds its old bark, it sheds the soot of the city too."] },

  'hawthorn': { size: ['height', 300, 1000], family: 'Rose family (Rosaceae)', status: 'LC',
    life: "Often 100 years or more", food: "Bees in May, thrushes and waxwings in winter",
    spot: "Hedges that turn white in May, and red with berries in September.",
    facts: ["Blackthorn flowers before its leaves come. Hawthorn does it the other way round.",
      "Between its thorns, a small nest is hard to reach."] },

  'norway-spruce': { size: ['height', 2000, 5000], family: 'Pine family (Pinaceae)', status: 'LC',
    life: "Often 200 to 300 years", food: "Crossbills, woodpeckers and squirrels",
    spot: "Single, spiky needles all around the twig, and long cones.",
    facts: ["In Sweden, one small spruce grows from roots that are over 9,000 years old.",
      "Violins are often made of slow-grown spruce from the mountains."] },

  'rowan': { size: ['height', 400, 1500], family: 'Rose family (Rosaceae)', status: 'LC',
    life: "Often about 100 years", food: "Thrushes, blackbirds and waxwings",
    spot: "Feathery leaves, and big bunches of orange-red berries from August.",
    facts: ["At the bottom of each berry is a tiny star with five points.",
      "People once planted a rowan beside the door to keep witches away."] },

  'holly': { size: ['height', 300, 1500], family: 'Holly family (Aquifoliaceae)', status: 'LC',
    life: "Up to about 300 years", food: "Redwings, blackbirds and the holly blue butterfly",
    spot: "Shiny, prickly leaves under bigger trees, all year.",
    facts: ["High up in the tree, where no deer can reach, many leaves have no prickles.",
      "One leaf stays on the tree for several years."] },

  // ───────────────────────── Western Europe: fungi and lichens ─────────────────────────

  'fly-agaric': { size: ['cap', 8, 20], family: 'Amanitas (Amanitaceae)',
    life: "The toadstool a week or two, the threads underground for years", food: "Woodland soil, close to birch, pine and spruce",
    spot: "September to November, under birches. It's poisonous, so only look.",
    facts: ["The white dots are what's left of the skin it wore as a button. Rain can wash them off.",
      "Its threads bring the tree water and minerals, and the tree pays with sugar."] },

  'jelly-ear': { size: ['cap', 3, 8], family: 'Jelly ears (Auriculariaceae)',
    life: "Weeks to months, drying out and swelling again", food: "Old and dead branches of elder",
    spot: "All year on elder branches, best after rain.",
    facts: ["When it dries out it shrinks to a hard crust. Rain makes it plump again.",
      "The outside is covered in tiny, soft hairs, like velvet."] },

  'sulphur-tuft': { size: ['cap', 2, 7], family: 'Strophariaceae',
    life: "A week or two", food: "Old stumps and fallen trunks",
    spot: "Almost all year, most in autumn. It's poisonous, so only look.",
    facts: ["Its gills start yellow, turn green, and end purple-brown when the spores are ripe.",
      "A single stump can carry hundreds of them."] },

  'turkey-tail': { size: ['cap', 2, 8], family: 'Bracket fungi (Polyporaceae)',
    life: "About a year, some longer", food: "Dead branches and stumps of leafy trees",
    spot: "All year, on almost any old stump.",
    facts: ["Every fan has colours of its own: brown, grey, blue, cream.",
      "Underneath it has thousands of tiny holes instead of gills."] },

  'shaggy-inkcap': { size: ['height', 8, 30], family: 'Agarics (Agaricaceae)',
    life: "A few days, and then it's ink", food: "Grass verges and freshly turned soil",
    spot: "September to November, often in rows along paths and lawns.",
    facts: ["People have really written with its ink.",
      "It's strong enough to push up through asphalt."] },

  'common-puffball': { size: ['height', 3, 9], family: 'Agarics (Agaricaceae)',
    life: "Some weeks. The empty bag can last all winter", food: "Fallen leaves in the woods",
    spot: "July to November. Old ones look like a brown paper bag with a hole on top.",
    facts: ["One puff holds more than a million spores.",
      "Its little spikes rub off and leave a pattern like a net."] },

  'birch-polypore': { size: ['cap', 8, 25], family: 'Fomitopsidaceae',
    life: "One season, but it can hang on for longer", food: "Old and weak birch trees",
    spot: "All year: a smooth, pale shelf on the trunk of a birch.",
    facts: ["People used to sharpen razors on it, so it's also called the razor strop.",
      "It always grows level with the ground. When its tree falls over, the next ones grow at a new angle."] },

  'common-orange-lichen': { size: ['patch', 2, 10], family: 'Teloschistaceae',
    life: "Decades, growing a few millimetres a year", food: "Walls, roofs and bark, with sunlight and rain",
    spot: "On roofs and branches, above all near the sea and near farms. In the shade it's greener.",
    facts: ["Its orange colour is its sunscreen.",
      "It has no roots: it drinks rain and dew with its whole body."] },

  // ───────────────────────── Near-global ─────────────────────────

  'rock-pigeon': { size: ['length', 29, 37], weight: [240, 380], family: 'Pigeons and doves (Columbidae)', status: 'LC',
    life: "About 3 to 5 years, some pass 15", food: "Seeds, grain and crumbs",
    spot: "On every square and in every station. Look for the shimmer on its neck.",
    facts: ["Pigeons find their way home over hundreds of kilometres, with the sun and the Earth's magnetic field.",
      "Both parents feed their chicks a kind of milk that they make in their throat."] },

  'house-sparrow': { size: ['length', 14, 16.5], weight: [24, 39], family: 'Old World sparrows (Passeridae)', status: 'LC',
    life: "About 3 years, a few pass 12", food: "Seeds and crumbs, and insects for the chicks",
    spot: "Listen for chirping in a thick hedge or under the roof tiles.",
    facts: ["Sparrows have lived wherever people live for about 10,000 years.",
      "On the ground they hop: they hardly ever walk."] },

  'common-dandelion': { size: ['height', 5, 40], family: 'Daisy family (Asteraceae)',
    life: "Many years from one deep root", food: "Bees, butterflies and goldfinches",
    spot: "Almost everywhere, above all in April and May.",
    facts: ["Each flower is really a hundred or more tiny flowers together.",
      "Its name comes from the French for lion's tooth, after its jagged leaves."] },

  'silvery-thread-moss': { size: ['patch', 1, 10], family: 'Thread-mosses (Bryaceae)',
    life: "Many years", food: "Hardly anyone, but water bears live in it",
    spot: "In the cracks of the pavement, often where everyone walks.",
    facts: ["The silver shine comes from the tips of its leaves, which have no green in them.",
      "It can dry out completely and wake up again with the next rain."] },

  'chewing-gum-lichen': { size: ['patch', 2, 10], family: 'Rim lichens (Lecanoraceae)',
    life: "Decades, growing a few millimetres a year", food: "Paving stones, walls and roofs",
    spot: "Look down: pale, round spots on the pavement that don't scrape off.",
    facts: ["A big spot can be older than you are.",
      "It puts up with traffic, salt and thousands of shoes."] },

  'common-reed': { size: ['height', 150, 400], family: 'Grass family (Poaceae)', status: 'LC',
    life: "One reed bed can live for centuries", food: "It shelters bitterns, reed warblers and harvest mice",
    spot: "Along ditches and lakes. Close your eyes and listen to it rustle.",
    facts: ["Reeds clean water, and some villages let a reed bed clean theirs.",
      "A thatched roof made of reed can last for decades."] },

  // ───────────────────────── Nearctic ─────────────────────────

  'american-robin': { size: ['length', 23, 28], weight: [60, 94], family: 'Thrushes (Turdidae)', status: 'LC',
    life: "About 2 years, a few pass 10", food: "Worms, insects and berries",
    spot: "On lawns in the morning: it runs, stops and tilts its head.",
    facts: ["Its eggs are such a clear blue that the colour is named after them.",
      "In winter, thousands may sleep together in one roost."] },

  'northern-cardinal': { size: ['length', 20, 23.5], weight: [34, 60], family: 'Cardinals (Cardinalidae)', status: 'LC',
    life: "About 3 years, up to 15", food: "Seeds, berries and insects",
    spot: "At feeders and in thick bushes, at dawn and dusk when the others have gone.",
    facts: ["Males sometimes fight their own reflection in a window for hours.",
      "Their red comes from the berries and seeds they eat."] },

  'eastern-grey-squirrel': { size: ['body', 23, 30], weight: [400, 700], family: 'Squirrels (Sciuridae)', status: 'LC',
    life: "About 6 years, up to 12", food: "Acorns, nuts, buds and mushrooms",
    spot: "In parks with old oaks. A flicking tail means it has seen you.",
    facts: ["If another squirrel is watching, it only pretends to bury its nut.",
      "Its ankles turn backwards, so it can run headfirst down a tree."] },

  'raccoon': { size: ['body', 40, 70], weight: [4000, 11000], family: 'Raccoons (Procyonidae)', status: 'LC',
    life: "About 2 or 3 years, up to 16", food: "Berries, nuts, insects, crayfish and leftovers",
    spot: "After dark near streams and bins. Its prints look like little hands.",
    facts: ["In a test, raccoons still knew how to open a box after three years.",
      "The dark mask may cut the glare and help it see at night."] },

  'white-tailed-deer': { size: ['shoulder', 75, 105], weight: [40000, 130000], family: 'Deer (Cervidae)', status: 'LC',
    life: "About 5 years, some pass 10", food: "Leaves, twigs, acorns and grass",
    spot: "At dusk along forest edges and in quiet gardens.",
    facts: ["Bucks drop their antlers every winter and grow a new pair.",
      "A fawn has about 300 white spots, like flecks of sunlight on the forest floor."] },

  'monarch-butterfly': { size: ['wingspan', 8.9, 10.2], family: 'Brush-footed butterflies (Nymphalidae)',
    life: "2 to 6 weeks in summer. The travellers live up to 8 months", food: "Nectar. The caterpillars eat only milkweed",
    spot: "On milkweed and autumn flowers. In September, look for groups on their way south.",
    facts: ["Nobody shows them the way: those that fly south are the great-grandchildren of the ones that left.",
      "The monarchs that make the great journey are in trouble. Planting milkweed helps."] },

  'sugar-maple': { size: ['height', 1500, 3500], family: 'Soapberry family (Sapindaceae)', status: 'LC',
    life: "Up to 300 years or more", food: "Squirrels, deer and songbirds",
    spot: "Its leaf looks like the one on Canada's flag.",
    facts: ["It takes about 40 litres of sap to make one litre of syrup.",
      "Its seeds spin down like little helicopters."] },

  'canada-goose': { size: ['length', 75, 110], weight: [2600, 6500], family: 'Ducks, geese and swans (Anatidae)', status: 'LC',
    life: "Often 10 to 20 years", food: "Grass, water plants and grain",
    spot: "On lawns beside the water. Look for the white chinstrap.",
    facts: ["In the V, each goose gets a lift from the wing in front, and they take turns to lead.",
      "Pairs usually stay together for life."] },

  // ───────────────────────── Neotropic ─────────────────────────

  'rufous-hornero': { size: ['length', 18, 20], weight: [35, 62], family: 'Ovenbirds (Furnariidae)', status: 'LC',
    food: "Insects, worms and snails",
    spot: "Look for mud ovens on posts and roofs, and for a bird that struts across the lawn.",
    facts: ["It's the national bird of Argentina.",
      "A pair sings together, beating their wings to the rhythm."] },

  'great-kiskadee': { size: ['length', 21, 26], weight: [44, 70], family: 'Tyrant flycatchers (Tyrannidae)', status: 'LC',
    food: "Insects, fruit and small fish",
    spot: "On wires and branches near water, shouting its own name.",
    facts: ["It catches flies in the air, and sometimes dives for little fish like a kingfisher.",
      "A yellow stripe hides on its crown, and shows when it's excited."] },

  'toco-toucan': { size: ['length', 55, 65], weight: [500, 860], family: 'Toucans (Ramphastidae)', status: 'LC',
    life: "Up to about 20 years", food: "Fruit, insects and eggs",
    spot: "A huge orange beak in a fruit tree, at the edge of open woods.",
    facts: ["It picks a fruit with the tip of its beak and tosses it back into its throat.",
      "To sleep, it lays its beak along its back and folds its tail over it."] },

  'green-iguana': { size: ['length', 100, 170], weight: [1000, 5000], family: 'Iguanas (Iguanidae)', status: 'LC',
    life: "About 8 years, over 15 in care", food: "Leaves, flowers and fruit",
    spot: "On branches over the water, on a sunny morning.",
    facts: ["On top of its head is a kind of third eye that notices light and shadow.",
      "In danger it drops from the tree into the water and swims off below the surface."] },

  'capybara': { size: ['shoulder', 50, 62], weight: [35000, 66000], family: 'Cavies (Caviidae)', status: 'LC',
    life: "About 8 to 10 years", food: "Grass and water plants",
    spot: "At the waterside early or late in the day, nearly always in a group.",
    facts: ["Eyes, ears and nostrils sit on top of its head, so it can hide in the water and still look around.",
      "It can stay under water for about five minutes."] },

  'blue-morpho': { size: ['wingspan', 9.5, 15], family: 'Brush-footed butterflies (Nymphalidae)',
    life: "About four months, from egg to last flight", food: "The juice of ripe fruit",
    spot: "Along sunny forest paths and streams: blue flashes that keep vanishing.",
    facts: ["Underneath it's brown with eye spots, so when it shuts its wings it disappears.",
      "Like other butterflies, it tastes with its feet."] },

  'leafcutter-ant': { size: ['body', 0.2, 1.4], family: 'Ants (Formicidae)',
    life: "Workers some months, the queen 10 years or more", food: "The fungus they grow",
    spot: "A line of little green sails, marching across the path.",
    facts: ["An ant carries a piece of leaf many times its own weight.",
      "A nest can hold millions of ants, and each size has a job of its own."] },

  'jacaranda': { size: ['height', 500, 1800], family: 'Trumpet vine family (Bignoniaceae)', status: 'VU',
    food: "Bees",
    spot: "In spring, when the street below is as purple as the tree.",
    facts: ["The flowers come first, most of the leaves later.",
      "Its wild home is in Argentina and Bolivia, but warm cities all over the world plant it."] },

  // ───────────────────────── Afrotropic ─────────────────────────

  'hadeda-ibis': { size: ['length', 65, 76], weight: [1000, 1500], family: 'Ibises and spoonbills (Threskiornithidae)', status: 'LC',
    food: "Worms, insects and snails",
    spot: "You hear them first: a few loud shouts over the rooftops at dawn.",
    facts: ["It feels for worms under the grass with the sensitive tip of its beak.",
      "In the sun, its brown wings shine green and purple."] },

  'common-bulbul': { size: ['length', 18, 20], weight: [25, 50], family: 'Bulbuls (Pycnonotidae)', status: 'LC',
    food: "Fruit, nectar, seeds and insects",
    spot: "At the very top of a bush in the garden, raising a small crest.",
    facts: ["Its song is one of the first you hear in the morning.",
      "It eats berries and drops the seeds elsewhere, so it plants new bushes."] },

  'african-fish-eagle': { size: ['length', 63, 75], weight: [2000, 3600], family: 'Hawks and eagles (Accipitridae)', status: 'LC',
    life: "About 12 to 24 years", food: "Fish, and sometimes water birds",
    spot: "In tall trees by lakes and rivers: a white head and a chestnut belly.",
    facts: ["Rough pads under its toes help it hold on to slippery fish.",
      "A fish that's too heavy to lift gets rowed to the shore, with the wings as oars."] },

  'spotted-eagle-owl': { size: ['length', 43, 50], weight: [480, 850], family: 'True owls (Strigidae)', status: 'LC',
    life: "About 10 years, up to 20 in care", food: "Beetles, crickets, mice and small birds",
    spot: "At dusk on lamp posts and roofs, waiting for insects around the light.",
    facts: ["The 'ears' on its head are only feathers. The real ones are hidden at the sides.",
      "Pairs hoot together: he calls twice, she answers with three."] },

  'rock-hyrax': { size: ['body', 40, 50], weight: [1800, 5000], family: 'Hyraxes (Procaviidae)', status: 'LC',
    life: "Up to about 12 years", food: "Grass, leaves and bark",
    spot: "On sunny rocks in the morning, lying together in a heap.",
    facts: ["Moist, rubbery feet give it a grip on steep rock.",
      "One of them keeps watch, and whistles when an eagle comes."] },

  'red-headed-rock-agama': { size: ['length', 13, 30], family: 'Agamas (Agamidae)', status: 'LC',
    food: "Ants, beetles and grasshoppers",
    spot: "On warm walls and rocks in the middle of the day, nodding its head.",
    facts: ["At night, or after a lost quarrel, a male's bright colours fade to brown.",
      "Each group has one boss, who takes the best lookout."] },

  'baobab': { size: ['height', 600, 2500], family: 'Mallow family (Malvaceae)',
    life: "Many centuries. The oldest known reached about 2,450 years", food: "Fruit bats, baboons and elephants",
    spot: "A fat trunk on the savanna, bare for much of the year.",
    facts: ["Its big white flowers open at dusk, and bats carry the pollen.",
      "People have used hollow ones as a home, a shop and even a bus stop."] },

  'plain-tiger': { size: ['wingspan', 7, 8], family: 'Brush-footed butterflies (Nymphalidae)', status: 'LC',
    life: "A few weeks as a butterfly", food: "Nectar. The caterpillars eat milkweed",
    spot: "It flies slowly and low, as if nothing can happen to it.",
    facts: ["It was painted in an Egyptian tomb about 3,500 years ago.",
      "When it's caught, it plays dead."] },

  'chimpanzee': { size: ['body', 63, 94], weight: [27000, 65000], family: 'Great apes (Hominidae)', status: 'EN',
    life: "Often past 30, a few reach 60", food: "Fruit, leaves, seeds, honey and termites",
    spot: "Listen for hooting, and for drumming on tree roots, deep in the forest.",
    facts: ["Together with bonobos, they are our closest living relatives.",
      "Chimpanzees laugh when they're tickled."] },

  // ───────────────────────── Indomalayan ─────────────────────────

  'common-myna': { size: ['length', 23, 26], weight: [82, 140], family: 'Starlings (Sturnidae)', status: 'LC',
    life: "About 4 years, up to 12", food: "Insects, fruit, grain and leftovers",
    spot: "Strutting through streets and parks in pairs. White patches flash when it flies.",
    facts: ["At dusk, hundreds gather in one tree and chatter before they sleep.",
      "Its Latin name, tristis, means sad, though it's anything but."] },

  'rose-ringed-parakeet': { size: ['length', 38, 42], weight: [95, 143], family: 'Old World parrots (Psittaculidae)', status: 'LC',
    life: "Often 20 years or more", food: "Fruit, buds, seeds and nuts",
    spot: "Listen for loud screeches, then look for a long tail: green in a green tree is hard to see.",
    facts: ["Only grown males wear the pink and black ring.",
      "They nest in old woodpecker holes."] },

  'asian-koel': { size: ['length', 39, 46], weight: [190, 327], family: 'Cuckoos (Cuculidae)', status: 'LC',
    food: "Fruit, figs above all",
    spot: "Heard more than seen: a call that rises and rises, and then stops.",
    facts: ["He is glossy black with red eyes. She is brown with white spots.",
      "For many people in India, its song belongs to spring and ripening mangoes."] },

  'oriental-magpie-robin': { size: ['length', 19, 21], weight: [31, 42], family: 'Old World flycatchers (Muscicapidae)', status: 'LC',
    food: "Insects and worms",
    spot: "Near the ground in gardens and parks, with its tail straight up.",
    facts: ["Males sing from the highest perch, and borrow bits of other birds' songs.",
      "Females are grey where the males are black."] },

  'sacred-lotus': { size: ['flower', 15, 30], family: 'Lotus family (Nelumbonaceae)',
    life: "Many years. Its seeds can sleep for centuries", food: "Bees and beetles",
    spot: "On still ponds early in the morning, when the flowers open.",
    facts: ["A lotus seed from a dried-up lake in China sprouted after about 1,300 years.",
      "The flower warms itself to more than 30 °C, which beetles find very cosy."] },

  'banyan': { size: ['height', 1200, 3000], family: 'Mulberry family (Moraceae)', status: 'LC',
    life: "Hundreds of years", food: "Birds, bats and monkeys, with its figs",
    spot: "Look for curtains of hanging roots.",
    facts: ["One banyan near Kolkata covers more ground than two football pitches.",
      "It's the national tree of India."] },

  'asian-water-monitor': { size: ['length', 120, 210], weight: [2000, 18000], family: 'Monitor lizards (Varanidae)', status: 'LC',
    life: "Often 10 years or more", food: "Fish, frogs, crabs, eggs and carrion",
    spot: "Along canals and ponds in warm cities. At first you think it's a log.",
    facts: ["It smells with its forked tongue, which tells left from right.",
      "It swims with its legs tucked in, and lets its tail do the work."] },

  'indian-flying-fox': { size: ['wingspan', 110, 150], weight: [600, 1600], family: 'Fruit bats (Pteropodidae)', status: 'LC',
    life: "Up to about 30 years in care", food: "Fruit, nectar and pollen",
    spot: "Look for a big tree full of umbrellas, hanging upside down.",
    facts: ["It carries seeds and pollen for many kilometres, and forests need that.",
      "It doesn't use echoes to find its way: it has big eyes and a good nose."] },

  'red-junglefowl': { size: ['length', 42, 78], weight: [500, 1400], family: 'Pheasants and junglefowl (Phasianidae)', status: 'LC',
    food: "Seeds, fruit and insects",
    spot: "At dawn on a forest track. Its crow breaks off sooner than a farm rooster's.",
    facts: ["After the summer, a rooster swaps his golden neck feathers for dark ones for a few months.",
      "At night the whole group sleeps up in a tree."] },

  'bengal-tiger': { size: ['shoulder', 90, 110], weight: [100000, 230000], family: 'Cats (Felidae)', status: 'EN',
    life: "About 8 to 10 years", food: "Deer and wild boar",
    spot: "Read the signs: huge round prints, scratched trees, and deer that all look the same way.",
    facts: ["From behind, the white spots on its ears look like eyes.",
      "India counts its tigers by their stripes, and there are more now than twenty years ago."] },

  // ───────────────────────── Australasian ─────────────────────────

  'rainbow-lorikeet': { size: ['length', 25, 30], weight: [75, 157], family: 'Old World parrots (Psittaculidae)', status: 'LC',
    life: "Often 10 years or more", food: "Nectar, pollen and fruit",
    spot: "Screeching in flowering gum trees, always in pairs or flocks.",
    facts: ["In the evening, hundreds come together to sleep in the same trees.",
      "It hangs upside down to reach a flower, and plays the same way."] },

  'laughing-kookaburra': { size: ['length', 39, 42], weight: [200, 465], family: 'Kingfishers (Alcedinidae)', status: 'LC',
    life: "Often 10 years or more", food: "Insects, worms, lizards and snakes",
    spot: "On a low branch or a fence, staring at the grass.",
    facts: ["It's one of the biggest kingfishers in the world, yet it rarely goes fishing.",
      "Older brothers and sisters help to feed the chicks."] },

  'sulphur-crested-cockatoo': { size: ['length', 44, 55], weight: [700, 1000], family: 'Cockatoos (Cacatuidae)', status: 'LC',
    life: "20 to 40 years, over 70 in care", food: "Seeds, nuts, roots and fruit",
    spot: "You can't miss it: white, loud and in a gang.",
    facts: ["The yellow crest goes up when it's excited, or wants to look big.",
      "A cockatoo called Snowball danced in time to music, with 14 different moves."] },

  'common-brushtail-possum': { size: ['body', 35, 55], weight: [1200, 4500], family: 'Brushtails and cuscuses (Phalangeridae)', status: 'LC',
    life: "Up to about 13 years", food: "Leaves, flowers and fruit",
    spot: "After dark in parks and on roofs: two shining eyes and a bushy tail.",
    facts: ["Its tail holds on to branches like a fifth hand.",
      "People also took it to New Zealand, where it harms the forests and their birds."] },

  'eastern-grey-kangaroo': { size: ['height', 90, 180], weight: [17000, 66000], family: 'Kangaroos and wallabies (Macropodidae)', status: 'LC',
    life: "About 8 to 10 years", food: "Grass",
    spot: "On open grass at dawn and dusk. A group is called a mob.",
    facts: ["It can hop at more than 50 km an hour, and hopping faster costs it hardly any extra energy.",
      "With those feet and that tail, walking backwards is almost impossible."] },

  'river-red-gum': { size: ['height', 1500, 4000], family: 'Myrtle family (Myrtaceae)', status: 'NT',
    life: "Hundreds of years", food: "Cockatoos, koalas and bees",
    spot: "Along rivers, with smooth bark in white, grey and pink.",
    facts: ["It sometimes drops a big branch without warning, so never camp underneath.",
      "It needs the river to flood now and then: that's when its seeds sprout."] },

  'golden-wattle': { size: ['height', 300, 800], family: 'Pea family (Fabaceae)',
    life: "About 15 to 30 years", food: "Bees, small birds and ants",
    spot: "In late winter and spring, when it's full of yellow pompoms.",
    facts: ["What look like leaves are really flattened leaf stalks.",
      "Australia's green and gold are its colours."] },

  'australasian-swamphen': { size: ['length', 44, 50], weight: [680, 1300], family: 'Rails and coots (Rallidae)', status: 'LC',
    food: "Shoots, roots, insects and eggs",
    spot: "On lawns and banks close to the reeds.",
    facts: ["It holds its food in one foot, like a parrot.",
      "In New Zealand it's called the pukeko."] },

  'little-penguin': { size: ['height', 30, 35], weight: [1000, 1700], family: 'Penguins (Spheniscidae)', status: 'LC',
    life: "About 6 or 7 years, a few pass 20", food: "Small fish, squid and krill",
    spot: "On quiet beaches, only after dark. Never use a flash: it dazzles them.",
    facts: ["Its back is blue, so from above it vanishes in the sea.",
      "Parents spend the whole day at sea, and come home in the dark with a belly full of fish for the chicks."] },

  // ───────────────────────── Farm animals ─────────────────────────

  'laying-hen': { size: ['height', 30, 42], weight: [1500, 2200], family: 'Pheasants and junglefowl (Phasianidae)', status: 'DO',
    life: "Could live 8 years or more. On a farm: about a year and a half", food: "Seeds, grass, insects and worms",
    spot: "Watch one scratch: two kicks back, one look down.",
    facts: ["Her wild cousin lays about a dozen eggs a year. She has been bred to lay around 300.",
      "Hens know exactly who goes first. That's where the words 'pecking order' come from."] },

  'broiler-chicken': { size: ['height', 30, 42], weight: [2000, 4500], family: 'Pheasants and junglefowl (Phasianidae)', status: 'DO',
    life: "Could live for years. On a farm: about 6 weeks", food: "Seeds, grass, insects and worms",
    spot: "Sitting down a lot: its body was bred to grow faster than its legs.",
    facts: ["They grow about four times as fast as chickens did in the 1950s.",
      "At six weeks, big as they are, they still peep like chicks."] },

  'domestic-turkey': { size: ['height', 60, 95], weight: [6000, 18000], family: 'Pheasants and junglefowl (Phasianidae)', status: 'DO',
    life: "Could live up to 10 years. On a farm: 3 to 5 months", food: "Seeds, grass, nuts and insects",
    spot: "Say hello out loud, and the whole group gobbles back.",
    facts: ["Wild turkeys sleep up in trees. Farm turkeys have become too heavy to fly.",
      "The dangling bit over its beak is called a snood."] },

  'domestic-duck': { size: ['length', 50, 65], weight: [2500, 4500], family: 'Ducks, geese and swans (Anatidae)', status: 'DO',
    life: "Could live 10 years or more. On a farm: about 7 weeks", food: "Grass, seeds, snails and insects",
    spot: "In the pond, of course. Look for the one that's having a bath.",
    facts: ["Nearly all farm ducks descend from the wild mallard.",
      "Ducks that have never seen a pond know right away how to bathe in one."] },

  'pig': { size: ['shoulder', 60, 95], weight: [90000, 250000], family: 'Pigs (Suidae)', status: 'DO',
    life: "Could live 15 to 20 years. On a farm: about 6 months", food: "Roots, grass, fruit and nuts",
    spot: "Follow the freshly dug earth: a pig explores the world with its snout.",
    facts: ["Pigs are clean. With enough room, they keep their toilet far from their bed.",
      "They can hardly sweat, so on a hot day mud keeps them cool, and it's sunscreen too."] },

  'dairy-cow': { size: ['shoulder', 135, 155], weight: [550000, 750000], family: 'Cattle, goats and sheep (Bovidae)', status: 'DO',
    life: "Could live about 20 years. On a farm: 5 or 6", food: "Grass and herbs, chewed twice",
    spot: "Lying in the grass and chewing with half-closed eyes: that's a happy cow.",
    facts: ["Cows jump for joy when they go out into the meadow in spring.",
      "A calf knows its mother's voice. On most dairy farms they are parted within days."] },

  'sheep': { size: ['shoulder', 60, 85], weight: [45000, 100000], family: 'Cattle, goats and sheep (Bovidae)', status: 'DO',
    life: "Could live 10 to 12 years. Lambs on a farm: often less than one", food: "Grass, clover and herbs",
    spot: "Sit down in the field and wait. The bravest one comes to look at you.",
    facts: ["A lamb picks out its mother's call from a whole flock.",
      "Sheep that don't feel well can choose plants that make them better."] },

  'goat': { size: ['shoulder', 55, 85], weight: [35000, 90000], family: 'Cattle, goats and sheep (Bovidae)', status: 'DO',
    life: "Could live 15 to 18 years. On a farm: only a few", food: "Leaves, twigs, herbs and bark",
    spot: "Look up: on a tree stump, a roof or the back of a friend.",
    facts: ["Goats ask people for help: they look at the box they can't open, then at you.",
      "A kid stands on its own legs within an hour or so of being born."] },

  'domestic-rabbit': { size: ['body', 30, 50], weight: [1500, 5000], family: 'Rabbits and hares (Leporidae)', status: 'DO',
    life: "Could live 8 to 12 years. On a farm: about 3 months", food: "Hay, grass and leaves",
    spot: "Look for two that lie side by side: rabbits hate to be alone.",
    facts: ["Its teeth never stop growing, so it chews hay all day.",
      "Rabbits wash each other's ears and forehead. That's how they say they are friends."] },

  'farmed-mink': { size: ['body', 31, 45], weight: [700, 3000], family: 'Weasels, badgers and otters (Mustelidae)', status: 'LC',
    life: "Could live up to 10 years. On a fur farm: 6 to 8 months", food: "Fish, crabs, frogs and mice",
    spot: "In the water, or just out of it: a mink is never far from a swim.",
    facts: ["In the wild, one mink has a few kilometres of river. On a farm, a cage smaller than a square metre.",
      "More and more countries have closed their fur farms for good."] },

  'farmed-carp': { size: ['length', 40, 80], weight: [2000, 12000], family: 'Carps and barbs (Cyprinidae)', status: 'DO',
    life: "Could live 20 years or more. On a farm: about 3", food: "Worms, insect larvae, snails and plants",
    spot: "Watch for bubbles: a carp is rooting through the mud.",
    facts: ["A carp that was hooked once can stay away from hooks for a year.",
      "It has a second set of teeth, in its throat, to crack snails."] },
};

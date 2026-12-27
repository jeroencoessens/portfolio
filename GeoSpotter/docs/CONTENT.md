# GeoSpotter: everything that's in it

**Don't edit this page:** `python3 GeoSpotter/tools/check.py --save` writes it from the game's own data (`js/config/`, `js/data/`), which both the
web and the app use. Every species with its picture and everything it tells: `tools/species.html` (open it from a local server or the website), or its
entry in `js/data/wildlife/species/`. What the game *does* with it all is in [FEATURES.md](FEATURES.md); what to add first is in [PROJECT.md](PROJECT.md).

## In numbers

- **739 species** (catalogue version 5): 728 wild ones and 11 farm animals, in 127 shapes. 697 have a coat of their own colours.
- **4368 photos to take:** every wild species in 6 looks (classic, golden, dusky, ember, frost, shiny).
- **By rarity:** 296 common, 227 uncommon, 119 rare, 97 very rare.
- **By part of the world:** North America 169 · Central & South America 158 · Africa south of the Sahara 130 · South & Southeast Asia 156 · Australia & the Pacific 133 · Europe & North Asia 303. 9 of them live everywhere.
- **By biome:** 312 forest, 331 park, 259 meadow, 142 wetland, 99 water, 116 beach, 176 farmland, 119 mountain, 274 urban. **By time:** 618 day, 339 twilight, 307 night. **More of them in** rain 25, sun 38, snow 0.
- **What the pages tell:** two or three facts, the size, the family and how to find it for all 739; what it eats for 739, how long it lives for 728, how it's doing for 601, its weight for 512.
- **21 kinds of places:** 8 stops, 3 real places that harm animals, 10 symbolic scenes. **7 items.**

## Species by group

| Group | Common | Uncommon | Rare | Very rare | In all |
|---|---|---|---|---|---|
| Birds | 127 | 77 | 39 | 23 | 266 |
| Mammals | 26 | 50 | 36 | 50 | 162 |
| Insects | 20 | 16 | 8 | 7 | 51 |
| Spiders | 1 | 2 | 1 | 1 | 5 |
| Snails & shells | 3 | – | 1 | – | 4 |
| Amphibians | 8 | 5 | 4 | 1 | 18 |
| Reptiles | 14 | 13 | 16 | 9 | 52 |
| Fish | 2 | 7 | – | – | 9 |
| Crabs & starfish | 2 | 5 | – | 1 | 8 |
| Farm animals | 6 | 5 | – | – | 11 |
| Plants | 34 | 24 | 9 | 4 | 71 |
| Trees | 47 | 17 | 3 | – | 67 |
| Fungi | 6 | 6 | 2 | 1 | 15 |

## What lives where

How many species you can meet at a place in each region (the one the map of regions starts from, `at` in `js/data/world/regions.js`), and where species are
missing. *Of its own*: they count for this region there, not for the country, the continent or the world around it.

| Region | Ring | Of its own | To meet there | Of those, animals | Rare visitors | Summer, day | Winter, day | Winter, night | Pairs |
|---|---|---|---|---|---|---|---|---|---|
| Lapland | 1 | 36 | 171 | 116 | 5 | 139 | 63 | 47 | 23 |
| The Arctic | 1 | 29 | 112 | 67 | 1 | 92 | 53 | 40 | 6 |
| The polar ice | 1 | 3 | 43 | 28 | 1 | 40 | 20 | 14 | 4 |
| The North Sea lowlands | 1 | 48 | 183 | 123 | 17 | 142 | 97 | 51 | 22 |
| The Mediterranean | 1 | 48 | 174 | 113 | 6 | 140 | 97 | 49 | 17 |
| The Alps & the Pyrenees | 1 | 31 | 182 | 123 | 8 | 142 | 94 | 51 | 24 |
| The Sahara & Arabia | 1 | 9 | 102 | 74 | 4 | 83 | 68 | 29 | 5 |
| The Himalaya & Tibet | 1 | 18 | 144 | 108 | 2 | 109 | 104 | 51 | 7 |
| The mountains of Sichuan | 1 | 3 | 106 | 75 | 4 | 84 | 64 | 31 | 5 |
| Canada's north woods | 1 | 34 | 141 | 92 | 12 | 106 | 60 | 44 | 10 |
| Florida & the Gulf coast | 1 | 74 | 155 | 92 | 3 | 118 | 94 | 65 | 5 |
| The Great Plains | 1 | 28 | 128 | 84 | 6 | 97 | 66 | 45 | 13 |
| The Rocky Mountains | 1 | 28 | 113 | 71 | 5 | 88 | 58 | 43 | 8 |
| The desert Southwest | 1 | 24 | 112 | 65 | 6 | 90 | 63 | 43 | 7 |
| The Pacific coast | 1 | 42 | 130 | 72 | 8 | 104 | 75 | 53 | 6 |
| The Galápagos | 1 | 25 | 36 | 25 | 1 | 33 | 27 | 11 | 3 |
| Patagonia | 1 | 25 | 110 | 67 | 4 | 90 | 68 | 41 | 5 |
| The Congo rainforest | 1 | 19 | 101 | 71 | 3 | 81 | 77 | 40 | 4 |
| The Cape | 1 | 35 | 126 | 86 | 4 | 110 | 91 | 47 | 10 |
| Borneo & Sumatra | 1 | 27 | 103 | 71 | 3 | 82 | 77 | 40 | 5 |
| The Komodo islands | 1 | 9 | 84 | 56 | 4 | 71 | 63 | 34 | 3 |
| Australia’s tropical north | 1 | 53 | 159 | 97 | 2 | 131 | 106 | 64 | 9 |
| The outback | 1 | 22 | 87 | 60 | 2 | 68 | 55 | 29 | 3 |
| Tasmania | 1 | 94 | 100 | 60 | 6 | 80 | 65 | 39 | 6 |
| The Nordic countries | 2 | 70 | 156 | 102 | 9 | 124 | 79 | 44 | 21 |
| Iceland & the Faroes | 2 | 61 | 60 | 33 | 11 | 54 | 34 | 17 | 5 |
| Britain & Ireland | 2 | 96 | 176 | 110 | 17 | 140 | 103 | 52 | 22 |
| France & the Low Countries | 2 | 92 | 176 | 116 | 13 | 137 | 92 | 51 | 22 |
| Central Europe | 2 | 81 | 167 | 113 | 11 | 128 | 85 | 49 | 21 |
| Eastern Europe | 2 | 56 | 152 | 104 | 1 | 117 | 68 | 42 | 19 |
| Spain & Portugal | 2 | 73 | 164 | 109 | 6 | 130 | 90 | 46 | 16 |
| Italy & the Balkans | 2 | 52 | 144 | 96 | 4 | 114 | 72 | 43 | 13 |
| Northwest Africa | 2 | 42 | 100 | 72 | 1 | 78 | 63 | 27 | 6 |
| The Canaries, Madeira & the Azores | 2 | 58 | 68 | 42 | 2 | 62 | 43 | 21 | 1 |
| Egypt & the Middle East | 2 | 42 | 99 | 71 | 4 | 81 | 66 | 28 | 5 |
| Siberia & Central Asia | 2 | 115 | 123 | 93 | 2 | 99 | 40 | 27 | 11 |
| Japan | 2 | 55 | 108 | 80 | 8 | 82 | 63 | 28 | 8 |
| China & Korea | 2 | 50 | 103 | 72 | 4 | 82 | 62 | 30 | 4 |
| Eastern North America | 2 | 58 | 129 | 82 | 13 | 97 | 69 | 41 | 7 |
| Western North America | 2 | 11 | 92 | 51 | 5 | 72 | 47 | 36 | 4 |
| Mexico & Central America | 2 | 85 | 111 | 79 | 3 | 86 | 77 | 46 | 3 |
| The Caribbean | 2 | 76 | 86 | 56 | 2 | 68 | 63 | 38 | 1 |
| The Andes | 2 | 83 | 112 | 66 | 4 | 92 | 79 | 48 | 3 |
| The Amazon | 2 | 55 | 86 | 61 | 1 | 67 | 58 | 38 | 2 |
| Eastern Brazil | 2 | 81 | 109 | 71 | 4 | 85 | 71 | 47 | 3 |
| Argentina, Chile & Uruguay | 2 | 75 | 104 | 63 | 4 | 85 | 65 | 40 | 5 |
| West & Central Africa | 2 | 39 | 97 | 68 | 3 | 78 | 73 | 39 | 3 |
| East Africa | 2 | 56 | 115 | 83 | 1 | 97 | 80 | 47 | 7 |
| Southern Africa | 2 | 62 | 118 | 81 | 2 | 102 | 84 | 44 | 9 |
| Madagascar | 2 | 61 | 71 | 45 | 2 | 56 | 47 | 33 | 3 |
| The islands of the Indian Ocean | 2 | 54 | 64 | 39 | 2 | 55 | 47 | 27 | 1 |
| India & its neighbours | 2 | 96 | 131 | 96 | 3 | 98 | 96 | 50 | 6 |
| Thailand, Vietnam & around | 2 | 68 | 103 | 74 | 4 | 82 | 75 | 38 | 4 |
| Malaysia, Indonesia & the Philippines | 2 | 65 | 101 | 69 | 3 | 80 | 75 | 40 | 5 |
| Eastern Australia | 2 | 126 | 142 | 86 | 2 | 114 | 92 | 58 | 8 |
| Western & central Australia | 2 | 68 | 84 | 57 | 2 | 66 | 54 | 28 | 1 |
| New Zealand | 2 | 98 | 109 | 63 | 7 | 91 | 72 | 42 | 5 |
| New Guinea | 2 | 44 | 59 | 41 | 3 | 49 | 41 | 23 | 1 |
| Hawaii | 2 | 61 | 73 | 43 | 5 | 62 | 53 | 32 | 2 |
| Fiji & the South Seas | 2 | 37 | 50 | 27 | 4 | 40 | 35 | 25 | 1 |

## Types

| Role | Species | What it does | It helps |
|---|---|---|---|
| Bee café | 64 | Feeds bees, butterflies and other insects with its flowers. | pollinator |
| Feeder | 81 | Feeds others: with berries, nuts and leaves, or below the ground. | nibbler, seed carrier, bug catcher |
| Pollinator | 41 | Takes pollen from flower to flower, so they can make seeds. | bee café, feeder |
| Seed carrier | 99 | Eats fruit or hides nuts, and so plants new ones far away. | feeder |
| Nibbler | 107 | Eats leaves, grass or seeds, so no plant takes over. | bee café, hunter |
| Bug catcher | 120 | Keeps insects and other small animals in balance. | feeder, bee café |
| Hunter | 114 | Keeps other animals in balance, so none of them takes over. | feeder |
| Recycler | 71 | Clears up what is left behind, and turns it into new soil. | feeder, bee café |
| Home maker | 31 | Makes a place where others can live: a hole, a burrow, a dune, a hiding place. | bug catcher, hunter |
| Free | 11 | Owes nobody anything. Here it just gets to live. | – |

| Approach | Species | On the camera | Before the shot | With the photo |
|---|---|---|---|---|
| Wary | 222 | Long lens | Stay back: let the lens come closer, not you. | A long lens let you keep your distance. |
| Quick | 84 | Fast shutter | It never sits still. A fast shutter freezes it. | A fast shutter froze it as it moved. |
| Tiny | 50 | Macro | Get down low and come close: this one lets you. | A small opening keeps more of something tiny sharp. |
| Nocturnal | 74 | Night | No flash: it dazzles them. Hold still and let the light in. | No flash: a wide opening and a slow shutter let the light in. |
| Easy-going | 212 | Portrait | Kneel to its eye level and wait for a moment. | A wide opening blurs what is behind it. |
| Scenic | 97 | Landscape | Step back and show where it lives. | A wide lens shows where it lives. |

## Pairs

| What it is | Pairs | Which |
|---|---|---|
| Good for both: They help each other: both are better off together. | 18 | The acorn planter (Eurasian jay & English oak) · The humming tree (Western honey bee & Small-leaved lime) · A tongue like a straw (Hummingbird hawk-moth & Lavender) · The berry express (Bohemian waxwing & Rowan) · The last berries (Common blackbird & Ivy) · Friends under the ground (Fly agaric & Silver birch) · The long-tailed guest (Cape sugarbird & King protea) · Two pairs of eyes (Chital & Northern plains gray langur) · The fig gardener (Great hornbill & Banyan) · The tree’s own guards (Asian weaver ant & Mango tree) · Flowers in the cold (Warbling white-eye & Japanese camellia) · Red on red (ʻIʻiwi & ʻŌhiʻa lehua) · The orange forehead (Tūī & New Zealand flax) · A candle of nectar (New Holland honeyeater & Coast banksia) · One brush to another (Rainbow lorikeet & Crimson bottlebrush) · The short grass club (American bison & Black-tailed prairie dog) · The living statue (Galápagos giant tortoise & Medium ground finch) · Open at night (Straw-coloured fruit bat & Baobab) |
| Can’t do without: One of them can’t live without the other. Look after one, and you look after both. | 9 | The stinging nursery (Peacock butterfly & Stinging nettle) · Milkweed, nothing else (Monarch butterfly & Common milkweed) · Dinner under the snow (Reindeer & Reindeer lichen) · A wood full of berries (Western capercaillie & Bilberry) · A lemming year (Snowy owl & Norway lemming) · One thing on the menu (Iberian lynx & European rabbit) · Up and down together (Canada lynx & Snowshoe hare) · Both need the ice (Polar bear & Ringed seal) · A picky eater (Koala & River red gum) |
| A home: One of them makes the place where the other can live. | 14 | Second-hand home (Great spotted woodpecker & Common starling) · The flat downstairs (White stork & House sparrow) · The pond builder (Eurasian beaver & Common frog) · Room for a giant (American beaver & Moose) · A duck in a rabbit hole (Common shelduck & European rabbit) · Only on birches (Birch polypore & Silver birch) · The carpenter’s tenant (Siberian flying squirrel & Great spotted woodpecker) · A nest in the reeds (Red-crowned crane & Common reed) · The owl downstairs (Burrowing owl & Black-tailed prairie dog) · The digger’s guests (Groundhog & Eastern cottontail) · A nest with spines (Great horned owl & Saguaro) · The tallest tree (Harpy eagle & Kapok tree) · Green on green (Gold dust day gecko & Traveller's palm) · Last year’s oven (Rufous hornero & Saffron finch) |
| In balance: Hunter and hunted keep each other sharp, and everything around them in balance. | 12 | On their toes (Eurasian lynx & Roe deer) · The whistle (Golden eagle & Alpine marmot) · The light in the grass (Glow-worm & Garden snail) · The blue arrow (Common kingfisher & Three-spined stickleback) · Up in the trees (Fossa & Ring-tailed lemur) · Sharp ears, strong legs (Grey wolf & Elk) · Quick against quick (Greater roadrunner & Western diamondback rattlesnake) · Into the water (Jaguar & Capybara) · The keeper of the grass (Dingo & Red kangaroo) · The lookout (Puma & Guanaco) · Day against night (Great horned owl & American crow) · The tongue and the thorn (Giraffe & Umbrella thorn) |
| Tags along: One of them gets by on what the other does, and the other hardly notices. | 14 | The digger’s friend (European robin & Wild boar) · The wolf’s birds (Common raven & Grey wolf) · Nothing goes to waste (Bearded vulture & Griffon vulture) · The white shadow (Arctic fox & Polar bear) · Follow the big feet (Western cattle egret & African buffalo) · Somebody else’s egg (Asian koel & House crow) · The passenger (Willie wagtail & Red kangaroo) · The gull on its head (Laughing gull & Brown pelican) · The pirate of the sky (Magnificent frigatebird & Blue-footed booby) · The puma’s guests (Andean condor & Puma) · The fly catcher (Galápagos lava lizard & Marine iguana) · The clean-up crew (African dung beetle & African savanna elephant) · The night gardener (Pacific flying fox & Breadfruit tree) · Lunch under a parasol (Dorcas gazelle & Umbrella thorn) |
| Not what it seems: They look like family and aren’t, or they are and you’d never think so. | 15 | Not a swallow (Common swift & Barn swallow) · Red or white? (Common moorhen & Eurasian coot) · Jump or walk? (Common frog & Common toad) · Above or below? (European hare & European rabbit) · Cousins, really (Peregrine falcon & Rose-ringed parakeet) · The smallest cousin (African savanna elephant & Rock hyrax) · Roses or dots? (Leopard & Cheetah) · Two pandas (Giant panda & Red panda) · The flower that isn’t (Orchid mantis & Moth orchid) · No bear at all (Koala & Common wombat) · Milk and eggs (Platypus & Short-beaked echidna) · Look for the ears (Harbour seal & California sea lion) · The hiss in the hole (Burrowing owl & Western diamondback rattlesnake) · Both are lemurs (Aye-aye & Ring-tailed lemur) · Back from long ago (Ginkgo & Dawn redwood) |

A pair pays 250 / 400 / 600 / 1000 XP (by the rarest of the two) and 1000 pollen, 1 lost roll, once.

## Looks, sizes and shots

- **Looks:** Classic (1 in 2), Golden (1 in 5), Dusky (1 in 5), Ember (1 in 20), Frost (1 in 20), and a shiny only you can see (1 in 256).
- **Sizes:** Tiny, Small, Average, Large, Giant, seeded per encounter, between the smallest and the largest a grown one gets.
- **Shots:** Good shot (5 XP), Great shot (20 XP), Perfect shot (50 XP). **Bonuses:** At ease (30 XP), Moment (25 XP), Close-up (15 XP), Good light (15 XP), Circle (20 XP), On the beat (15 XP).
- **A photo pays** 10 / 20 / 40 / 80 XP by rarity, 2 × that for a new species, and 25 / 50 / 100 / 200 pollen, more for a better shot and 2.5 × that for a plant.

## Places

**Stops:** visit one, then it rests for 10 minutes.

| Place | What you do | XP | You get | Reach | Who waits there |
|---|---|---|---|---|---|
| Sanctuary (`sanctuary`) | Visit | 40 | 3–5 film 200, 0–2 film 800, 0–1 film 3200, 2–3 meals, 40–80 pollen | 100 m | one a day: any animal of the region that can be cared for |
| Vegan (`vegan`) | Visit | 20 | 2–4 meals, 1–2 film 200 | 100 m | – |
| Forest (`forest`) | Visit | 25 | 1–3 film 200, 0–1 film 800, 20–60 pollen | 100 m | – |
| Park & garden (`green`) | Visit | 20 | 1–3 film 200, 0–1 film 800, 20–60 pollen | 100 m | – |
| Water (`water`) | Visit | 20 | 1–3 film 200, 20–60 pollen | 100 m | – |
| Wild place (`wild`) | Visit | 30 | 3–5 film 200, 0–2 film 800, 0–1 film 3200, 20–60 pollen | 100 m | – |
| Drinking water (`fountain`) | Visit | 5 | 1–2 film 200 | 100 m | – |
| Film box (`box`) | Visit | 10 | 1–3 film 200, 0–1 meals | 100 m | – |

**Real places that harm animals:** once each.

| Place | What you do | XP | You get | Reach | Who waits there |
|---|---|---|---|---|---|
| Captivity (`captivity`) | Liberate | 50 | 1–2 meals, once a day 1 lost roll | 100 m | any animal of the region that can be cared for |
| Exploitation (`exploitation`) | Bear witness | 30 | 1–2 film 200 | 100 m | – |
| Factory farm (`farm`) | Liberate | 60 | 1–2 meals | 250 m | an animal of that kind of farm (below) |

**Symbolic scenes:** one in every block of 500 m, a new one every 3 hours. They stand for places like that everywhere, never for anything at that spot.

| Place | What you do | XP | You get | Reach | Who waits there |
|---|---|---|---|---|---|
| Wire snare (`snare`) | Rescue | 30 | 1–2 meals | 100 m | wild: `fox` `wolf` `cat` `lynx` `leopard` `lion` `tiger` `bear` `badger` `raccoon` `skunk` `hedgehog` `armadillo` `anteater` `meerkat` `rabbit` `rodent` `kangaroo` `deer` `stag` `moose` `antelope` `goat` `llama` `boar` `bison` `horse` `zebra` `giraffe` `elephant` `rhino` `monkey` `ape` |
| Bird trap (`birdtrap`) | Rescue | 30 | 1–2 meals | 100 m | wild: `songbird` `cardinal` `crow` `swallow` `kingfisher` `parrot` `cockatoo` `toucan` `hen` `peafowl` `hummingbird` |
| Ghost net (`ghostnet`) | Rescue | 30 | 1–2 meals | 100 m | wild: `otter` `beaver` `platypus` `seal` `dolphin` `fox` `wolf` `cat` `tiger` `raccoon` `reptile` `turtle` `crocodile` `waterbird` `duck` `heron` `wader` `rail` `gull` `penguin` `puffin` `cormorant` `pelican` `flamingo` |
| Closed shed (`shed`) | Rescue | 30 | 1–2 meals | 100 m | Broiler chicken, Dairy cow, Domestic duck, Domestic turkey, Laying hen, Pig |
| Livestock truck (`truck`) | Rescue | 30 | 1–2 meals | 100 m | Broiler chicken, Dairy cow, Goat, Laying hen, Pig, Sheep |
| Pet trade (`pettrade`) | Rescue | 30 | 1–2 meals | 100 m | Domestic rabbit, wild: `reptile` `turtle` `snake` `chameleon` `monkey` `sloth` `songbird` `cardinal` `crow` `swallow` `kingfisher` `parrot` `cockatoo` `toucan` `hen` `peafowl` `hummingbird` |
| Fast food (`fastfood`) | Rescue | 30 | 1–2 meals | 100 m | Broiler chicken, Dairy cow, Pig |
| Fish counter (`fishcounter`) | Rescue | 30 | 1–2 meals | 100 m | Common carp |
| Fur and leather (`fur`) | Rescue | 30 | 1–2 meals | 100 m | Dairy cow, Domestic rabbit, American mink, Sheep |
| Animal testing (`lab`) | Rescue | 30 | 1–2 meals | 100 m | Domestic rabbit |

| Land | Biomes | Which scenes, by weight |
|---|---|---|
| wild | forest, mountain | Wire snare ×3, Bird trap ×2 |
| green | park, meadow | Bird trap ×3, Wire snare ×1, Livestock truck ×1 |
| farm | farmland | Closed shed ×3, Livestock truck ×2, Wire snare ×1 |
| shore | wetland, beach | Ghost net ×4, Bird trap ×1 |
| town | town | Livestock truck ×3, Fast food ×3, Pet trade ×2, Fish counter ×2, Fur and leather ×2, Animal testing ×1 |

**Factory farms:** Egg farm (Laying hen) · Chicken farm (Broiler chicken) · Poultry farm (Broiler chicken, Domestic duck, Domestic turkey, Laying hen) · Pig farm (Pig) · Cattle farm (Dairy cow) · Livestock farm (Broiler chicken, Dairy cow, Laying hen, Pig).

## Items

| Item | At the start | At most | From level | In the shop | One that doesn’t fit | What for | Where from |
|---|---|---|---|---|---|---|---|
| Film 200 | 15 | 60 | 1 | 5 for 200 pollen | 10 pollen | One for each photo. The finest grain, so it pays the most: for daylight and a green ring. | From every stop, signposts, new levels, your buddy and the shop. |
| Film 800 | 0 | 40 | 3 | 5 for 400 pollen | 20 pollen | Fast: makes every ring greener. | From signposts, parks and forests, 25 km in a week, and the shop. |
| Film 3200 | 0 | 30 | 6 | – | 40 pollen | The fastest: for the shy, the rare and the dark. | From wild places, sanctuaries, and 50 km in a week. |
| Scents | 0 | 30 | 1 | – | 10 pollen | Tap the leaf while you photograph an animal: it smells the place, not you, and calms down. | From a great photo of a plant: it leaves its smell on you. |
| Meals | 0 | 30 | 1 | 1 for 150 pollen | 30 pollen | For the animals in your care: as good as walking 1 km for them. | From places where you free an animal, film boxes, sanctuaries, vegan places and the shop. |
| Lost rolls | 1 | 99 | 1 | – | – | Five photos from far away. | From every fifth signpost, weekly goals, every second level, pairs, and the first captive place you open each day. |
| Pollen | 0 | 999999 | 1 | – | – | Swap it for film and meals here, or save up for a wild corner: the flower on the map. | It sticks to you with every photo, most of all of a plant, and in every green place. What doesn’t fit in your bag becomes pollen too. |

## Rewards for walking and caring

| What | How | What you get |
|---|---|---|
| Level up | 100 · L · (L − 1) XP | 10 film 200; every 2 levels 1 lost roll |
| Clearing an area | photograph everything within 50 m of a nature stop you visited | 100 XP, 3–5 film 200, 1–2 film 800, 0–1 film 3200, 150–250 pollen; 3–5 animals come out for 30 minutes |
| A wild corner | 1000 pollen, at the flower on the map | 46 flowers open around you; for 30 minutes 8 animals come to them, one every 3 minutes. First who you look out for: 1 / 0.8 / 0.5 / 0.2 by rarity, as much again after each time it didn’t come |
| Signposts | every km, 15 a day at most, in turns | 3 film 200 → 1 film 800 → 3 film 200 → 1 film 800 → 1 lost roll |
| Weekly goal 5 km | from Monday to Sunday | 10 film 200, 1 lost roll |
| Weekly goal 25 km | from Monday to Sunday | 8 film 800, 1 lost roll |
| Weekly goal 50 km | from Monday to Sunday | 5 film 3200, 2 lost rolls |
| Distance badges | in your whole life | 10 km, 50 km, 100 km, 500 km, 1000 km |
| Biome badges | 100 km in one biome | Forest, Park, Meadow, Wetland, Water, Beach, Farmland, Mountain, Town |
| Buddy: a heart | every 1000 / 2000 / 3000 / 5000 m by rarity, twice as fast in its favourite biome | 5 hearts: Brings a gift every 2 km · 15 hearts: Senses its kind, and its other half, within 160 m · 40 hearts: Its kind stays calmer: a greener ring · 100 hearts: Best friends: every animal stays calmer |
| Buddy: a gift | every 2 km | 1–2 film 200, 100–200 pollen |
| Care | 6 animals at a time; they recover in 2000 / 5000 / 10000 / 10000 m by rarity | 100 / 250 / 500 / 500 XP and 100 / 200 / 400 / 600 pollen by rarity |
| Care: a meal | for one of them | 1000 m less to go |

## Lost rolls of film

| Where it was lost | Species on them | Of those, not in Europe | On the pouch |
|---|---|---|---|
| South & Southeast Asia | 147 | 114 | Bengal tiger |
| Central & South America | 149 | 134 | Toco toucan |
| After dark | 121 | 98 | Tawny owl |
| Sub-Saharan Africa | 121 | 104 | African savanna elephant |
| Australia & the Pacific | 124 | 115 | Sulphur-crested cockatoo |
| North America | 160 | 128 | Raccoon |
| Europe & North Asia | 294 | 137 | Red fox |

| Finish | For | What it is |
|---|---|---|
| Colour film | common | Three layers of dye on a clear strip. Light shines through, and there’s your photo. |
| Slide | uncommon | A positive you hold up to the light: it glows. People showed them on the living-room wall. |
| Autochrome | rare | Colour photos from 1907, made with potatoes: millions of grains of starch, dyed orange, green and violet. |
| Silver mirror | very rare | The first photos (1839) were silver mirrors. Tilt one, and the picture turns from positive to negative. |
| Spectrum | every shiny | In 1891 light itself made the colours: no dye, only layers thinner than a soap film. A butterfly’s wing does the same. |

One better for 1 in 5 frames, and for good for a species you once took a Perfect shot of. 5 frames on a roll, 1 in 40 a shiny. You find them: they can't be bought.

## Shapes, and how many species wear each

One shape per kind of animal, drawn by both apps from `js/data/models/models.js` (`tools/models.html` shows them). The app has models of its own for some
species (its ASSETS.md).

`songbird` 71 · `cardinal` 15 · `crow` 15 · `swallow` 4 · `kingfisher` 7 · `parrot` 10 · `cockatoo` 3 · `toucan` 4 · `waterbird` 10 · `duck` 7 · `heron` 22 · `wader` 14 · `rail` 3 · `gull` 10 · `penguin` 6 · `owl` 9 · `raptor` 23 · `hen` 7 · `turkey` 5 · `hummingbird` 10 · `ostrich` 4 · `flamingo` 2 · `pelican` 3 · `cormorant` 1 · `kiwi` 1 · `peafowl` 3 · `puffin` 1 · `rodent` 7 · `squirrel` 8 · `rabbit` 7 · `deer` 2 · `fox` 3 · `wolf` 7 · `cat` 2 · `tiger` 1 · `ape` 3 · `kangaroo` 6 · `horse` 1 · `badger` 3 · `raccoon` 4 · `hedgehog` 3 · `otter` 6 · `seal` 10 · `bat` 6 · `goat` 4 · `pig` 1 · `cow` 1 · `sheep` 1 · `leopard` 5 · `lion` 1 · `lynx` 4 · `bear` 7 · `monkey` 16 · `stag` 6 · `moose` 1 · `antelope` 7 · `boar` 3 · `beaver` 3 · `meerkat` 2 · `armadillo` 3 · `elephant` 2 · `giraffe` 1 · `zebra` 1 · `rhino` 2 · `hippo` 1 · `bison` 4 · `koala` 1 · `sloth` 1 · `platypus` 1 · `llama` 2 · `skunk` 1 · `anteater` 1 · `mouse` 3 · `dolphin` 3 · `butterfly` 22 · `ladybird` 2 · `bee` 2 · `dragonfly` 3 · `ant` 3 · `glowworm` 3 · `spider` 5 · `snail` 2 · `frog` 15 · `reptile` 31 · `turtle` 8 · `fish` 10 · `shell` 2 · `snake` 9 · `crocodile` 5 · `crab` 6 · `starfish` 2 · `beetle` 7 · `cricket` 3 · `cicada` 4 · `mantis` 2 · `chameleon` 2 · `flower` 9 · `poppy` 8 · `dandelion` 1 · `heather` 2 · `waterlily` 4 · `bellflower` 3 · `tree` 38 · `baobab` 3 · `conifer` 8 · `palm` 8 · `shrub` 6 · `berry` 6 · `fern` 2 · `nettle` 1 · `ivy` 1 · `bracket` 6 · `inkcap` 1 · `puffball` 1 · `mushroom` 4 · `grass` 4 · `lichen` 4 · `cactus` 3 · `clover` 3 · `acacia` 5 · `yucca` 3 · `bamboo` 2 · `agave` 5 · `orchid` 5 · `thistle` 3 · `foxglove` 3 · `cattail` 1

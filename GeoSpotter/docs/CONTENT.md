# GeoSpotter: everything that's in it

**Don't edit this page:** `python3 GeoSpotter/tools/check.py --save` writes it from the game's own data (`js/config.js`, `js/data/`), which both the
web and the app use. What the game *does* with it all is in [FEATURES.md](FEATURES.md); where content is missing, and what to add first, is in
[PROJECT.md](PROJECT.md).

## In numbers

- **159 species** (catalogue version 4): 148 wild ones and 11 farm animals, in 77 shapes. 117 have a coat of their own colours.
- **888 photos to take:** every wild species in 6 looks (classic, golden, dusky, ember, frost, shiny).
- **By rarity:** 80 common, 60 uncommon, 15 rare, 4 very rare.
- **By part of the world:** Europe, North Africa & North Asia 106 · North America 35 · Central & South America 14 · Sub-Saharan Africa 17 · South & Southeast Asia 20 · Australia, New Guinea & the Pacific 15. 6 of them live everywhere; 42 never in or around Europe.
- **By biome:** 76 forest, 100 park, 66 meadow, 33 wetland, 34 water, 17 beach, 53 farmland, 18 mountain, 67 urban. **By time:** 141 day, 98 twilight, 82 night. **More of them in** rain 5, sun 5, snow 0.
- **What the pages tell:** three facts, the size, the family and how to find it for all 159; what it eats for 159, how long it lives for 149, how it's doing for 125, its weight for 94.
- **20 kinds of places:** 7 stops, 3 real places that harm animals, 10 symbolic scenes. **6 items.**

## Where species are missing

How many species you can meet, and how many of those are animals (in brackets), per part of the world and moment.

| Part of the world | spring, day | spring, night | summer, day | summer, night | autumn, day | autumn, night | winter, day | winter, night |
|---|---|---|---|---|---|---|---|---|
| Europe, North Africa & North Asia | 82 (52) | 45 (15) | 87 (54) | 51 (18) | 82 (51) | 47 (16) | 61 (37) | 32 (8) |
| North America | 27 (18) | 12 (3) | 30 (19) | 16 (5) | 32 (19) | 18 (5) | 21 (14) | 10 (3) |
| Central & South America | 14 (9) | 6 (1) | 14 (9) | 6 (1) | 14 (9) | 6 (1) | 13 (9) | 5 (1) |
| Sub-Saharan Africa | 16 (11) | 6 (1) | 16 (11) | 6 (1) | 16 (11) | 6 (1) | 15 (11) | 5 (1) |
| South & Southeast Asia | 18 (12) | 9 (3) | 18 (12) | 9 (3) | 18 (12) | 9 (3) | 17 (12) | 8 (3) |
| Australia, New Guinea & the Pacific | 13 (7) | 8 (2) | 12 (7) | 7 (2) | 12 (7) | 7 (2) | 12 (7) | 7 (2) |

## Types

| Role | Species | What it does | It helps |
|---|---|---|---|
| Bee café | 16 | Feeds bees, butterflies and other insects with its flowers. | pollinator |
| Feeder | 15 | Feeds others: with berries, nuts and leaves, or below the ground. | nibbler, seed carrier, bug catcher |
| Pollinator | 9 | Takes pollen from flower to flower, so they can make seeds. | bee café, feeder |
| Seed carrier | 9 | Eats fruit or hides nuts, and so plants new ones far away. | feeder |
| Nibbler | 24 | Eats leaves, grass or seeds, so no plant takes over. | bee café, hunter |
| Bug catcher | 27 | Keeps insects and other small animals in balance. | feeder, bee café |
| Hunter | 19 | Keeps other animals in balance, so none of them takes over. | feeder |
| Recycler | 15 | Clears up what is left behind, and turns it into new soil. | feeder, bee café |
| Home maker | 14 | Makes a place where others can live: a hole, a burrow, a dune, a hiding place. | bug catcher, hunter |
| Free | 11 | Owes nobody anything. Here it just gets to live. | – |

| Approach | Species | On the camera | Before the shot | With the photo |
|---|---|---|---|---|
| Wary | 27 | Long lens | Stay back: let the lens come closer, not you. | A long lens let you keep your distance. |
| Quick | 23 | Fast shutter | It never sits still. A fast shutter freezes it. | A fast shutter froze it as it moved. |
| Tiny | 37 | Macro | Get down low and come close: this one lets you. | A small opening keeps more of something tiny sharp. |
| Nocturnal | 18 | Night | No flash: it dazzles them. Hold still and let the light in. | No flash: a wide opening and a slow shutter let the light in. |
| Easy-going | 29 | Portrait | Kneel to its eye level and wait for a moment. | A wide opening blurs what is behind it. |
| Scenic | 25 | Landscape | Step back and show where it lives. | A wide lens shows where it lives. |

## Species

### Birds (47)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| American robin | common | bug catcher | calm | nearctic | park, urban, forest, meadow | all year | day, twilight | `songbird` |
| Australasian swamphen | common | nibbler | calm | australasian | wetland, water, park, farmland | all year | day | `rail` |
| Barn swallow | common | bug catcher | quick | palearctic, nearctic | farmland, meadow, water, wetland | spring, summer, autumn | day | `swallow` |
| Black-headed gull | common | recycler | quick | palearctic | beach, water, urban, park, farmland | all year | day | `gull` |
| Blue tit | common | bug catcher | quick | palearctic | park, forest, urban | all year | day | `songbird` |
| Canada goose | common | nibbler | calm | nearctic, palearctic | water, park, wetland, farmland | all year | day | `waterbird` |
| Carrion crow | common | recycler | wary | palearctic | urban, farmland, park, meadow, beach | all year | day | `crow` |
| Common blackbird | common | seed carrier | calm | palearctic | park, forest, urban, farmland | all year | day, twilight | `songbird` |
| Common bulbul | common | seed carrier | quick | afrotropic | urban, park, farmland, forest | all year | day | `cardinal` |
| Common myna | common | bug catcher | calm | indomalayan | urban, park, farmland | all year | day | `songbird` |
| Common starling | common | bug catcher | quick | palearctic, nearctic | urban, park, farmland, meadow | all year | day, twilight | `songbird` |
| Common swift | common | bug catcher | quick | palearctic | urban, park, meadow, water | spring, summer | day, twilight | `swallow` |
| European goldfinch | common | nibbler | quick | palearctic | park, meadow, urban, farmland | all year | day | `songbird` |
| European robin | common | bug catcher | calm | palearctic | park, forest, urban | all year | day, twilight | `songbird` |
| Great kiskadee | common | bug catcher | quick | neotropic | park, urban, water, wetland | all year | day | `songbird` |
| Great tit | common | bug catcher | quick | palearctic | park, forest, urban | all year | day | `songbird` |
| Hadeda ibis | common | bug catcher | calm | afrotropic | urban, park, meadow, wetland | all year | day, twilight | `wader` |
| Herring gull | common | recycler | calm | palearctic | beach, urban | all year | day | `gull` |
| House sparrow | common | nibbler | calm | everywhere | urban, park, farmland | all year | day | `songbird` |
| Laughing kookaburra | common | hunter | calm | australasian | park, forest, urban, farmland | all year | day, twilight | `kingfisher` |
| Mallard | common | nibbler | calm | palearctic, nearctic | water, wetland, park, urban | all year | day | `duck` |
| Mute swan | common | nibbler | calm | palearctic | water, wetland, park | all year | day | `waterbird` |
| Northern cardinal | common | nibbler | quick | nearctic | park, urban, forest | all year | day, twilight | `cardinal` |
| Oriental magpie-robin | common | bug catcher | calm | indomalayan | urban, park, farmland, forest | all year | day, twilight | `songbird` |
| Rainbow lorikeet | common | pollinator | quick | australasian | urban, park, forest | all year | day | `parrot` |
| Red junglefowl | common | nibbler | wary | indomalayan | forest | all year | day, twilight | `hen` |
| Rock pigeon | common | nibbler | calm | everywhere | urban, park, farmland | all year | day | `songbird` |
| Rufous hornero | common | home maker | calm | neotropic | urban, park, farmland, meadow | all year | day | `songbird` |
| Sulphur-crested cockatoo | common | nibbler | calm | australasian | urban, park, forest, farmland | all year | day | `cockatoo` |
| Alpine chough | uncommon | bug catcher | calm | palearctic | mountain | all year | day | `crow` |
| Asian koel | uncommon | seed carrier | wary | indomalayan | urban, park, forest | all year | day, twilight | `songbird` |
| Common buzzard | uncommon | hunter | wary | palearctic | farmland, meadow, forest, mountain | all year | day | `raptor` |
| Common kestrel | uncommon | hunter | quick | palearctic | meadow, farmland, urban | all year | day | `raptor` |
| Common raven | uncommon | recycler | wary | palearctic, nearctic | mountain, forest, beach | all year | day | `crow` |
| Eurasian jay | uncommon | seed carrier | wary | palearctic | forest, park | all year | day | `songbird` |
| Eurasian oystercatcher | uncommon | hunter | wary | palearctic | beach, wetland | all year | day | `wader` |
| Great spotted woodpecker | uncommon | home maker | wary | palearctic | forest, park | all year | day | `songbird` |
| Grey heron | uncommon | hunter | wary | palearctic, afrotropic, indomalayan | water, wetland, park | all year | day, twilight | `heron` |
| Rose-ringed parakeet | uncommon | nibbler | quick | indomalayan, afrotropic, palearctic | urban, park, farmland | all year | day | `parrot` |
| Skylark | uncommon | nibbler | wary | palearctic | farmland, meadow | all year | day | `cardinal` |
| Spotted eagle-owl | uncommon | hunter | night | afrotropic | urban, park, meadow, farmland | all year | twilight, night | `owl` |
| Tawny owl | uncommon | hunter | night | palearctic | forest, park, urban | all year | twilight, night | `owl` |
| African fish eagle | rare | hunter | wary | afrotropic | water, wetland | all year | day | `raptor` |
| Barn owl | rare | hunter | night | palearctic | farmland, meadow | all year | twilight, night | `owl` |
| Common kingfisher | rare | hunter | quick | palearctic, indomalayan | water, wetland, park | all year | day | `kingfisher` |
| Little penguin | rare | hunter | night | australasian | beach, water | all year | twilight, night | `penguin` |
| Toco toucan | rare | seed carrier | wary | neotropic | forest, park | all year | day | `toucan` |

### Mammals (27)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| Common brushtail possum | common | nibbler | night | australasian | urban, park, forest | all year | twilight, night | `squirrel` |
| Common pipistrelle | common | bug catcher | night | palearctic | urban, park, water, forest, meadow | spring, summer, autumn | twilight, night | `bat` |
| Eastern grey squirrel | common | seed carrier | calm | nearctic | park, urban, forest | all year | day | `squirrel` |
| European rabbit | common | nibbler | wary | palearctic | meadow, park, farmland, beach | all year | day, twilight | `rabbit` |
| Indian flying fox | common | seed carrier | night | indomalayan | urban, park, forest, farmland | all year | twilight, night | `bat` |
| Alpine marmot | uncommon | home maker | wary | palearctic | mountain | spring, summer, autumn | day | `rodent` |
| Capybara | uncommon | nibbler | calm | neotropic | wetland, water, park, meadow | all year | day, twilight | `rodent` |
| Chamois | uncommon | nibbler | wary | palearctic | mountain | all year | day | `goat` |
| Daubenton's bat | uncommon | bug catcher | night | palearctic | water, wetland | spring, summer, autumn | twilight, night | `bat` |
| Eastern grey kangaroo | uncommon | nibbler | wary | australasian | meadow, farmland, forest, park | all year | day, twilight | `kangaroo` |
| European hare | uncommon | nibbler | quick | palearctic | farmland, meadow | all year | day, twilight | `rabbit` |
| European hedgehog | uncommon | bug catcher | night | palearctic | park, urban, meadow, forest, farmland | spring, summer, autumn | twilight, night | `hedgehog` |
| Konik | uncommon | nibbler | calm | palearctic | meadow, wetland | all year | day, twilight | `horse` |
| Raccoon | uncommon | recycler | night | nearctic | urban, park, forest, wetland | all year | twilight, night | `raccoon` |
| Red fox | uncommon | hunter | night | palearctic, nearctic | urban, park, forest, farmland, meadow, mountain, beach | all year | twilight, night | `fox` |
| Red squirrel | uncommon | seed carrier | quick | palearctic | forest, park | all year | day | `squirrel` |
| Rock hyrax | uncommon | nibbler | wary | afrotropic | mountain, meadow | all year | day | `rodent` |
| Roe deer | uncommon | nibbler | wary | palearctic | forest, farmland, meadow | all year | day, twilight | `deer` |
| White-tailed deer | uncommon | nibbler | wary | nearctic | forest, meadow, farmland, park | all year | day, twilight | `deer` |
| Chimpanzee | rare | seed carrier | wary | afrotropic | forest | all year | day | `ape` |
| European badger | rare | home maker | night | palearctic | forest, meadow, farmland, park | all year | twilight, night | `badger` |
| European wildcat | rare | hunter | night | palearctic | forest | all year | twilight, night | `cat` |
| Golden jackal | rare | recycler | night | palearctic, indomalayan | farmland, wetland, forest | all year | twilight, night | `wolf` |
| Harbour seal | rare | hunter | wary | palearctic, nearctic | beach | all year | day | `seal` |
| Bengal tiger | very rare | hunter | wary | indomalayan | forest, wetland | all year | always | `tiger` |
| Eurasian otter | very rare | hunter | night | palearctic | water, wetland | all year | twilight, night | `otter` |
| Grey wolf | very rare | hunter | wary | palearctic, nearctic | forest, mountain, meadow | all year | always | `wolf` |

### Insects (14)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| Buff-tailed bumblebee | common | pollinator | tiny | palearctic | park, meadow, urban, farmland, forest | spring, summer, autumn | day | `bee` |
| Large yellow underwing | common | pollinator | night | palearctic, nearctic | park, meadow, urban, forest, farmland | summer, autumn | night | `butterfly` |
| Peacock butterfly | common | pollinator | tiny | palearctic | park, meadow, forest, urban | spring, summer, autumn | day (more in clear) | `butterfly` |
| Plain tiger | common | pollinator | tiny | afrotropic, indomalayan | meadow, park, urban, farmland | all year | day | `butterfly` |
| Red admiral | common | pollinator | tiny | palearctic, nearctic | park, meadow, urban, forest | spring, summer, autumn | day | `butterfly` |
| Seven-spot ladybird | common | bug catcher | tiny | palearctic, nearctic | park, meadow, farmland, urban | spring, summer, autumn | day | `ladybird` |
| Banded demoiselle | uncommon | bug catcher | tiny | palearctic | water, wetland | spring, summer | day | `dragonfly` |
| Brimstone | uncommon | pollinator | tiny | palearctic | forest, park, meadow | spring, summer, autumn | day (more in clear) | `butterfly` |
| Common blue | uncommon | pollinator | tiny | palearctic | meadow, beach, farmland | spring, summer, autumn | day (more in clear) | `butterfly` |
| Common darter | uncommon | bug catcher | quick | palearctic | water, wetland, park, meadow | summer, autumn | day | `dragonfly` |
| Leafcutter ant | uncommon | home maker | tiny | neotropic | forest, park | all year | day, night | `ant` |
| Monarch butterfly | uncommon | pollinator | tiny | nearctic | meadow, park, urban, farmland | spring, summer, autumn | day | `butterfly` |
| Blue morpho | rare | recycler | quick | neotropic | forest, park | all year | day | `butterfly` |
| Glow-worm | rare | hunter | night | palearctic | meadow, forest, park | summer | night | `glowworm` |

### Spiders (1)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| Garden spider | common | bug catcher | tiny | palearctic, nearctic | park, forest, urban, meadow | summer, autumn | always | `spider` |

### Snails & shells (2)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| Common periwinkle | common | nibbler | tiny | palearctic, nearctic | beach | all year | day | `shell` |
| Garden snail | common | recycler | tiny | palearctic | park, urban, forest, meadow, farmland | spring, summer, autumn | always (more in rain) | `snail` |

### Amphibians (3)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| Common frog | common | bug catcher | tiny | palearctic | wetland, water, park, meadow, forest | spring, summer, autumn | always (more in rain) | `frog` |
| Common toad | uncommon | bug catcher | night | palearctic | forest, park, meadow, wetland, urban | spring, summer, autumn | twilight, night (more in rain) | `frog` |
| Smooth newt | uncommon | bug catcher | tiny | palearctic | wetland, water, park | spring, summer | always | `reptile` |

### Reptiles (5)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| Red-headed rock agama | common | bug catcher | quick | afrotropic | urban, park, meadow | all year | day | `reptile` |
| Asian water monitor | uncommon | recycler | wary | indomalayan | water, wetland, park, urban | all year | day | `reptile` |
| Common lizard | uncommon | bug catcher | quick | palearctic | meadow, beach, mountain, forest | spring, summer, autumn | day (more in clear) | `reptile` |
| Green iguana | uncommon | nibbler | calm | neotropic | park, forest, water, urban | all year | day | `reptile` |
| European pond turtle | rare | bug catcher | wary | palearctic | wetland, water | spring, summer, autumn | day (more in clear) | `turtle` |

### Fish (3)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| European perch | uncommon | hunter | quick | palearctic | water | all year | day | `fish` |
| Roach | uncommon | bug catcher | quick | palearctic | water | all year | day | `fish` |
| Three-spined stickleback | uncommon | bug catcher | tiny | palearctic, nearctic | water, wetland | all year | day | `fish` |

### Farm animals (11)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| Broiler chicken | common | free | calm | only in care | farmland, meadow | all year | always | `hen` |
| Common carp | common | free | calm | only in care | water | all year | always | `fish` |
| Domestic rabbit | common | free | wary | only in care | meadow, park | all year | always | `rabbit` |
| Laying hen | common | free | calm | only in care | meadow, farmland | all year | always | `hen` |
| Pig | common | free | calm | only in care | forest, farmland | all year | always | `pig` |
| Sheep | common | free | wary | only in care | meadow, mountain | all year | always | `sheep` |
| American mink | uncommon | free | quick | only in care | wetland, water | all year | always | `otter` |
| Dairy cow | uncommon | free | calm | only in care | meadow, farmland | all year | always | `cow` |
| Domestic duck | uncommon | free | calm | only in care | water, wetland | all year | always | `duck` |
| Domestic turkey | uncommon | free | calm | only in care | forest, meadow | all year | always | `turkey` |
| Goat | uncommon | free | calm | only in care | mountain, meadow | all year | always | `goat` |

### Plants (20)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| Common reed | common | home maker | scenic | everywhere | wetland, water | all year | always | `grass` |
| Daisy | common | bee café | tiny | palearctic | meadow, park, urban | all year | always | `flower` |
| Dandelion | common | bee café | tiny | everywhere | meadow, park, urban, farmland | spring, summer, autumn | always | `dandelion` |
| Ivy | common | feeder | scenic | palearctic | forest, park, urban | all year | always | `ivy` |
| Male fern | common | home maker | scenic | palearctic, nearctic | forest, park | spring, summer, autumn | always | `fern` |
| Marram grass | common | home maker | scenic | palearctic | beach | all year | always | `grass` |
| Silvery thread-moss | common | home maker | tiny | everywhere | urban, park, mountain | all year | always | `lichen` |
| Stinging nettle | common | feeder | tiny | palearctic, nearctic | forest, park, meadow, farmland, wetland, urban | spring, summer, autumn | always | `nettle` |
| White clover | common | bee café | tiny | palearctic | park, meadow, urban, farmland | spring, summer, autumn | always | `clover` |
| Wood anemone | common | bee café | tiny | palearctic | forest | spring | always | `flower` |
| Bluebell | uncommon | bee café | tiny | palearctic | forest | spring | always | `bellflower` |
| Common poppy | uncommon | bee café | tiny | palearctic | farmland, meadow, urban | summer | always | `poppy` |
| Gorse | uncommon | home maker | scenic | palearctic | meadow, beach | all year | always | `shrub` |
| Heather | uncommon | bee café | scenic | palearctic | meadow, mountain, forest | summer, autumn | always | `heather` |
| Sacred lotus | uncommon | bee café | scenic | indomalayan | water, wetland | all year | always | `waterlily` |
| Snowdrop | uncommon | bee café | tiny | palearctic | forest, park | winter, spring | always | `bellflower` |
| Trumpet gentian | uncommon | bee café | tiny | palearctic | mountain | spring, summer | always | `poppy` |
| White water lily | uncommon | bee café | scenic | palearctic | water | summer | always | `waterlily` |
| Sea holly | rare | bee café | tiny | palearctic | beach | summer | always | `flower` |
| Edelweiss | very rare | bee café | tiny | palearctic | mountain | summer | always | `flower` |

### Trees (17)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| Banyan | common | feeder | scenic | indomalayan | urban, park, forest, farmland | all year | always | `tree` |
| English oak | common | feeder | scenic | palearctic | forest, park, farmland, meadow | all year | always | `tree` |
| European beech | common | feeder | scenic | palearctic | forest, park | all year | always | `tree` |
| Hawthorn | common | feeder | scenic | palearctic | farmland, park, meadow, forest | all year | always | `shrub` |
| Holly | common | feeder | scenic | palearctic | forest, park | all year | always | `berry` |
| Horse chestnut | common | bee café | scenic | palearctic | park, urban | all year | always | `tree` |
| Jacaranda | common | bee café | scenic | neotropic | urban, park | all year | always | `tree` |
| London plane | common | feeder | scenic | palearctic | urban, park | all year | always | `tree` |
| Norway spruce | common | feeder | scenic | palearctic | mountain, forest | all year | always | `conifer` |
| River red gum | common | home maker | scenic | australasian | water, wetland, meadow, park, farmland | all year | always | `tree` |
| Rowan | common | feeder | scenic | palearctic | mountain, forest, park, urban | all year | always | `berry` |
| Scots pine | common | feeder | scenic | palearctic | forest, mountain, meadow, beach | all year | always | `conifer` |
| Silver birch | common | feeder | scenic | palearctic | forest, park, meadow, urban | all year | always | `tree` |
| Sugar maple | common | feeder | scenic | nearctic | forest, park | all year | always | `tree` |
| White willow | common | bee café | scenic | palearctic | water, wetland, park | all year | always | `tree` |
| Baobab | uncommon | home maker | scenic | afrotropic | meadow, farmland, urban | all year | always | `baobab` |
| Golden wattle | uncommon | feeder | scenic | australasian | forest, park, meadow, urban | winter, spring | always | `berry` |

### Fungi (9)

| Species | Rarity | Role | Approach | Lives in | Biomes (its favourite first) | Season | Time | Shape |
|---|---|---|---|---|---|---|---|---|
| Chewing-gum lichen | common | home maker | tiny | everywhere | urban, park | all year | always | `lichen` |
| Common orange lichen | common | home maker | tiny | palearctic | urban, park, beach, farmland | all year | always | `lichen` |
| Sulphur tuft | common | recycler | tiny | palearctic, nearctic | forest, park | summer, autumn, winter | always | `mushroom` |
| Turkey tail | common | recycler | tiny | palearctic, nearctic | forest, park | all year | always | `bracket` |
| Birch polypore | uncommon | recycler | tiny | palearctic, nearctic | forest, park | all year | always | `bracket` |
| Common puffball | uncommon | recycler | tiny | palearctic, nearctic | forest, meadow, park | summer, autumn | always (more in rain) | `puffball` |
| Jelly ear | uncommon | recycler | tiny | palearctic | forest, park | autumn, winter, spring | always | `bracket` |
| Shaggy inkcap | uncommon | recycler | tiny | palearctic, nearctic | park, meadow, urban | autumn | always (more in rain) | `inkcap` |
| Fly agaric | rare | feeder | tiny | palearctic, nearctic | forest, park | autumn | always | `mushroom` |

## Looks, sizes and shots

- **Looks:** Classic (1 in 2), Golden (1 in 5), Dusky (1 in 5), Ember (1 in 20), Frost (1 in 20), and a shiny only you can see (1 in 256).
- **Sizes:** Tiny, Small, Average, Large, Giant, seeded per encounter, between the smallest and the largest a grown one gets.
- **Shots:** Clear shot (5 XP), Sharp shot (20 XP), Perfect shot (50 XP). **Bonuses:** At ease (30 XP), Moment (25 XP), Close-up (15 XP), Good light (15 XP).
- **A photo pays** 10 / 20 / 40 / 80 XP by rarity, twice that for a new species, and 25 / 50 / 100 / 200 pollen, more for a better shot.

## Places

**Stops:** visit one, then it rests for 10 minutes.

| Place | What you do | XP | You get | Reach | Who waits there |
|---|---|---|---|---|---|
| Sanctuary (`sanctuary`) | Visit | 40 | 3–5 film 200, 0–2 film 800, 0–1 film 3200, 2–3 meals | 100 m | one a day: any animal of the region that can be cared for |
| Vegan (`vegan`) | Visit | 20 | 2–4 meals, 1–2 film 200 | 100 m | – |
| Forest (`forest`) | Visit | 25 | 2–4 film 200, 0–1 film 800 | 100 m | – |
| Park & garden (`green`) | Visit | 20 | 2–4 film 200, 0–1 film 800 | 100 m | – |
| Water (`water`) | Visit | 20 | 2–4 film 200 | 100 m | – |
| Wild place (`wild`) | Visit | 30 | 3–5 film 200, 0–2 film 800, 0–1 film 3200 | 100 m | – |
| Drinking water (`fountain`) | Visit | 5 | 1–2 film 200 | 100 m | – |

**Real places that harm animals:** once each.

| Place | What you do | XP | You get | Reach | Who waits there |
|---|---|---|---|---|---|
| Captivity (`captivity`) | Liberate | 50 | 1–2 meals, once a day 1 lost roll | 100 m | any animal of the region that can be cared for |
| Exploitation (`exploitation`) | Bear witness | 30 | 1–2 film 200 | 100 m | – |
| Factory farm (`farm`) | Liberate | 60 | 1–2 meals | 250 m | an animal of that kind of farm (below) |

**Symbolic scenes:** one in every block of 500 m, a new one every 3 hours. They stand for places like that everywhere, never for anything at that spot.

| Place | What you do | XP | You get | Reach | Who waits there |
|---|---|---|---|---|---|
| Wire snare (`snare`) | Rescue | 30 | 1–2 meals | 100 m | wild: `fox` `wolf` `cat` `tiger` `badger` `raccoon` `hedgehog` `deer` `goat` `horse` `rabbit` `kangaroo` `rodent` |
| Bird trap (`birdtrap`) | Rescue | 30 | 1–2 meals | 100 m | wild: `songbird` `cardinal` `crow` `swallow` `kingfisher` `parrot` `cockatoo` `toucan` `hen` |
| Ghost net (`ghostnet`) | Rescue | 30 | 1–2 meals | 100 m | wild: `otter` `seal` `fox` `wolf` `cat` `tiger` `raccoon` `reptile` `turtle` `waterbird` `duck` `heron` `wader` `rail` `gull` `penguin` |
| Closed shed (`shed`) | Rescue | 30 | 1–2 meals | 100 m | Broiler chicken, Dairy cow, Domestic duck, Domestic turkey, Laying hen, Pig |
| Livestock truck (`truck`) | Rescue | 30 | 1–2 meals | 100 m | Broiler chicken, Dairy cow, Goat, Laying hen, Pig, Sheep |
| Pet trade (`pettrade`) | Rescue | 30 | 1–2 meals | 100 m | Domestic rabbit, wild: `reptile` `turtle` `songbird` `cardinal` `crow` `swallow` `kingfisher` `parrot` `cockatoo` `toucan` `hen` |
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

| Item | At the start | At most | From level | What for |
|---|---|---|---|---|
| Film 200 | 15 | 60 | 1 | For daylight. |
| Film 800 | 0 | 40 | 3 | Fast: easier to get sharp. |
| Film 3200 | 0 | 30 | 6 | The fastest: for the rare and the dark. |
| Meals | 0 | 30 | 1 | For the animals in your care. |
| Lost rolls | 1 | 99 | 1 | Five photos from far away. |
| Pollen | 0 | 999999 | 1 | You carry it from photo to photo, like a bee. Enough of it, and flowers open around you. |

## Rewards for walking and caring

| What | How | What you get |
|---|---|---|
| Level up | 100 · L · (L − 1) XP | 10 film 200, 3 meals; every 2 levels 1 lost roll; every 5 levels 1 care slot for 3 animals |
| Clearing an area | photograph everything within 50 m of a nature stop you visited | 100 XP, 3–5 film 200, 1–2 film 800, 0–1 film 3200, 1–2 meals, 150–250 pollen; 3–5 animals come out for 30 minutes |
| Flowers in bloom | 500 pollen, by themselves after a photo | 46 flowers open around you; 3–5 animals come to them for 30 minutes, pollinators first |
| Signposts | every km, 15 a day at most, in turns | 2 film 200 → 1 meal → 2 film 200 → 1 meal → 1 lost roll |
| Weekly goal 5 km | from Monday to Sunday | 10 film 200, 3 meals, 1 lost roll |
| Weekly goal 25 km | from Monday to Sunday | 8 film 800, 1 care slot for 3 animals, 1 lost roll |
| Weekly goal 50 km | from Monday to Sunday | 5 film 3200, 2 lost rolls |
| Distance badges | in your whole life | 10 km, 50 km, 100 km, 500 km, 1000 km |
| Biome badges | 100 km in one biome | Forest, Park, Meadow, Wetland, Water, Beach, Farmland, Mountain, Town |
| Buddy: a heart | every 1000 / 2000 / 3000 / 5000 m by rarity, twice as fast in its favourite biome | 5 hearts: Brings a gift every 2 km · 15 hearts: Senses its kind within 160 m · 40 hearts: Its kind stays calmer (startles less) · 100 hearts: Best friends: photos you take together get a heart |
| Buddy: a gift | every 2 km | 1–3 film 200, 0–2 meals |
| Care | 3 slots, 8 animals at most; they recover in 2000 / 5000 / 10000 / 10000 m by rarity | 100 / 250 / 500 / 500 XP and 100 / 200 / 400 / 600 pollen by rarity |
| Care: a meal | for an animal that has a slot | 500 m less to go |

## Lost rolls of film

| Where it was lost | Species on them | Of those, not in Europe | On the pouch |
|---|---|---|---|
| South & Southeast Asia | 14 | 10 | Bengal tiger |
| Central & South America | 8 | 8 | Toco toucan |
| After dark | 18 | 5 | Tawny owl |
| Sub-Saharan Africa | 11 | 9 | African fish eagle |
| Australia & the Pacific | 9 | 9 | Sulphur-crested cockatoo |
| North America | 29 | 7 | Raccoon |
| Europe & North Asia | 100 | 0 | Red fox |

| Finish | For | What it is |
|---|---|---|
| Colour film | common | Three layers of dye on a clear strip. Light shines through, and there’s your photo. |
| Slide | uncommon | A positive you hold up to the light: it glows. People showed them on the living-room wall. |
| Autochrome | rare | Colour photos from 1907, made with potatoes: millions of grains of starch, dyed orange, green and violet. |
| Silver mirror | very rare | The first photos (1839) were silver mirrors. Tilt one, and the picture turns from positive to negative. |
| Spectrum | every shiny | In 1891 light itself made the colours: no dye, only layers thinner than a soap film. A butterfly’s wing does the same. |

One better for 1 in 5 frames, and for good for a species you once took a Perfect shot of. 5 frames on a roll, 1 in 40 a shiny. You find them: they can't be bought.

## Shapes and who wears them

One shape per kind of animal, drawn by both apps from `js/data/models.js`. The app has models of its own for some species (its ASSETS.md).

| Shape | Species |
|---|---|
| `songbird` | European robin, Common blackbird, Great tit, Blue tit, Common starling, European goldfinch, Eurasian jay, Great spotted woodpecker, Rock pigeon, House sparrow, American robin, Rufous hornero, Great kiskadee, Common myna, Asian koel, Oriental magpie-robin |
| `cardinal` | Skylark, Northern cardinal, Common bulbul |
| `crow` | Carrion crow, Alpine chough, Common raven |
| `swallow` | Common swift, Barn swallow |
| `kingfisher` | Common kingfisher, Laughing kookaburra |
| `parrot` | Rose-ringed parakeet, Rainbow lorikeet |
| `cockatoo` | Sulphur-crested cockatoo |
| `toucan` | Toco toucan |
| `waterbird` | Mute swan, Canada goose |
| `duck` | Mallard, Domestic duck |
| `heron` | Grey heron |
| `wader` | Eurasian oystercatcher, Hadeda ibis |
| `rail` | Australasian swamphen |
| `gull` | Black-headed gull, Herring gull |
| `penguin` | Little penguin |
| `owl` | Tawny owl, Barn owl, Spotted eagle-owl |
| `raptor` | Common buzzard, Common kestrel, African fish eagle |
| `rodent` | Alpine marmot, Capybara, Rock hyrax |
| `squirrel` | Red squirrel, Eastern grey squirrel, Common brushtail possum |
| `rabbit` | European rabbit, European hare, Domestic rabbit |
| `deer` | Roe deer, White-tailed deer |
| `fox` | Red fox |
| `wolf` | Golden jackal, Grey wolf |
| `cat` | European wildcat |
| `tiger` | Bengal tiger |
| `ape` | Chimpanzee |
| `kangaroo` | Eastern grey kangaroo |
| `horse` | Konik |
| `badger` | European badger |
| `raccoon` | Raccoon |
| `hedgehog` | European hedgehog |
| `otter` | Eurasian otter, American mink |
| `seal` | Harbour seal |
| `bat` | Common pipistrelle, Daubenton's bat, Indian flying fox |
| `butterfly` | Peacock butterfly, Red admiral, Brimstone, Common blue, Large yellow underwing, Monarch butterfly, Blue morpho, Plain tiger |
| `ladybird` | Seven-spot ladybird |
| `bee` | Buff-tailed bumblebee |
| `dragonfly` | Common darter, Banded demoiselle |
| `ant` | Leafcutter ant |
| `glowworm` | Glow-worm |
| `spider` | Garden spider |
| `snail` | Garden snail |
| `frog` | Common frog, Common toad |
| `reptile` | Smooth newt, Common lizard, Green iguana, Red-headed rock agama, Asian water monitor |
| `turtle` | European pond turtle |
| `fish` | Three-spined stickleback, Roach, European perch, Common carp |
| `shell` | Common periwinkle |
| `flower` | Wood anemone, Daisy, Sea holly, Edelweiss |
| `poppy` | Common poppy, Trumpet gentian |
| `dandelion` | Dandelion |
| `heather` | Heather |
| `waterlily` | White water lily, Sacred lotus |
| `bellflower` | Snowdrop, Bluebell |
| `tree` | English oak, European beech, Silver birch, Horse chestnut, White willow, London plane, Sugar maple, Jacaranda, Banyan, River red gum |
| `baobab` | Baobab |
| `conifer` | Scots pine, Norway spruce |
| `palm` | *none yet* |
| `shrub` | Gorse, Hawthorn |
| `berry` | Rowan, Holly, Golden wattle |
| `fern` | Male fern |
| `nettle` | Stinging nettle |
| `ivy` | Ivy |
| `bracket` | Jelly ear, Turkey tail, Birch polypore |
| `inkcap` | Shaggy inkcap |
| `puffball` | Common puffball |
| `mushroom` | Fly agaric, Sulphur tuft |
| `grass` | Marram grass, Common reed |
| `lichen` | Common orange lichen, Silvery thread-moss, Chewing-gum lichen |
| `sprout` | *none yet* |
| `cactus` | *none yet* |
| `clover` | White clover |
| `hen` | Red junglefowl, Laying hen, Broiler chicken |
| `turkey` | Domestic turkey |
| `pig` | Pig |
| `cow` | Dairy cow |
| `sheep` | Sheep |
| `goat` | Chamois, Goat |

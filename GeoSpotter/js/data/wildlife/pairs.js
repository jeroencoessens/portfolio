// Pairs: two species that belong together, and why. You find both, put them together in the collection (core/collection/pairs.js), and then you read
// what's between them. Both apps use it (exported to the Unity app), so constants only.
//
// A pair: [one, the other, its title, why]. Both are in the catalogue and can be met in the same place somewhere (tools/check.js looks). The two
// ids make the pair's id, and that's saved with a player's pairs: don't swap them.
//   title  a small riddle, at most 26 characters: you see it before you know who it's about
//   why    what they are to each other, at most 170 characters: one or two true, friendly sentences for families, no gore
//
// Drafts until a person has checked them (tools/species.html).

/** What two species can be to each other. text: what such a pair stands for, in one sentence. */
export const BONDS = {
  help: { name: 'Good for both', icon: 'ui:hand-heart', hue: 'leaf', text: 'They help each other: both are better off together.' },
  needs: { name: 'Can’t do without', icon: 'ui:heart', hue: 'auburn', text: 'One of them can’t live without the other. Look after one, and you look after both.' },
  home: { name: 'A home', icon: 'ui:house', hue: 'amber', text: 'One of them makes the place where the other can live.' },
  balance: { name: 'In balance', icon: 'ui:scale', hue: 'river', text: 'Hunter and hunted keep each other sharp, and everything around them in balance.' },
  along: { name: 'Tags along', icon: 'ui:footprints', hue: 'gold', text: 'One of them gets by on what the other does, and the other hardly notices.' },
  seems: { name: 'Not what it seems', icon: 'ui:search', hue: 'heather', text: 'They look like family and aren’t, or they are and you’d never think so.' },
};

const TOGETHER = {
  help: [
    ['eurasian-jay', 'english-oak', 'The acorn planter', 'A jay hides thousands of acorns each autumn, and doesn’t find all of them back. Many an oak wood began that way.'],
    ['western-honey-bee', 'small-leaved-lime', 'The humming tree', 'In July a lime in flower hums from top to bottom. Bees fetch its nectar, and carry its pollen from tree to tree.'],
    ['hummingbird-hawk-moth', 'lavender', 'A tongue like a straw', 'It hovers in front of a flower and drinks with a tongue as long as its body. On to the next, a bit of pollen along with it.'],
    ['bohemian-waxwing', 'rowan', 'The berry express', 'A flock of waxwings can empty a rowan in a day. Then they fly on, and the seeds travel with them.'],
    ['common-blackbird', 'ivy', 'The last berries', 'Ivy berries are ripe at the end of winter, just when there’s little else to eat. Blackbirds come for them, and sow new ivy in return.'],
    ['fly-agaric', 'silver-birch', 'Friends under the ground', 'Threads of the mushroom wrap around the birch’s roots. They bring the tree water and minerals, and get sugar for it.'],
    ['cape-sugarbird', 'king-protea', 'The long-tailed guest', 'A sugarbird’s long beak reaches the nectar deep in a protea. It leaves with pollen on its forehead, for the next one.'],
    ['chital', 'gray-langur', 'Two pairs of eyes', 'Langurs see far from the treetops, chital smell well on the ground, and each listens to the other’s alarm. The deer get the leaves the monkeys drop.'],
    ['great-hornbill', 'banyan', 'The fig gardener', 'Hornbills love figs, and carry the seeds far through the forest. A banyan often starts its life high up in another tree.'],
    ['weaver-ant', 'mango-tree', 'The tree’s own guards', 'Weaver ants sew nests of living leaves, and chase off insects that nibble at the tree. Fruit growers have made use of that for centuries.'],
    ['warbling-white-eye', 'camellia', 'Flowers in the cold', 'A camellia flowers in winter, when there are hardly any insects. White-eyes drink its nectar, and carry the pollen on their faces.'],
    ['iiwi', 'ohia-lehua', 'Red on red', 'The bird is as red as the flowers it drinks from, and takes their pollen from tree to tree.'],
    ['tui', 'harakeke', 'The orange forehead', 'Harakeke’s flowers fit a tūī’s curved beak. While it drinks its forehead turns orange: pollen for the next plant.'],
    ['new-holland-honeyeater', 'coast-banksia', 'A candle of nectar', 'What looks like one flower is hundreds of small ones. They’re open in winter too, and honeyeaters spread their pollen.'],
    ['rainbow-lorikeet', 'crimson-bottlebrush', 'One brush to another', 'A lorikeet’s tongue has a little brush at the end, just right for nectar and pollen. Some of it travels on to the next tree.'],
    ['american-bison', 'black-tailed-prairie-dog', 'The short grass club', 'Prairie dogs keep the grass short, so it grows back fresh: bison love to graze there. And short grass means a clear view for the prairie dogs.'],
    ['galapagos-tortoise', 'medium-ground-finch', 'The living statue', 'The tortoise stands up tall and keeps still: the sign for finches to pick the ticks off its skin. A meal for one, a wash for the other.'],
    ['straw-coloured-fruit-bat', 'baobab', 'Open at night', 'A baobab’s big white flowers open at dusk and last one night. Fruit bats come for the nectar, and bring pollen from the last tree.'],
  ],
  needs: [
    ['peacock-butterfly', 'stinging-nettle', 'The stinging nursery', 'A peacock’s caterpillars live on nettles, and hardly anything else will do. A corner full of nettles is a nursery.'],
    ['monarch-butterfly', 'common-milkweed', 'Milkweed, nothing else', 'Monarch caterpillars eat only milkweed. Its sap makes them taste awful, and their colours tell birds so.'],
    ['reindeer', 'reindeer-lichen', 'Dinner under the snow', 'In winter reindeer dig through the snow for lichen. It grows only a few millimetres a year, so they keep moving on.'],
    ['western-capercaillie', 'bilberry', 'A wood full of berries', 'Capercaillie chicks grow up between the bilberries: they find insects there, a place to hide, and later berries.'],
    ['snowy-owl', 'norway-lemming', 'A lemming year', 'With lemmings all around, snowy owls raise big families. In a year with few, many of them don’t nest at all.'],
    ['iberian-lynx', 'european-rabbit', 'One thing on the menu', 'An Iberian lynx eats almost only rabbits. When those fell ill the lynx nearly disappeared. With more rabbits it came back.'],
    ['canada-lynx', 'snowshoe-hare', 'Up and down together', 'About every ten years there are hares everywhere, and then hardly any. The lynx follow, a year or two behind.'],
    ['polar-bear', 'ringed-seal', 'Both need the ice', 'Ringed seals raise their pups in snow caves on the sea ice, and there the polar bear looks for them. When the ice goes, both lose their place.'],
    ['koala', 'river-red-gum', 'A picky eater', 'There are hundreds of kinds of eucalyptus, and a koala eats the leaves of only a few. River red gum is one of them.'],
  ],
  home: [
    ['great-spotted-woodpecker', 'common-starling', 'Second-hand home', 'A woodpecker carves a new hole nearly every year. Starlings can’t make one, so they move into the old ones.'],
    ['white-stork', 'house-sparrow', 'The flat downstairs', 'A stork’s nest gets bigger every year, until there’s room for more: sparrows build theirs in its sides.'],
    ['eurasian-beaver', 'common-frog', 'The pond builder', 'Where a beaver builds a dam a pond appears, and frogs find a place for their eggs.'],
    ['american-beaver', 'moose', 'Room for a giant', 'A beaver’s dam makes a pond, and in the pond grow the water plants that moose love in summer.'],
    ['common-shelduck', 'european-rabbit', 'A duck in a rabbit hole', 'Shelducks nest under the ground, often in an old rabbit hole in the dunes.'],
    ['birch-polypore', 'silver-birch', 'Only on birches', 'This bracket grows on birches and on no other tree. It makes old wood soft, and other life moves in.'],
    ['siberian-flying-squirrel', 'great-spotted-woodpecker', 'The carpenter’s tenant', 'A flying squirrel can’t carve a hole. It sleeps and raises its young in one that a woodpecker left.'],
    ['red-crowned-crane', 'common-reed', 'A nest in the reeds', 'Cranes build their nest on wet ground between the reeds: high enough to hide it, and hard to reach on foot.'],
    ['burrowing-owl', 'black-tailed-prairie-dog', 'The owl downstairs', 'This owl often nests in a hole that prairie dogs dug. And when they bark, it knows there may be danger about.'],
    ['groundhog', 'eastern-cottontail', 'The digger’s guests', 'A groundhog digs a deep home with several doors. Cottontails don’t dig: in the cold they shelter in an empty one.'],
    ['great-horned-owl', 'saguaro', 'A nest with spines', 'Where there are hardly any big trees, a giant cactus will do: great horned owls nest between its arms.'],
    ['harpy-eagle', 'kapok', 'The tallest tree', 'Harpy eagles build in the very tallest trees, often a kapok, and come back to the same nest for years.'],
    ['gold-dust-day-gecko', 'travellers-palm', 'Green on green', 'Day geckos live on big smooth leaves like these: a place to sun, to hide and to lick up nectar.'],
    ['rufous-hornero', 'saffron-finch', 'Last year’s oven', 'A hornero builds a new nest of mud every year, shaped like an oven. Saffron finches move into the old one.'],
  ],
  balance: [
    ['eurasian-lynx', 'roe-deer', 'On their toes', 'A lynx has to creep up close, so a roe deer with keen ears and a good nose stays ahead of it. That keeps both of them sharp.'],
    ['golden-eagle', 'alpine-marmot', 'The whistle', 'One marmot sees an eagle and whistles, and all of them are inside. That keeps the marmots sharp, and the eagle too.'],
    ['glow-worm', 'garden-snail', 'The light in the grass', 'Young glow-worms eat snails. Grown up they don’t eat at all: the females glow in the grass, and the males fly to find them.'],
    ['common-kingfisher', 'three-spined-stickleback', 'The blue arrow', 'A pair of kingfishers brings its chicks dozens of small fish a day. Where sticklebacks do well, so do they.'],
    ['fossa', 'ring-tailed-lemur', 'Up in the trees', 'A fossa climbs as well as a lemur does, head first down a tree too. So lemurs keep watch, and warn each other.'],
    ['grey-wolf', 'elk', 'Sharp ears, strong legs', 'Wolves mostly catch elk that are very young, old or weak. With sharp ears and strong legs an elk has a good chance of getting away.'],
    ['greater-roadrunner', 'western-diamondback-rattlesnake', 'Quick against quick', 'Few animals dare to take on a rattlesnake. A roadrunner does: it’s that quick on its feet.'],
    ['jaguar', 'capybara', 'Into the water', 'A capybara that smells danger dives into the river and holds its breath for minutes. But the jaguar swims very well.'],
    ['dingo', 'red-kangaroo', 'The keeper of the grass', 'Where dingoes hunt there are usually fewer kangaroos, and that can give the grass a chance to grow back.'],
    ['puma', 'guanaco', 'The lookout', 'One guanaco keeps watch while the others eat. It sees a puma, calls out, and the whole herd runs.'],
    ['great-horned-owl', 'american-crow', 'Day against night', 'Crows that find this owl by day call their friends, and shout until it leaves. In the dark it’s the owl’s turn.'],
    ['giraffe', 'umbrella-thorn', 'The tongue and the thorn', 'The tree has long thorns, the giraffe a long, nimble tongue. Neither ever quite wins.'],
  ],
  along: [
    ['european-robin', 'wild-boar', 'The digger’s friend', 'Robins stay close to wild boar that turn over the ground, and pick up what comes out. In a garden they do the same with us.'],
    ['common-raven', 'grey-wolf', 'The wolf’s birds', 'Ravens know where wolves like to hunt, and are quick to find what they leave. They’ve even been seen playing with the cubs.'],
    ['bearded-vulture', 'griffon-vulture', 'Nothing goes to waste', 'Griffons come first. The bearded vulture waits, for it wants the bones: it drops the big ones on rocks to break them.'],
    ['arctic-fox', 'polar-bear', 'The white shadow', 'Out on the sea ice an Arctic fox may follow a polar bear for days, and eat what it leaves.'],
    ['cattle-egret', 'african-buffalo', 'Follow the big feet', 'A buffalo’s feet chase grasshoppers out of the grass. An egret walks along and has an easy meal.'],
    ['asian-koel', 'house-crow', 'Somebody else’s egg', 'A koel never builds a nest. It lays its egg in a crow’s, and the crows raise the chick as their own.'],
    ['willie-wagtail', 'red-kangaroo', 'The passenger', 'A wagtail likes to ride on a kangaroo’s back, and catches the insects that fly up around it.'],
    ['laughing-gull', 'brown-pelican', 'The gull on its head', 'When a pelican comes up with a beak full of water and fish, a gull lands on its head and waits for one to slip out.'],
    ['magnificent-frigatebird', 'blue-footed-booby', 'The pirate of the sky', 'A frigatebird’s feathers soak up water, so it never dives in. Sometimes it chases a booby through the air until that lets go of its fish.'],
    ['andean-condor', 'puma', 'The puma’s guests', 'What a puma leaves of its meal feeds condors, foxes and many others. A quiet way to look after the neighbours.'],
    ['lava-lizard', 'marine-iguana', 'The fly catcher', 'A lava lizard runs right over the iguanas to catch the flies that sit on them. They don’t mind.'],
    ['dung-beetle', 'african-savanna-elephant', 'The clean-up crew', 'What an elephant leaves behind, dung beetles roll away and bury, seeds and all. That feeds the soil.'],
    ['pacific-flying-fox', 'breadfruit-tree', 'The night gardener', 'By night flying foxes come to feast on ripe breadfruit and other fruit. The seeds they drop on the way help new forest grow on many islands.'],
    ['dorcas-gazelle', 'umbrella-thorn', 'Lunch under a parasol', 'Leaves and pods to eat, and shade at noon: in the desert a gazelle finds it all under one tree. It hardly ever has to drink.'],
  ],
  seems: [
    ['common-swift', 'barn-swallow', 'Not a swallow', 'They look alike, but a swift is closer family of the hummingbirds. A swallow has long tail streamers and a red throat.'],
    ['common-moorhen', 'eurasian-coot', 'Red or white?', 'Neither is a duck: both are rails. A red beak is a moorhen’s, a white beak and forehead a coot’s.'],
    ['common-frog', 'common-toad', 'Jump or walk?', 'A frog is smooth and jumps, a toad is warty and mostly walks. A frog’s eggs lie in clumps, a toad’s in long strings.'],
    ['european-hare', 'european-rabbit', 'Above or below?', 'A hare lives above the ground, and is born with its eyes open. A rabbit lives below, and is born blind.'],
    ['peregrine-falcon', 'rose-ringed-parakeet', 'Cousins, really', 'A falcon looks like a hawk, but its genes tell something else: parrots are closer family.'],
    ['african-savanna-elephant', 'rock-hyrax', 'The smallest cousin', 'It looks like a big guinea pig, but a hyrax’s closest living family are elephants and sea cows.'],
    ['leopard', 'cheetah', 'Roses or dots?', 'A leopard’s spots are like roses, open in the middle. A cheetah has solid dots, and black lines from its eyes like tears.'],
    ['giant-panda', 'red-panda', 'Two pandas', 'They share a name, a forest, a taste for bamboo and an extra ‘thumb’. But one is a bear, and the other is all by itself in its family.'],
    ['orchid-mantis', 'moth-orchid', 'The flower that isn’t', 'With legs like petals this mantis looks like a flower. Insects that come for nectar have picked the wrong one.'],
    ['koala', 'common-wombat', 'No bear at all', 'A koala’s closest living family is the wombat. In both of them the pouch opens at the bottom, not at the top.'],
    ['platypus', 'short-beaked-echidna', 'Milk and eggs', 'Only the platypus and the echidnas are mammals that lay eggs. The young drink milk all the same.'],
    ['harbour-seal', 'california-sea-lion', 'Look for the ears', 'A sea lion has small ears, and walks on its flippers. A seal has only holes for ears, and wriggles along on its belly.'],
    ['burrowing-owl', 'western-diamondback-rattlesnake', 'The hiss in the hole', 'A scared burrowing owl hisses in its hole, and it sounds just like a rattlesnake’s rattle. Would you put your nose in?'],
    ['aye-aye', 'ring-tailed-lemur', 'Both are lemurs', 'One has a thin finger like a stick and teeth that never stop growing, the other a striped tail. Both are lemurs, found only on Madagascar.'],
    ['ginkgo', 'dawn-redwood', 'Back from long ago', 'Both kinds of tree go back to the time of the dinosaurs, and drop their leaves in autumn. Yet they’re no close family: a ginkgo is the last of its kind.'],
  ],
};

/** Every pair: {id, a, b, bond, title, why}. */
export const PAIRS = Object.entries(TOGETHER).flatMap(([bond, pairs]) => pairs.map(([a, b, title, why]) => ({ id: `${a}+${b}`, a, b, bond, title, why })));

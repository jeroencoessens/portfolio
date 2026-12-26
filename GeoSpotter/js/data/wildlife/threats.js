// Why a species isn't doing well, and in the same breath what helps: never one without the other, no blame, nothing you must do. It's
// for who's curious: a line in its field notes (ui/collection/species.js), nowhere else. Every species that's at least nearly threatened
// is in one or two of them, the ones that matter most for it (tools/check.js looks). Only constants: exported to the Unity app with
// species-info.js. Drafted offline with AI, as the rest of it: a person has to check them (tools/species.html).

/** {id: {icon, text, of: [species, …]}} */
export const THREATS = {
  home: {
    icon: 'ui:trees',
    text: 'The wild places it needs are getting fewer. Every one that stays helps, however small.',
    of: [
      'ruddy-turnstone', 'black-tailed-godwit', 'red-crowned-crane', 'sarus-crane', 'great-hornbill', 'rhinoceros-hornbill', 'yellow-crested-cockatoo', 'crested-ibis',
      'stellers-sea-eagle', 'siberian-crane', 'grey-crowned-crane', 'grey-parrot', 'secretarybird', 'pink-pigeon', 'resplendent-quetzal', 'harpy-eagle', 'greater-rhea',
      'victoria-crowned-pigeon', 'european-hedgehog', 'reindeer', 'european-bison', 'iberian-lynx', 'bengal-tiger', 'snow-leopard', 'red-panda', 'wild-yak', 'giant-panda',
      'asian-elephant', 'sloth-bear', 'long-tailed-macaque', 'bornean-orangutan', 'proboscis-monkey', 'sun-bear', 'timor-deer', 'chimpanzee', 'barbary-macaque',
      'african-savanna-elephant', 'lion', 'leopard', 'cheetah', 'giraffe', 'plains-zebra', 'african-buffalo', 'ring-tailed-lemur', 'african-wild-dog',
      'straw-coloured-fruit-bat', 'mandrill', 'aye-aye', 'coquerels-sifaka', 'fossa', 'american-bison', 'mantled-howler', 'jaguar', 'spectacled-bear', 'giant-otter',
      'giant-anteater', 'maned-wolf', 'golden-lion-tamarin', 'koala', 'grey-headed-flying-fox', 'huon-tree-kangaroo', 'ocellated-lizard', 'indian-star-tortoise',
      'komodo-dragon', 'gila-monster', 'cuban-rock-iguana', 'fiji-banded-iguana', 'puya-raimondii', 'horse-chestnut', 'dragon-tree', 'ginkgo', 'dawn-redwood',
      'cedar-of-lebanon', 'grandidiers-baobab', 'jacaranda', 'coast-redwood', 'quindio-wax-palm', 'monkey-puzzle', 'siamese-fighting-fish', 'periodical-cicada',
      'queen-alexandras-birdwing',
    ],
  },
  taken: {
    icon: 'ui:snare',
    text: 'People take too many from the wild. Rangers help, and so does not buying any.',
    of: [
      'common-eider', 'great-hornbill', 'rhinoceros-hornbill', 'yellow-crested-cockatoo', 'grey-crowned-crane', 'white-backed-vulture', 'grey-parrot', 'andean-condor',
      'harpy-eagle', 'greater-rhea', 'victoria-crowned-pigeon', 'bengal-tiger', 'saiga', 'snow-leopard', 'red-panda', 'wild-yak', 'asian-elephant', 'indian-rhinoceros',
      'sloth-bear', 'smooth-coated-otter', 'long-tailed-macaque', 'bornean-orangutan', 'proboscis-monkey', 'sun-bear', 'sunda-pangolin', 'timor-deer', 'chimpanzee',
      'barbary-macaque', 'dorcas-gazelle', 'arabian-oryx', 'african-savanna-elephant', 'lion', 'leopard', 'cheetah', 'giraffe', 'plains-zebra', 'white-rhinoceros',
      'hippopotamus', 'african-buffalo', 'western-gorilla', 'ring-tailed-lemur', 'white-bellied-pangolin', 'straw-coloured-fruit-bat', 'mandrill', 'aye-aye',
      'coquerels-sifaka', 'jaguar', 'spectacled-bear', 'patagonian-mara', 'huon-tree-kangaroo', 'indian-star-tortoise', 'spiny-tailed-lizard', 'ball-python',
      'gila-monster', 'snowdrop', 'coconut-crab',
    ],
  },
  poison: {
    icon: 'ui:flask',
    text: 'Poison meant for other animals reaches it too. Farms and gardens without it help.',
    of: ['bearded-vulture', 'sarus-crane', 'crested-ibis', 'himalayan-vulture', 'white-backed-vulture', 'andean-condor'],
  },
  roads: {
    icon: 'ui:truck',
    text: 'Roads cut through where it walks. Bridges and tunnels help, and slow drivers at dusk.',
    of: ['nene', 'european-hedgehog', 'eurasian-otter', 'iberian-lynx', 'giant-anteater', 'maned-wolf', 'koala', 'tasmanian-devil'],
  },
  water: {
    icon: 'ui:droplets',
    text: 'Its water gets dirty, dammed or drained. Clean water that can flow helps.',
    of: [
      'siberian-crane', 'eurasian-otter', 'smooth-coated-otter', 'hippopotamus', 'sea-otter', 'amazon-river-dolphin', 'giant-otter', 'platypus', 'european-pond-turtle',
      'gharial', 'river-red-gum', 'japanese-giant-salamander', 'siamese-fighting-fish',
    ],
  },
  nets: {
    icon: 'ui:net',
    text: 'Fishing leaves it too little to eat, or the nets catch it too. Fishing less and smarter helps.',
    of: [
      'eurasian-oystercatcher', 'atlantic-puffin', 'common-eider', 'african-penguin', 'inca-tern', 'peruvian-pelican', 'amazon-river-dolphin', 'hectors-dolphin',
      'hawaiian-monk-seal', 'gharial',
    ],
  },
  warm: {
    icon: 'ui:thermometer',
    text: 'It’s getting too warm or too dry for it. Burning less oil, gas and coal helps.',
    of: [
      'snowy-owl', 'atlantic-puffin', 'galapagos-penguin', 'iiwi', 'emperor-penguin', 'reindeer', 'polar-bear', 'walrus', 'arabian-oryx', 'galapagos-sea-lion',
      'grey-headed-flying-fox', 'komodo-dragon', 'aldabra-giant-tortoise', 'marine-iguana', 'cedar-of-lebanon', 'grandidiers-baobab', 'coast-redwood',
    ],
  },
  newcomers: {
    icon: 'ui:paw-print',
    text: 'An illness, or newcomers from elsewhere, are too much for it. Pets that stay home help.',
    of: [
      'pink-pigeon', 'galapagos-penguin', 'north-island-brown-kiwi', 'kea', 'nene', 'iiwi', 'saiga', 'western-gorilla', 'african-wild-dog', 'golden-lion-tamarin',
      'patagonian-mara', 'galapagos-sea-lion', 'tasmanian-devil', 'quokka', 'european-pond-turtle', 'galapagos-tortoise', 'marine-iguana', 'cuban-rock-iguana',
      'fiji-banded-iguana', 'horse-chestnut', 'dragon-tree', 'japanese-giant-salamander',
    ],
  },
  quiet: {
    icon: 'ui:footprints',
    text: 'It needs rest, above all with its young. Staying on the path helps, and a dog on the lead.',
    of: ['ruddy-turnstone', 'eurasian-oystercatcher', 'bearded-vulture', 'hawaiian-monk-seal'],
  },
};

/** The ids of what a species runs into, or undefined. */
export const threatsOf = (id) => {
  const those = Object.keys(THREATS).filter((t) => THREATS[t].of.includes(id));
  return those.length ? those : undefined;
};

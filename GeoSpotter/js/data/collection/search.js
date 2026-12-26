// What you can type in the collection's search field besides a name, and what its filter buttons write there (the rule:
// core/collection/search.js). The first word of each is the one on its button; the others mean the same. Only constants: exported to the
// Unity app. No word may hold a sign that means something in a search (& | , : ; !), or be there twice: tools/check.js looks.

/**
 * The filters, in the order they're shown: {id, title?, folded?, words: {id: [word, …]}}. One without a title goes with the one above it,
 * which has one; folded: you open it first. Two words of one filter mean "or" (birds, mammals), words of two filters "and" (birds & rare).
 */
export const FILTERS = [
  {
    id: 'group', // CONFIG.GROUPS
    title: 'Kind',
    words: {
      bird: ['birds', 'bird'],
      mammal: ['mammals', 'mammal'],
      insect: ['insects', 'insect', 'bugs'],
      spider: ['spiders', 'spider'],
      mollusc: ['snails', 'snail', 'shells', 'molluscs'],
      amphibian: ['amphibians', 'amphibian'],
      reptile: ['reptiles', 'reptile'],
      fish: ['fish'],
      shore: ['crabs', 'crab', 'starfish'],
      farm: ['farm animals', 'farm'],
      plant: ['plants', 'plant', 'flowers'],
      tree: ['trees', 'tree'],
      fungus: ['fungi', 'fungus', 'mushrooms', 'mushroom'],
    },
  },
  { id: 'rarity', title: 'Rarity', words: { 1: ['common'], 2: ['uncommon'], 3: ['rare'], 4: ['very rare'] } }, // CONFIG.RARITY
  { id: 'known', title: 'Your film', words: { met: ['met'], seen: ['only seen', 'seen'], unknown: ['unknown', 'missing'] } },
  { id: 'shot', words: { perfect: ['perfect'], ease: ['at ease', 'ease'] } },
  { id: 'look', words: { shiny: ['shiny'], golden: ['golden'], dusky: ['dusky'], ember: ['ember'], frost: ['frost'] } }, // CONFIG.SKINS, without the usual one
  { id: 'now', title: 'When', folded: true, words: { now: ['now', 'out now'] } },
  { id: 'time', words: { day: ['day'], twilight: ['dusk', 'dawn'], night: ['night'] } },
  { id: 'season', words: { spring: ['spring'], summer: ['summer'], autumn: ['autumn', 'fall'], winter: ['winter'] } },
  {
    id: 'biome', // CONFIG.BIOMES
    title: 'Where',
    folded: true,
    words: { forest: ['forest', 'woods'], park: ['park'], meadow: ['meadow'], wetland: ['wetland'], water: ['water'], beach: ['beach'], farmland: ['farmland'], mountain: ['mountain', 'mountains'], urban: ['town', 'city'] },
  },
  {
    id: 'role', // types.js ROLES
    title: 'In nature',
    folded: true,
    words: {
      blossom: ['bee café'], feeder: ['feeder'], pollinator: ['pollinator', 'pollinators'], sower: ['seed carrier'], nibbler: ['nibbler'],
      catcher: ['bug catcher'], hunter: ['hunter', 'hunters'], recycler: ['recycler'], builder: ['home maker'], free: ['free'],
    },
  },
  { id: 'status', words: { threatened: ['threatened', 'endangered'] } },
  {
    id: 'approach', // types.js APPROACHES
    title: 'On camera',
    folded: true,
    words: { wary: ['long lens', 'wary'], quick: ['fast shutter', 'quick'], tiny: ['macro', 'tiny'], night: ['nocturnal'], calm: ['portrait'], scenic: ['landscape'] },
  },
];

/** Which of them are in the row of buttons under the field, for each view of the collection (core/collection/field-guide.js SCOPES). */
export const QUICK = { mine: ['group'], region: ['now', 'group'] };

/** How doing badly counts as threatened (species-info.js STATUS), as the Red List itself does. */
export const THREATENED = ['VU', 'EN', 'CR'];

/** In which order your film lies: what you photographed last first, by name, or the rarest first. */
export const ORDERS = { newest: 'Newest', name: 'A to Z', rarest: 'Rarest' };

/** Letters you type without their accents, and signs inside a word that don't count. Any other sign is a space. */
export const LETTERS = {
  á: 'a', à: 'a', â: 'a', ä: 'a', ã: 'a', å: 'a', ā: 'a', æ: 'ae', ç: 'c', č: 'c', é: 'e', è: 'e', ê: 'e', ë: 'e', ē: 'e', ě: 'e', í: 'i', ì: 'i', î: 'i', ï: 'i', ī: 'i', ł: 'l',
  ñ: 'n', ń: 'n', ó: 'o', ò: 'o', ô: 'o', ö: 'o', õ: 'o', ō: 'o', ø: 'o', œ: 'oe', ř: 'r', š: 's', ś: 's', ß: 'ss', ú: 'u', ù: 'u', û: 'u', ü: 'u', ū: 'u', ý: 'y', ž: 'z', ż: 'z', '×': ' ',
  "'": '', '’': '', '‘': '', ʻ: '', '`': '', '.': '',
};

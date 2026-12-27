// The words of the collection's search and of its filter buttons (core/collection/search.js). The first word of each is the one on its button, the others
// mean the same. No word may be there twice, or hold one of the signs of a search: & | , : ; !

/**
 * In the order they're shown: {id, title?, folded?, icon?, words: {id: [word, …]}}. One without a title goes with the one above it; folded: closed until
 * you open it; icon: on its buttons, when what they stand for has none. Two words of one filter mean "or", words of two filters "and".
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
  { id: 'now', title: 'When', folded: true, icon: 'ui:stopwatch', words: { now: ['now', 'out now'] } },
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

/** The filters in the row of buttons under the field, for each of the SCOPES (core/collection/field-guide.js). */
export const QUICK = { mine: ['group'], region: ['now', 'group'] };

/** Which STATUS (data/wildlife/species-info.js) counts as threatened, as on the Red List. */
export const THREATENED = ['VU', 'EN', 'CR'];

/** How your film can be sorted. */
export const ORDERS = { newest: 'Newest', name: 'A to Z', rarest: 'Rarest' };

/** Letters you can type without their accents, and signs in a word that don't count. Any other sign is a space. */
export const LETTERS = {
  á: 'a', à: 'a', â: 'a', ä: 'a', ã: 'a', å: 'a', ā: 'a', æ: 'ae', ç: 'c', č: 'c', é: 'e', è: 'e', ê: 'e', ë: 'e', ē: 'e', ě: 'e', í: 'i', ì: 'i', î: 'i', ï: 'i', ī: 'i', ł: 'l',
  ñ: 'n', ń: 'n', ó: 'o', ò: 'o', ô: 'o', ö: 'o', õ: 'o', ō: 'o', ø: 'o', œ: 'oe', ř: 'r', š: 's', ś: 's', ß: 'ss', ú: 'u', ù: 'u', û: 'u', ü: 'u', ū: 'u', ý: 'y', ž: 'z', ż: 'z', '×': ' ',
  "'": '', '’': '', '‘': '', ʻ: '', '`': '', '.': '',
};

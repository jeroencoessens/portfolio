/** Everything you can build. Prices and what it earns are in economy.js, what it looks like in view/models/. */

/** Everything you can build, in every look. The keys are also the models in models.js. */
export const BUILDINGS = {
  PARTNER: { name: 'Partner', about: 'Spreads your influence. Grows with :SIGNUPS:' },
  ADVISOR: { name: 'Advisor', about: 'Changes industrial hubs too. Grows with :VOTES:' },
  FOREST: { name: 'Forest', about: 'Wild land comes back on its own once grazing stops.' },
  BLOSSOM: { name: 'Blossom grove', about: 'Trees in bloom, loud with bees.' },
  AUTUMN: { name: 'Autumn wood', about: 'Birches and maples in warm colours.' },
  CROPS: { name: 'Crops', about: 'Food grown for people instead of animals.' },
  SUNFLOWERS: { name: 'Sunflowers', about: 'Seeds and oil, and a happy sight all summer.' },
  RICE: { name: 'Rice field', about: 'Young rice in shallow water.' },
  TOWNSHIP: { name: 'Township', about: 'Room for a community that lives with the land.' },
  SCHOOL: { name: 'School', about: 'Children learn here where food comes from.' },
  MARKET: { name: 'Market', about: 'Bread, beans and vegetables from close by.' },
  SANCTUARY: { name: 'Sanctuary', about: 'A safe home for rescued animals.' },
  DUCK_POND: { name: 'Duck pond', about: 'Ducks can finally swim here.' },
  MUD_BATH: { name: 'Mud bath', about: 'Cool mud and fresh straw for rescued pigs.' },
  RESERVE: { name: 'Reserve', about: 'Protected land with water and mixed woodland.' },
  WETLAND: { name: 'Wetland', about: 'Shallow water and reeds, full of birds.' },
  OLD_TREE: { name: 'Old tree', about: 'One very old tree, and everyone who lives in it.' },
  NEW_TECH: { name: 'New Tech', about: 'A food lab: plant-based and cultivated protein.' },
  VERTICAL_FARM: { name: 'Vertical farm', about: 'Salads and herbs, floor above floor.' },
  FERMENTERS: { name: 'Fermenters', about: 'Protein from tanks, brewed a bit like beer.' },
  MEADOW: { name: 'Meadow', about: 'Grass and flowers.' },
  THICKET: { name: 'Thicket', about: 'Shrubs and berries.' },
  WOODLAND: { name: 'Woodland', about: 'Young trees, close together.' },
};

/** The looks of a building. They cost and earn the same. What unlocks them is in economy.js. */
export const STYLES = {
  FOREST: ['FOREST', 'BLOSSOM', 'AUTUMN'],
  CROPS: ['CROPS', 'SUNFLOWERS', 'RICE'],
  TOWNSHIP: ['TOWNSHIP', 'SCHOOL', 'MARKET'],
  SANCTUARY: ['SANCTUARY', 'DUCK_POND', 'MUD_BATH'],
  RESERVE: ['RESERVE', 'WETLAND', 'OLD_TREE'],
  NEW_TECH: ['NEW_TECH', 'VERTICAL_FARM', 'FERMENTERS'],
};

/** Land left to nature, and how rare the animals are that it brings. */
export const WILD = { MEADOW: 'common', THICKET: 'uncommon', WOODLAND: 'rare' };

/** Buildings you walk around: distance from the middle of the tile, in world units. */
export const SOLID = { hub: 1.55, city: 1.6, PARTNER: 1.5, ADVISOR: 1.5, NEW_TECH: 1.5, TOWNSHIP: 1.6 };

/** They bring people together, and everything else grows or earns. */
export const PEOPLE = new Set(['PARTNER', 'ADVISOR']);

/**
 * Pictures in the build menu, in the order in which they open, so nothing there ever moves. Buildings that belong
 * together share one.
 */
export const KINDS = [
  ['FOREST'], ['CROPS'], [...PEOPLE], ['SANCTUARY'], Object.keys(WILD), ['TOWNSHIP'], ['RESERVE'], ['NEW_TECH'],
];

export const BUILD_ORDER = KINDS.flat();

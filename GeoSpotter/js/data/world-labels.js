// Words and icons for the real-world context (core/world.js): seasons, time of day, weather,
// climate zones and regions. Used by the HUD context button, its popover, the photo reveal and
// the sticker book.

/** Biogeographic realms (core/world.js realmAt) → names players understand. */
export const REALM_NAMES = {
  palearctic: 'Europe, North Africa & North Asia',
  nearctic: 'North America',
  neotropic: 'Central & South America',
  afrotropic: 'Sub-Saharan Africa',
  indomalayan: 'South & Southeast Asia',
  australasian: 'Australia, New Guinea & the Pacific',
};
export const SEASON_ICON = { spring: 'ui:sprout', summer: 'ui:sun', autumn: 'ui:leaf', winter: 'ui:snowflake' };
export const DAYLIGHT_ICON = { day: 'ui:sun', twilight: 'ui:sunset', night: 'ui:moon' };
export const WEATHER_ICON = { clear: 'ui:sun', cloudy: 'ui:cloud', fog: 'ui:cloud-fog', rain: 'ui:cloud-rain', snow: 'ui:cloud-snow', storm: 'ui:cloud-lightning' };
// One line each on what the world state means for the game (shown in the context menu).
export const SEASON_NOTE = {
  spring: ['ui:sprout', 'Spring: birds sing and nest, flowers open, frogs gather at ponds.'],
  summer: ['ui:sun', 'Summer: long days, butterflies, bees and dragonflies everywhere.'],
  autumn: ['ui:leaf', 'Autumn: mushrooms and berries; many birds head south.'],
  winter: ['ui:snowflake', 'Winter: insects hide and hedgehogs and bats sleep; birds and winter fungi are easier to spot.'],
};
export const DAYLIGHT_NOTE = {
  day: ['ui:sun', 'Day: most birds and butterflies are about.'],
  twilight: ['ui:sunset', 'Dawn and dusk: the bird chorus; deer and bats come out.'],
  night: ['ui:moon', 'Night: owls, bats, foxes, badgers and moths.'],
};
export const WEATHER_NOTE = {
  rain: ['ui:cloud-rain', 'Rain: snails, frogs, toads and some mushrooms come out (extra spawns).'],
  storm: ['ui:cloud-lightning', 'Storm: dark skies and heavy rain. Stay safe out there.'],
  snow: ['ui:cloud-snow', 'Snow: the ground turns white and ponds freeze. Look for tracks and winter birds.'],
  clear: ['ui:sun', 'Sunny: butterflies and lizards come out to bask (extra spawns).'],
  fog: ['ui:cloud-fog', 'Fog: misty views; the usual wildlife for the time of day.'],
};
/** Where a patient came from (core/rescue.js sources), on its card and in Bag → Care. */
export const PATIENT_FROM = { liberated: 'Rescued', sanctuary: 'From a sanctuary', cleared: 'Found hurt nearby', test: 'Test patient' };
// Area kinds from the map's place labels (services/area-names.js), for stamps and postmarks.
export const AREA_NAMES = { city: 'City', town: 'Town', village: 'Village', hamlet: 'Hamlet', suburb: 'Neighbourhood', quarter: 'Quarter' };
export const ZONE_NAMES = { tropical: 'Tropical', subtropical: 'Subtropical', temperate: 'Temperate', boreal: 'Boreal', polar: 'Polar', alpine: 'Alpine' };

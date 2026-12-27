// Words and icons for the seasons, the time of day and the weather, and a few names of kinds.

export const SEASON_ICON = { spring: 'ui:sprout', summer: 'ui:sun', autumn: 'ui:leaf', winter: 'ui:snowflake', tropical: 'art:palm' };
export const DAYLIGHT_ICON = { day: 'ui:day', twilight: 'ui:sunset', night: 'ui:moon' };
/** In the order of a day. */
export const DAYLIGHT_NAMES = { day: 'Day', twilight: 'Dawn & dusk', night: 'Night' };
/** When a species is about… */
export const WHEN_ABOUT = { day: 'by day', twilight: 'at dawn and dusk', night: 'at night' };
/** …and when one photo was taken. */
export const WHEN_TAKEN = { ...WHEN_ABOUT, twilight: 'at twilight' };
export const WEATHER_ICON = { clear: 'ui:sun', cloudy: 'ui:cloud', fog: 'ui:cloud-fog', rain: 'ui:cloud-rain', snow: 'ui:cloud-snow', storm: 'ui:cloud-lightning' };
/** What still counts when you go too fast for wildlife (its colour: HUE_OF.fast, its words: WORDS.hud). */
export const FAST_ICON = { run: 'ui:footprints', bike: 'ui:bike', vehicle: 'ui:hourglass' };
/** For a species with this `weather` in the catalogue. */
export const MORE_IN = { rain: 'More of them come out in the rain', snow: 'More of them come out in the snow', clear: 'More of them come out in the sunshine' };
/** What's special for wildlife now: one of these three (noteFor in core/world/world.js). It has to be true anywhere in the world. */
export const SEASON_NOTE = {
  spring: 'Birds sing and nest, and frogs gather at ponds.',
  summer: 'Long days, full of butterflies, bees and dragonflies.',
  autumn: 'Mushrooms and berries, and many birds set off on a long flight.',
  winter: 'Insects hide and many animals sleep, but birds are easy to spot.',
  tropical: 'Warm all year: something is always in flower, and somebody always sings.',
};
export const DAYLIGHT_NOTE = {
  twilight: 'Birds sing, bats come out, and the light is at its best.',
  night: 'Owls, bats and moths are awake now.',
};
export const WEATHER_NOTE = {
  rain: 'Snails, frogs, toads and mushrooms love this.',
  storm: 'Stay safe out there.',
  snow: 'Ponds freeze, and birds need all the food they can find.',
  clear: 'Butterflies and lizards come out to bask.',
};
/** Parts of the collection, after the regions (homeSections in core/collection/field-guide.js). */
export const NOT_AT_HOME = { brought: 'Brought by people', visits: 'Rare visitors', farm: 'Rescued from farms' };
/** Where a patient came from. */
export const PATIENT_FROM = { liberated: 'Rescued', sanctuary: 'From a sanctuary', cleared: 'Found hurt nearby', test: 'Test patient' };
/** By the class of a place label in the map's tiles. */
export const AREA_NAMES = { city: 'City', town: 'Town', village: 'Village', hamlet: 'Hamlet', suburb: 'Neighbourhood', quarter: 'Quarter' };

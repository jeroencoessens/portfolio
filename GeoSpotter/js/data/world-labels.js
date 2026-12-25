// Words and icons for the real-world context (core/world.js): seasons, time of day and weather
// (the names of the regions: regions.js). Used by the HUD context button, its popover, the photo reveal, the
// collection and the frames of film. Both apps say the same: exported to the Unity app as
// Data/labels.json, with the credits (credits.js), so only constants here.

export const SEASON_ICON = { spring: 'ui:sprout', summer: 'ui:sun', autumn: 'ui:leaf', winter: 'ui:snowflake' };
export const DAYLIGHT_ICON = { day: 'ui:day', twilight: 'ui:sunset', night: 'ui:moon' };
/** The times of day as names, in the order of a day. */
export const DAYLIGHT_NAMES = { day: 'Day', twilight: 'Dawn & dusk', night: 'Night' };
/** When a species is about… */
export const WHEN_ABOUT = { day: 'by day', twilight: 'at dawn and dusk', night: 'at night' };
/** …and when one photo was taken. */
export const WHEN_TAKEN = { ...WHEN_ABOUT, twilight: 'at twilight' };
export const WEATHER_ICON = { clear: 'ui:sun', cloudy: 'ui:cloud', fog: 'ui:cloud-fog', rain: 'ui:cloud-rain', snow: 'ui:cloud-snow', storm: 'ui:cloud-lightning' };
/** What the weather that suits a species does (`weather` in the catalogue). */
export const MORE_IN = { rain: 'More of them come out in the rain', snow: 'More of them come out in the snow', clear: 'More of them come out in the sunshine' };
/** What's special for wildlife: one of these is shown, of the weather, the time of day or the season (core/world.js noteFor). */
export const SEASON_NOTE = {
  spring: 'Birds sing and nest, and frogs gather at ponds.',
  summer: 'Long days, full of butterflies, bees and dragonflies.',
  autumn: 'Mushrooms and berries, and many birds head south.',
  winter: 'Insects hide and hedgehogs sleep, but birds are easy to spot.',
};
export const DAYLIGHT_NOTE = {
  twilight: 'Birds sing, and deer and bats come out.',
  night: 'Owls, bats, foxes, badgers and moths are awake now.',
};
export const WEATHER_NOTE = {
  rain: 'Snails, frogs, toads and mushrooms love this.',
  storm: 'Stay safe out there.',
  snow: 'Ponds freeze, and birds need all the food they can find.',
  clear: 'Butterflies and lizards come out to bask.',
};
/** What isn't at home at a place but can be met there: sections of the collection, after the regions (core/field-guide.js homeSections). */
export const NOT_AT_HOME = {
  brought: { name: 'Brought by people', icon: 'ui:footprints' },
  visits: { name: 'Rare visitors', icon: 'ui:sparkles' },
  farm: { name: 'Rescued from farms', icon: 'ui:lock-open' },
};
/** Where a patient came from (core/rescue.js sources), on its card and in Bag → Care. */
export const PATIENT_FROM = { liberated: 'Rescued', sanctuary: 'From a sanctuary', cleared: 'Found hurt nearby', test: 'Test patient' };
// Area kinds from the map's place labels (services/area-names.js), for stamps and postmarks.
export const AREA_NAMES = { city: 'City', town: 'Town', village: 'Village', hamlet: 'Hamlet', suburb: 'Neighbourhood', quarter: 'Quarter' };

// Film: your finest finds on your profile, and the lost rolls.

export const FILM = {
  FINEST: 12, // your finest finds, on your own page
  LOW: 5, // from here on the sign on the map says how many you have left
};

// Lost rolls of film (core/film/rolls.js): five photos from another part of the world. Never for sale, and they never expire.
export const ROLLS = {
  FRAMES: 5, // different species on each (the texts say "five" too)
  // Where it was lost: a part of the world (core/world/regions.js realmAt; your own is left out), or 'night': what only comes out after dark, anywhere.
  // cover: the animal on the pouch; biome, daylight: of the pouch, and of every frame whose animal can be met then and there.
  PLACES: [
    { id: 'indomalayan', name: 'South & Southeast Asia', cover: 'bengal-tiger', biome: 'forest', daylight: 'twilight' },
    { id: 'neotropic', name: 'Central & South America', cover: 'toco-toucan', biome: 'forest', daylight: 'day' },
    { id: 'night', name: 'After dark', cover: 'tawny-owl', biome: 'mountain', daylight: 'night' },
    { id: 'afrotropic', name: 'Sub-Saharan Africa', cover: 'african-savanna-elephant', biome: 'meadow', daylight: 'day' },
    { id: 'australasian', name: 'Australia & the Pacific', cover: 'sulphur-crested-cockatoo', biome: 'beach', daylight: 'day' },
    { id: 'nearctic', name: 'North America', cover: 'raccoon', biome: 'park', daylight: 'twilight' },
    { id: 'palearctic', name: 'Europe & North Asia', cover: 'red-fox', biome: 'forest', daylight: 'twilight' },
  ],
  WEIGHT: { 1: 60, 2: 40, 3: 25, 4: 12 }, // how often a species comes up, by rarity…
  FAR_AWAY: 4, // …and this much more often if it doesn't live in your part of the world
  SHINY_CHANCE: 1 / 40,
  STEP_UP: 0.2, // this many frames came out one finish better
  // The finish of a frame says how rare it is. Plain to rare; the last one is for shinies.
  FINISHES: [
    { name: 'Colour film', about: 'Three layers of dye on a clear strip. Light shines through, and there’s your photo.' },
    { name: 'Slide', about: 'A positive you hold up to the light: it glows. People showed them on the living-room wall.' },
    { name: 'Autochrome', about: 'Colour photos from 1907, made with potatoes: millions of grains of starch, dyed orange, green and violet.' },
    { name: 'Silver mirror', about: 'The first photos (1839) were silver mirrors. Tilt one, and the picture turns from positive to negative.' },
    { name: 'Spectrum', about: 'In 1891 light itself made the colours: no dye, only layers thinner than a soap film. A butterfly’s wing does the same.' },
  ],
  // A frame that came out of its canister is a negative for LOOK_S seconds, and then develops in so many, per finish.
  DEVELOP: { LOOK_S: 0.2, SECONDS: [0.5, 0.55, 0.65, 0.85, 1.1] },
  FINISH_OF: { 1: 0, 2: 1, 3: 2, 4: 3 }, // by the rarity of the species; a Perfect shot of your own is one better
};

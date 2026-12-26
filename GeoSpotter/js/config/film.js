// Film: the strip of your last photos, and the lost rolls.

export const FILM = {
  LAST_PHOTOS: 36, // to look back on, on one strip: as many as fit on a roll
  LOW: 5, // from here on the sign on the map says how many you have left
};

// Lost rolls of film (core/film/rolls.js; docs/FILM-PACKS.md). Somewhere far away a photographer lost a roll of film. You find one on
// a walk (MARKER_DROPS, WEEKLY_REWARDS), at the first captive place you free each day, or get one with every second level. Choose where it was
// lost, and look at wildlife you may never meet at home. Never for money; they keep.
export const ROLLS = {
  FRAMES: 5, // different species on each (the texts say "five" too)
  // Where it was lost: a part of the world (core/world/regions.js realmAt), or 'night': what only comes out after dark, anywhere. Your
  // own part of the world is left out: what lives around you, you photograph yourself. cover: the animal on the pouch;
  // biome and daylight: of the pouch, and of every frame whose animal can be met then and there.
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
  // The finish of a frame says how rare it is, and is a real way to make a photo (render/film/frame.js draws what it does).
  // Plain to rare; the last one is for shinies.
  FINISHES: [
    { name: 'Colour film', about: 'Three layers of dye on a clear strip. Light shines through, and there’s your photo.' },
    { name: 'Slide', about: 'A positive you hold up to the light: it glows. People showed them on the living-room wall.' },
    { name: 'Autochrome', about: 'Colour photos from 1907, made with potatoes: millions of grains of starch, dyed orange, green and violet.' },
    { name: 'Silver mirror', about: 'The first photos (1839) were silver mirrors. Tilt one, and the picture turns from positive to negative.' },
    { name: 'Spectrum', about: 'In 1891 light itself made the colours: no dye, only layers thinner than a soap film. A butterfly’s wing does the same.' },
  ],
  FINISH_OF: { 1: 0, 2: 1, 3: 2, 4: 3 }, // by the rarity of the species; a Perfect shot of your own is one better
};

// Where everything is on a frame of film, in frame units: 100 wide. A portrait photo on 35 mm film runs along the film, so
// upright it has its sprocket holes on the left and right, and the frames of a strip stand on top of each other.

export const FRAME = {
  W: 100,
  H: 126, // to the next frame
  PX: 7, // pixels per unit, in the layers that have to be sharp
  WINDOW: { x: 11, y: 3, w: 78, h: 120, r: 2.4 }, // the picture
};

/** From one frame to the next, when a frame is 1 wide. */
export const PITCH = FRAME.H / FRAME.W;
export const HOLES = 7; // per frame, on each side

/** The font of the big words on film, pouches and canisters: narrow, and already on every phone. */
export const DISPLAY = '"Avenir Next Condensed", "Roboto Condensed", sans-serif-condensed, "Arial Narrow", sans-serif';

/** The texture of the rare finishes comes from the animal itself: feathers, fur, facets, scales, veins, rings (frame.js). */
export const TEXTURE_OF = { bird: 0, mammal: 1, farm: 1, insect: 2, spider: 2, fish: 3, reptile: 3, amphibian: 3, plant: 4, tree: 4, fungus: 5, mollusc: 5 };

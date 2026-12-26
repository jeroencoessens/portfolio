// The camera's part of a photo: the lens, how far it was open, how long the shutter was, and the speed of the film. Nobody sets
// these in the game: they follow from the animal, how close you came, the light and the film you had in. So the line under a
// photo says what a real camera would have said, and why faster film helps in the dark. Pure; port 1:1.

/**
 * @param {{approach:string, zoom:number, daylight:string, weather?:string|null, iso:number}} o
 *   approach: of the species (data/wildlife/types.js); zoom: 0 wide … 1 close; iso: the film's speed (ITEMS[id].film.iso)
 * @param {object} rules  CONFIG.SNAP
 * @returns {{mm:number, f:number, shutter:number, iso:number}} shutter: open for 1/shutter of a second
 */
export function exposureOf({ approach, zoom, daylight, weather, iso }, rules) {
  const { LENS_MM: [wide, close], F: f } = rules.APPROACH[approach];
  const { EV, LESS_IN, STOPS } = rules.EXPOSURE;
  const light = EV[daylight] - (LESS_IN[weather] || 0);
  const seconds = ((f * f) / 2 ** light) * (100 / iso);
  return {
    mm: 5 * Math.round((wide + (close - wide) * zoom) / 5),
    f,
    shutter: STOPS.find((stop) => seconds * stop <= Math.SQRT2) ?? STOPS.at(-1), // the nearest one a camera has
    iso,
  };
}

/** …in the words of a camera: "400 mm · f/5.6 · 1/1000 s · ISO 200". */
export const exposureText = ({ mm, f, shutter, iso }) => `${mm} mm · f/${f} · ${shutter > 1 ? `1/${shutter}` : shutter} s · ISO ${iso}`;

/** The same for a photo in the collection (core/collection/collection.js), or null: it's from before that was kept. */
export const cameraOf = ({ approach }, { film, daylight, weather, view }, { SNAP, ITEMS }) =>
  view && ITEMS[film]?.film && daylight in SNAP.EXPOSURE.EV ? exposureOf({ approach, zoom: view.zoom, daylight, weather, iso: ITEMS[film].film.iso }, SNAP) : null;

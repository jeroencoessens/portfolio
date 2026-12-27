// What a real camera would have been set to for a photo. Only to show: it changes nothing.

/** zoom: 0 wide … 1 close; iso: of the film; rules: CONFIG.SNAP. The shutter it returns is open for 1/shutter of a second. */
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

/** "400 mm", "f/5.6", "1/1000 s", "ISO 200" */
export const exposureWords = ({ mm, f, shutter, iso }) => [`${mm} mm`, `f/${f}`, `${shutter > 1 ? `1/${shutter}` : shutter} s`, `ISO ${iso}`];

/** exposureOf a photo in the collection; null: an older one, without what it takes. */
export const cameraOf = ({ approach }, { film, daylight, weather, view }, { SNAP, ITEMS }) =>
  view && ITEMS[film]?.film && daylight in SNAP.EXPOSURE.EV ? exposureOf({ approach, zoom: view.zoom, daylight, weather, iso: ITEMS[film].film.iso }, SNAP) : null;

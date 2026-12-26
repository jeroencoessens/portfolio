// The colour behind the phone's status bar (and the browser's bars): what's drawn at the top of the screen. That's the map's own pixels
// (MapView 'topcolor', every few seconds), or the colour of a full-screen view while one is open: a page, the photo's sky.
//
// iOS 26+ ignores theme-color in Safari and colours its bars from the page: the background of a full-width fixed element at the top edge,
// else <body>'s background. Some iOS builds also draw an opaque status bar in the home-screen app despite black-translucent (WebKit bug
// 301994). So both get the same colour: <body>'s background (only <body>: an <html> colour leaves a hairline) and theme-color (older
// iOS, Android, desktop).

const top = { map: null, view: null, applied: null };

function paint() {
  const css = top.view || top.map;
  if (!css || css === top.applied) return;
  top.applied = css;
  document.body.style.backgroundColor = css;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', css);
}

/** The map's colour at its top edge. */
export function setMapTopColor(css) {
  top.map = css;
  paint();
}

/** A full-screen view's, while it's open; null gives it back to the map. */
export function setViewTopColor(css) {
  top.view = css;
  paint();
}

/** What it knows, also for the copied log. */
export const topColors = () => ({ ...top });

// The colour behind the phone's status bar and the browser's bars: that of what's drawn at the top of the screen, the map or the view on top of it.
//
// theme-color alone isn't enough. Safari on iOS 26+ ignores it and takes the background of a full-width fixed element at the top edge, else that of
// <body>; some iOS builds draw an opaque bar in the home-screen app despite black-translucent (WebKit bug 301994). On <html> it leaves a hairline.

let map = null;
let applied = null;
const views = new Map(); // the full-screen views that are open → their colours, the last one opened on top
const onTop = () => [...views.values()].at(-1);

function paint() {
  const css = onTop() || map;
  if (!css || css === applied) return;
  applied = css;
  document.body.style.backgroundColor = css;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', css);
}

/** The map's colour at its top edge. */
export function setMapTopColor(css) {
  map = css;
  paint();
}

/** A full-screen view's, while it's open; null when it closes: what's under it has its own again. */
export function setViewTopColor(view, css) {
  if (css) views.set(view, css);
  else views.delete(view);
  paint();
}

export const topColors = () => ({ map, view: onTop(), applied });

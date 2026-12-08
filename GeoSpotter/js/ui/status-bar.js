// The colour behind the phone's status bar (and the browser's bars). iOS 26+ ignores theme-color
// in Safari and colours its bars from the page: the background of a full-width fixed element at
// the top edge, else <body>'s background. Some iOS builds also draw an opaque status bar in the
// home-screen app despite black-translucent (WebKit bug 301994). So both get the same colour:
// <body>'s background (only <body>: an <html> colour leaves a hairline) and theme-color (older
// iOS, Android, desktop). app/environment.js decides which colour; this only paints it.

const meta = () => document.querySelector('meta[name="theme-color"]');

/** Paint the page background and theme-color. */
export function paintStatusBar(css) {
  document.body.style.backgroundColor = css;
  meta()?.setAttribute('content', css);
}

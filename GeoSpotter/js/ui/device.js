// The browser and phone around the game: a buzz in your hand, what the page looks like to them, the clipboard, saving a file.

/** Haptic tick (Android; iOS Safari has no vibrate). Browsers block it until the user has tapped the page. */
export const buzz = (pattern) => navigator.userActivation?.hasBeenActive && navigator.vibrate?.(pattern);

/** For a copied log: screen, home-screen app, safe areas, page colour. */
export function pageInfo() {
  // env() can't be read directly: measure a probe element padded by the insets.
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);';
  document.body.append(probe);
  const cs = getComputedStyle(probe);
  const insets = `top ${cs.paddingTop} · right ${cs.paddingRight} · bottom ${cs.paddingBottom} · left ${cs.paddingLeft}`;
  probe.remove();
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  return {
    Screen: `${screen.width}×${screen.height} @${devicePixelRatio}x · window ${innerWidth}×${innerHeight} · visual ${Math.round(visualViewport?.width || 0)}×${Math.round(visualViewport?.height || 0)}`,
    'Home-screen app': `${standalone ? 'yes' : 'no'} · status bar style ${document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.content}`,
    'Safe areas': insets,
    'Page colour': `body ${getComputedStyle(document.body).backgroundColor} · theme-color ${document.querySelector('meta[name="theme-color"]')?.content}`,
  };
}

/** Save data as a JSON file (the browser's download). */
export function downloadJson(name, data) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/** Copy text to the clipboard: the async API, else the old textarea trick. Resolves true when copied. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.append(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

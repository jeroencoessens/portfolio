// The page as the browser sees it, the clipboard, and saving a file.

/** {label: text}, for the head of the log. */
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

export function downloadJson(name, data) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/** Resolves true when it worked. The clipboard is only there on https. */
export const copyText = async (text) => navigator.clipboard?.writeText(text).then(() => true, () => false) ?? false;

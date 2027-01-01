/** Lets the game start without internet: it keeps every file, and uses its copy when there is nothing newer. */
const COPY = 'field-of-tiles'; // as in js/ui/device/browser.js
const ANY = { ignoreSearch: true, ignoreVary: true };

async function answer(request) {
  const cache = await caches.open(COPY), kept = await cache.match(request, ANY);
  if (kept && new URL(request.url).origin !== location.origin) return kept; // three.js, with its version in the address
  const fresh = await fetch(request).catch(() => null);
  if (fresh?.status !== 200) return kept ?? fresh ?? Response.error();
  cache.put(request, fresh.clone());
  return fresh;
}

addEventListener('install', () => skipWaiting());
addEventListener('activate', (event) => event.waitUntil(clients.claim()));
addEventListener('fetch', (event) => {
  if (event.request.method === 'GET') event.respondWith(answer(event.request));
});

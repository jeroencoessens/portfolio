/** What depends on the browser the game runs in. */
import { h } from '../kit/dom.js';

const COPY = 'field-of-tiles'; // as in sw.js

/** On an iPhone or iPad, but not from the home screen. A save is deleted there after a week without a visit. */
export const forgets = () => navigator.standalone === false;

/** Keep the game on this device, so it also starts without internet. After the first visit sw.js does this. */
export async function keepCopy() {
  try {
    const visited = navigator.serviceWorker.controller;
    await navigator.serviceWorker.register('sw.js');
    if (visited) return;
    const used = performance.getEntriesByType('resource').map(({ name }) => name);
    const cache = await caches.open(COPY);
    await cache.addAll(new Set([...used.filter((url) => url.startsWith('http')), location.pathname]));
  } catch { /* not allowed here, such as in a file */ }
}
/** @returns {Promise<boolean>} does it start without internet? */
export async function hasCopy() {
  try {
    return Boolean(await caches.match(location.pathname));
  } catch { // not allowed here
    return false;
  }
}

/** Give a picture to the share menu of the phone, or save it. @param {HTMLCanvasElement} canvas */
export async function sharePicture(canvas, name) {
  const blob = await new Promise((done) => { canvas.toBlob(done, 'image/png'); });
  const files = [new File([blob], name, { type: 'image/png' })];
  if (navigator.canShare?.({ files })) {
    await navigator.share({ files }).catch(() => {}); // they changed their mind
    return;
  }
  const url = URL.createObjectURL(blob);
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Copy a text. The button says how it went. */
export async function copy(text, control) {
  const label = control.querySelector('span');
  const before = control.dataset.label ??= label.textContent;
  try {
    await navigator.clipboard.writeText(text);
    label.textContent = 'Copied';
  } catch { // not allowed: show the text, to copy it by hand
    const area = h('textarea', { rows: 4, readonly: true, 'aria-label': 'Copy this text' });
    area.value = text;
    control.closest('.row, .inside').after(area);
    area.select();
    label.textContent = 'Press Ctrl or ⌘ + C';
  }
  setTimeout(() => { label.textContent = before; }, 2500);
}

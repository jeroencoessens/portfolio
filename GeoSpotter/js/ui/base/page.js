// Draws a page of the menus, and again while you walk, without a blink: pictures that are there stay, new ones come as they scroll into view.
// What was unfolded stays open, and a strip you slid along stays where it was.

import { unfold } from './pieces.js';

const drawn = new WeakMap(); // page → its HTML
const AGAIN_MS = 1500; // until a picture that couldn't be made is tried again: the browser may have given the graphics card back

/** Put its picture in a frame. */
async function develop(frame, load) {
  if (!frame.isConnected) return;
  const [id, look] = frame.dataset.picture.split('/');
  const url = await load(id, look || null, frame.dataset.size);
  if (!url) return void setTimeout(develop, AGAIN_MS, frame, load);
  if (!frame.isConnected) return;
  const img = Object.assign(new Image(), { src: url, alt: '' });
  await img.decode().catch(() => {});
  frame.replaceChildren(img);
}

/** How far something is from the middle of the screen. */
const away = ({ boundingClientRect: r, rootBounds: screen }) => Math.abs(r.top + r.bottom - screen.top - screen.bottom);

/** What a button is about: the same one on the page that's drawn after this one. */
const about = (button) => JSON.stringify(button.dataset);

const pictureKey = ({ dataset }) => `${dataset.picture}|${dataset.size || ''}|${dataset.finish || ''}`;

/**
 * @param {HTMLElement} el  gets the page as its only child
 * @param {string} html  a picture goes in each element with data-picture ('species/look') and data-size (sizes: app/collection/album.js pictureOf)
 * @param {(speciesId:string, look:string|null, size?:string) => Promise<string|null>} [load]  gives a picture's URL; of
 *   several it has to make, it takes the last one asked for first
 * @param {HTMLElement} [scroller]  what scrolls, when that isn't `el`
 */
export function drawPage(el, html, load, scroller = el) {
  const was = el.firstElementChild;
  if (was && drawn.get(was) === html) return;
  const had = new Map([...el.querySelectorAll('[data-picture] > img')].map((img) => [pictureKey(img.parentElement), img]));
  const focused = was?.contains(document.activeElement) && about(document.activeElement);
  const along = el.querySelector('.swipe')?.scrollLeft;
  const page = document.createElement('div');
  page.className = 'stack';
  page.innerHTML = html;
  drawn.set(page, html);
  const inView = new IntersectionObserver(
    (entries) => {
      const near = entries.filter((e) => e.isIntersecting).sort((a, b) => away(b) - away(a)); // the nearest last: that one is made first
      for (const { target } of near) {
        inView.unobserve(target);
        develop(target, load);
      }
    },
    { root: scroller, rootMargin: '240px 0px' }
  );
  for (const frame of page.querySelectorAll('[data-picture]')) {
    const img = had.get(pictureKey(frame));
    if (!img) {
      inView.observe(frame);
      continue;
    }
    img.className = 'still'; // it doesn't develop again
    // The same picture can be on a page twice, and an <img> is only in one place.
    frame.replaceChildren(page.contains(img) ? img.cloneNode() : img);
  }
  unfold(page);
  el.replaceChildren(page);
  if (along) page.querySelector('.swipe')?.scrollTo({ left: along });
  if (focused) [...page.querySelectorAll('button')].find((button) => about(button) === focused)?.focus({ preventScroll: true });
}

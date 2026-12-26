// A page in the menus: draw it, and draw it again while you walk. Nothing happens when nothing changed, and pictures
// that are there already stay, so nothing blinks; new ones come in as they scroll into view. Where they come from: app/collection/album.js.
// What was unfolded stays open, and a strip you slid along stays where it was.

import { unfold } from './pieces.js';

const drawn = new WeakMap(); // page → its HTML
const AGAIN_MS = 1500; // after a picture that couldn't be made: the browser may give the graphics card back

/** Put the picture in one frame (or print). */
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

const pictureKey = ({ dataset }) => `${dataset.picture}|${dataset.size || ''}|${dataset.finish || ''}`;

/**
 * @param {HTMLElement} el  gets the page as its only child
 * @param {string} html  pictures go in the elements with data-picture ('species/look') and data-size (app/collection/album.js pictureOf)
 * @param {(speciesId:string, look:string|null, size?:string) => Promise<string|null>} [load]  gives a picture's URL; of
 *   several it has to make, the last one asked for first
 * @param {HTMLElement} [scroller]  what scrolls, when that isn't `el`
 */
export function drawPage(el, html, load, scroller = el) {
  const was = el.firstElementChild;
  if (was && drawn.get(was) === html) return;
  const had = new Map([...el.querySelectorAll('[data-picture] > img')].map((img) => [pictureKey(img.parentElement), img]));
  const focused = [...el.querySelectorAll('button')].indexOf(document.activeElement);
  const along = el.querySelector('.swipe')?.scrollLeft;
  const page = document.createElement('div');
  page.className = 'stack';
  page.innerHTML = html;
  drawn.set(page, html);
  const inView = new IntersectionObserver(
    (entries) => {
      const near = entries.filter((e) => e.isIntersecting).sort((a, b) => away(b) - away(a)); // the last one asked for comes first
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
    // The same picture can be on a page twice (a look on top and in its strip), and an <img> is only in one place.
    frame.replaceChildren(page.contains(img) ? img.cloneNode() : img);
  }
  unfold(page);
  el.replaceChildren(page);
  if (along) page.querySelector('.swipe')?.scrollTo({ left: along });
  el.querySelectorAll('button')[focused]?.focus({ preventScroll: true });
}

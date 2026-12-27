// The collection's pictures, kept on this device: your photo of a look (print, thumb) and its frame on film (frame, slide).
// One that isn't there, or whose animal looks different by now, is made again from what the collection remembers of it.

import { CONFIG } from '../../config.js';
import { frameNumbers } from '../../core/collection/field-guide.js';
import { hashString } from '../../core/base/hash.js';
import { frameOf } from '../../core/film/finish.js';
import { sceneOf } from '../../core/photo/photo-scene.js';
import { coatOf, usualLook } from '../../core/wildlife/skins.js';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';
import { CREATURES } from '../../data/models/models.js';
import { REGIONS } from '../../data/world/regions.js';
import { COLORS } from '../../data/screens/theme.js';
import { PhotoStore } from '../../services/collection/photo-store.js';
import { wait } from '../../ui/base/motion.js';
import { collection, menus, photoGame, rollView } from '../app.js';

const WIDE = { frame: 360, slide: 640 }; // of a picture of film, in pixels
const PAGE = COLORS.paper; // what you see through the holes of film
const FILM = 6; // count on when what render/film/ draws looks different: then the frames are made again
const USUAL = usualLook(CONFIG.SKINS); // of a portrait
const store = new PhotoStore();
const shown = new Map(); // "species/look/size" → {at, url: Promise<string|null>} of what the open page shows
const asked = []; // pictures to make, the last one asked for first: that's the one on screen. onTop: for the film you hold, not for the page under it
let busy = false;

/** What a picture shows: `at` (the moment of a photo, or all there is to a frame), and the shape and colours its species has now. */
const stampOf = (entry, at) => ({ at, shape: hashString(JSON.stringify([CREATURES[entry.art], coatOf(entry), entry.coat])) });

const jpeg = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86));

/** pictures: {size: Blob} */
async function keep(key, stamp, pictures) {
  for (const [size, blob] of Object.entries(pictures)) store.put(`${key}/${size}`, { ...stamp, bytes: await blob.arrayBuffer() });
  return pictures;
}

/** A photo as the photo game gives it (data URLs), as Blobs. */
const blobsOf = async (photo) => Object.fromEntries(await Promise.all(Object.entries(photo).map(async ([size, url]) => [size, await (await fetch(url)).blob()])));

export async function keepPicture(entry, look, at, photo) {
  try {
    if (photo) await keep(`${entry.id}/${look}`, stampOf(entry, at), await blobsOf(photo));
  } catch (err) {
    console.warn('[album]', err.message); // then it's taken again when it's needed
  }
}

/** Your photo of a look, or a portrait without one: {stamp: how to know it, job, make: takes it again}. */
function photoOf(entry, look) {
  const { photo } = collection.picturesOf(entry.id, look);
  return {
    stamp: stampOf(entry, photo?.at ?? 0),
    job: 'photo', // both its sizes at once
    make: async () => {
      const again = (await photoGame.viewfinder()).develop(sceneOf(entry, look, photo, CONFIG, { ATMOSPHERE, REGIONS }));
      return again && blobsOf(again);
    },
  };
}

/** Its frame on film, the same way. */
function filmOf(entry, look, size) {
  const print = { ...frameOf(entry, look, collection.picturesOf(entry.id, look), { rules: CONFIG.ROLLS, groups: CONFIG.GROUPS }), number: frameNumbers(collection)[entry.id] };
  const { finish, biome, daylight, seed, number, size: big, build } = print;
  return {
    stamp: stampOf(entry, hashString([FILM, finish, biome, daylight, seed, number, big, build].join())),
    job: size,
    make: async () => {
      const { darkroom } = await import('../../render/film/darkroom.js');
      return { [size]: await jpeg(darkroom().still(print, { wide: WIDE[size], page: PAGE, words: size === 'slide' })) };
    },
  };
}

/** Make a picture when it's its turn: one at a time, and only while somebody looks. */
const queue = (id, make) =>
  new Promise((resolve) => {
    asked.push({ id, make, resolve, onTop: rollView.isOpen });
    if (!busy) makeAsked();
  });

/** Asked for again while it waits: it's still on screen, so it's next. */
function hurry(id) {
  const at = asked.findIndex((a) => a.id === id);
  if (at >= 0) asked.push(...asked.splice(at, 1));
}

async function makeAsked() {
  busy = true;
  while (asked.length) {
    await wait(16);
    const at = rollView.isOpen ? asked.findLastIndex((a) => a.onTop) : asked.length - 1;
    if (at < 0) {
      await wait(250); // the page can wait: a picture takes a few frames, and the film would stutter
      continue;
    }
    const [{ make, resolve }] = asked.splice(at, 1);
    const looking = (menus.isOpen || rollView.isOpen) && !photoGame.isOpen;
    resolve(looking ? await make().catch((err) => (console.warn('[album]', err.message), null)) : null);
  }
  busy = false;
}

const making = new Map(); // "species/look/job" → a picture that's being made (the page may want two sizes of it)

async function find(entry, look, size, { stamp, job, make }) {
  const key = `${entry.id}/${look}`;
  const kept = await store.get(`${key}/${size}`);
  if (kept?.at === stamp.at && kept.shape === stamp.shape) return new Blob([kept.bytes], { type: 'image/jpeg' });
  const id = `${key}/${job}`;
  hurry(id);
  if (!making.has(id)) making.set(id, queue(id, make).then((pictures) => pictures && keep(key, stamp, pictures)).finally(() => making.delete(id)));
  return (await making.get(id))?.[size] ?? null;
}

/**
 * The picture of a species' look, for an <img>: a URL that works until closeAlbum(), or null (it can't be drawn here).
 * @param {string|null} look  null = you know it, but have no picture of it: a portrait
 * @param {'thumb'|'print'|'frame'|'slide'} [size]  the photo, small or large; its frame on film, small or large
 */
export async function pictureOf(entry, look, size = 'thumb') {
  const shownLook = look || USUAL;
  const source = WIDE[size] ? filmOf(entry, shownLook, size) : photoOf(entry, shownLook);
  const key = `${entry.id}/${shownLook}/${size}`;
  const { at } = source.stamp;
  if (shown.get(key)?.at === at) hurry(`${entry.id}/${shownLook}/${source.job}`);
  else shown.set(key, { at, url: find(entry, shownLook, size, source).then((blob) => (blob ? URL.createObjectURL(blob) : null)) });
  const url = await shown.get(key)?.url;
  if (!url) shown.delete(key); // try again next time
  return url ?? null;
}

/** The page is closed: let go of its pictures. */
export function closeAlbum() {
  for (const { url } of shown.values()) url.then((u) => u && URL.revokeObjectURL(u));
  shown.clear();
}

export function clearAlbum() {
  closeAlbum();
  return store.clear();
}

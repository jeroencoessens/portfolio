// The pictures in the collection, kept on this device (services/collection/photo-store.js). There are two kinds:
//
//   • your photo: the print, and a small one cut closer around the animal (print, thumb). One that isn't there is taken again
//     with the photo game's own camera: the same animal, in the same light, seen from the same side, from what
//     core/collection/collection.js remembers of it (viewOf). That happens for photos from before build 17, for an animal you've only met
//     in care (its portrait), and in a browser that lost its pictures
//   • its frame on film, small and alone on a page (frame, slide): drawn by render/film/ from a few words of data (core/film/finish.js)
//
// Both are made again when the shape or the colours of the animal changed.

import { CONFIG } from '../../config.js';
import { paletteFor } from '../../core/world/atmosphere.js';
import { frameNumbers } from '../../core/collection/field-guide.js';
import { homeOf } from '../../core/wildlife/groups.js';
import { hashString } from '../../core/base/hash.js';
import { isFrom } from '../../core/world/regions.js';
import { frameOf } from '../../core/film/finish.js';
import { SHINY, coatOf, lookTint, usualLook } from '../../core/wildlife/skins.js';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';
import { CREATURES } from '../../data/models/models.js';
import { REGIONS } from '../../data/world/regions.js';
import { COLORS } from '../../data/screens/theme.js';
import { PhotoStore } from '../../services/collection/photo-store.js';
import { wait } from '../../ui/base/motion.js';
import { collection, menus, photoGame, rollView } from '../app.js';

const WIDE = { frame: 360, slide: 640 }; // of a picture of film, in pixels
const PAGE = COLORS.paper; // what you see through the holes of film
const FILM = 6; // the drawing in render/film/: count on when frames look different, so they're made again
const USUAL = usualLook(CONFIG.SKINS); // of a portrait
const store = new PhotoStore();
const shown = new Map(); // "species/look/size" → {at, url: Promise<string|null>} of what the open page shows
const asked = []; // pictures to make, the last one asked for first: that's the one on screen. onTop: for the film you hold, not for the page under it
let busy = false;

/** The world around an animal, as the photo scene wants it (render/photo/viewfinder.js open). */
export function sceneWorld({ biome, season, zone, daylight, weather, ground, sun }) {
  const now = { season, zone, daylight, weather, ground };
  return { ...now, biome, sun, sunUp: sun.altitude > CONFIG.SNAP.LIGHT_MIN_ALT, sky: paletteFor(now, ATMOSPHERE).sky };
}

/** The sun over your shoulder: good light for whoever looks this way. */
export const kindSun = (yawDeg, daylight) => ({ azimuth: (yawDeg + 205) % 360, altitude: CONFIG.SNAP.SUN_ALTITUDE[daylight] });

/** The scene of a photo. Without a photo, or for one from before there were views: always the same one, in good light. */
function sceneOf(entry, look, photo) {
  const { GROUPS, SKINS, SNAP } = CONFIG;
  const seed = hashString(`${entry.id}/${look}`);
  const daylight = photo?.daylight || ['day', 'twilight', 'night'].find((t) => entry.time.includes(t));
  const yaw = seed % 360;
  const cool = !entry.lives.length || ['palearctic', 'nearctic'].some((realm) => isFrom(entry, realm, REGIONS));
  const view = photo?.view || { yaw, seed, zoom: SNAP.START_ZOOM, zone: cool ? 'temperate' : 'tropical', sun: kindSun(yaw, daylight) };
  return {
    ...sceneWorld({ biome: photo?.biome || homeOf(GROUPS, entry), season: photo?.season || entry.seasons[0], daylight, weather: photo?.weather || null, ...view }),
    entry,
    tint: lookTint(coatOf(entry), look, SKINS),
    shiny: look === SHINY,
    seed: view.seed,
    yawDeg: view.facing ?? view.yaw, // as you met it…
    zoom: SNAP.START_ZOOM,
    at: { yawDeg: view.yaw, zoom: view.zoom }, // …and where you stood when you took it
    moment: !!photo?.bonuses?.includes('moment'),
    hand: !!photo?.bonuses?.includes('hand'),
  };
}

/** What a picture shows: `at` (the moment of a photo, or all there is to a frame), and the shape and colours its species has now. */
const stampOf = (entry, at) => ({ at, shape: hashString(JSON.stringify([CREATURES[entry.art], coatOf(entry), entry.coat])) });

const jpeg = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86));

/** Keep the pictures of a species' look: {size: Blob}. */
async function keep(key, stamp, pictures) {
  for (const [size, blob] of Object.entries(pictures)) store.put(`${key}/${size}`, { ...stamp, bytes: await blob.arrayBuffer() });
  return pictures;
}

/** A photo as the photo game gives it (data URLs), as Blobs. */
const blobsOf = async (photo) => Object.fromEntries(await Promise.all(Object.entries(photo).map(async ([size, url]) => [size, await (await fetch(url)).blob()])));

/** You just took this photo: keep its picture. */
export async function keepPicture(entry, look, at, photo) {
  try {
    if (photo) await keep(`${entry.id}/${look}`, stampOf(entry, at), await blobsOf(photo));
  } catch (err) {
    console.warn('[album]', err.message); // then it's taken again when it's needed
  }
}

/** Your photo of a look (or, without one, a portrait): how to know it, and how to take it again. */
function photoOf(entry, look) {
  const { photo } = collection.picturesOf(entry.id, look);
  return {
    stamp: stampOf(entry, photo?.at ?? 0),
    job: 'photo', // both its sizes at once
    make: async () => {
      const again = (await photoGame.viewfinder()).develop(sceneOf(entry, look, photo));
      return again && blobsOf(again);
    },
  };
}

/** Its frame on film. */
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

/** Make a picture. One at a time, with a pause in between, and only while somebody is looking. */
const queue = (id, make) =>
  new Promise((resolve) => {
    asked.push({ id, make, resolve, onTop: rollView.isOpen });
    if (!busy) makeAsked();
  });

/** It's asked for again: you typed on, and it's still on screen. Then it's next, or it waits for all that came and went since. */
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
 * The picture of a species' look, for an <img>: a URL that works until the page closes, or null (it can't be drawn here).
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

/** The collection starts again: throw the pictures away. */
export function clearAlbum() {
  closeAlbum();
  return store.clear();
}

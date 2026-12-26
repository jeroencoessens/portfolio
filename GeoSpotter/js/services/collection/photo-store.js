// The pictures of the collection, kept on this device (IndexedDB: they're too big for localStorage). A convenience, like
// the tile cache: when a browser has no room for them, or forgets them, app/collection/album.js takes them again. So nothing here
// ever throws: what doesn't work gives null.
//
// Bytes rather than Blobs, because some iOS versions refuse to store a Blob.

const DATABASE = 'geospotter';
const PHOTOS = 'photos';

const done = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

export class PhotoStore {
  #opening = null; // Promise<IDBDatabase>

  #open() {
    this.#opening ??= (async () => {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(PHOTOS);
      const db = await done(request);
      db.onclose = () => (this.#opening = null); // iOS closes it while the game is in the background: open it again next time
      return db;
    })();
    return this.#opening;
  }

  async #run(mode, work, again = true) {
    const opening = this.#open();
    try {
      const db = await opening;
      return (await done(work(db.transaction(PHOTOS, mode).objectStore(PHOTOS)))) ?? null;
    } catch (err) {
      if (this.#opening === opening) this.#opening = null;
      if (again) return this.#run(mode, work, false); // the connection may have dropped, which says nothing about the picture
      console.warn('[photos]', err?.message || err);
      return null;
    }
  }

  /** {at, shape, bytes} as put() got it, or null. */
  get(key) {
    return this.#run('readonly', (photos) => photos.get(key));
  }

  /** @param {{at:number, shape:number, bytes:ArrayBuffer}} picture  what it shows: which photo, and which shape the animal had then */
  put(key, picture) {
    return this.#run('readwrite', (photos) => photos.put(picture, key));
  }

  clear() {
    return this.#run('readwrite', (photos) => photos.clear());
  }
}

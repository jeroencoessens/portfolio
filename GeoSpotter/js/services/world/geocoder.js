// Finding a place by its name, for the debug panel: one question at a time, only when somebody typed one, at most one a second
// (https://operations.osmfoundation.org/policies/nominatim/).

import { fetchOk } from '../base/http.js';

const APART_MS = 1100;
const TIMEOUT_MS = 15000;
let last = Promise.resolve(); // …question, and the pause after it

/** @returns {Promise<{lat:number, lng:number, name:string}|null>}  null = no such place */
export function findPlace(url, words) {
  const found = last.then(async () => {
    const res = await fetchOk(`${url}?${new URLSearchParams({ q: words, format: 'jsonv2', limit: '1' })}`, { timeoutMs: TIMEOUT_MS, headers: { 'Accept-Language': navigator.language || 'en' } });
    const [hit] = await res.json();
    return hit ? { lat: Number(hit.lat), lng: Number(hit.lon), name: hit.display_name.split(',').slice(0, 2).join(',') } : null;
  });
  last = found.catch(() => {}).then(() => new Promise((next) => setTimeout(next, APART_MS)));
  return found;
}

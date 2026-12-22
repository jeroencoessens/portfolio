// Current weather from Open-Meteo (https://open-meteo.com): no key, CORS `*`,
// free for non-commercial use (10k calls/day), data CC BY 4.0 (credited in data/credits.js).
//
// Privacy and caching: we only send a position rounded to 0.1° (~10 km), and keep the
// answer for 30 min in localStorage, so a walk costs a handful of calls at most.
// Weather is optional: without it the season decides how the map looks, and there are no weather bonuses.

import { fetchOk } from './http.js';
import { storage } from './storage.js';

const URL = 'https://api.open-meteo.com/v1/forecast';
const TTL_MS = 30 * 60 * 1000;
const TIMEOUT_MS = 10000;
const RETRY_MS = 60 * 1000; // after a failure

/** WMO weather code → our coarse condition (what the spawn rules and HUD understand). */
function conditionFor(code) {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2 || code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloudy';
}

export class WeatherService {
  constructor() {
    this.current = null; // {tempC, condition, cell, at}
    this.inflight = null;
    this.retryAt = 0;
  }

  /** The weather around a position (kept for half an hour). Never throws; null = not known right now. */
  async update(lat, lng) {
    const at = { latitude: Math.round(lat * 10) / 10, longitude: Math.round(lng * 10) / 10 };
    const cell = `${at.latitude},${at.longitude}`;
    const holds = (w) => w?.cell === cell && Date.now() - w.at < TTL_MS;
    if (!holds(this.current)) {
      const saved = storage.get('weather')?.data;
      if (holds(saved)) this.current = saved;
    }
    if (holds(this.current)) return this.current;
    if (Date.now() < this.retryAt) return null;
    this.inflight ??= this.#fetch(at, cell).finally(() => (this.inflight = null));
    return this.inflight;
  }

  async #fetch(at, cell) {
    try {
      const q = new URLSearchParams({ ...at, current: 'temperature_2m,weather_code', timezone: 'UTC' });
      const { current: c } = await (await fetchOk(`${URL}?${q}`, { timeoutMs: TIMEOUT_MS })).json();
      this.current = { tempC: Math.round(c.temperature_2m), condition: conditionFor(c.weather_code), cell, at: Date.now() };
      storage.set('weather', this.current);
      return this.current;
    } catch (err) {
      this.retryAt = Date.now() + RETRY_MS;
      console.warn('[weather]', err.message);
      return null;
    }
  }
}

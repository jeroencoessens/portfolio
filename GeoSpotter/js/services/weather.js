// Current weather from Open-Meteo (https://open-meteo.com): no key, CORS `*`,
// free for non-commercial use (10k calls/day), data CC BY 4.0 (credited in the map's (i)).
//
// Privacy and caching: we only send a position rounded to 0.1° (~10 km), and keep each
// answer for 30 min in localStorage, so a walk costs a handful of calls at most.
// Weather is optional: if it fails, the game simply runs without weather bonuses.

import { storage } from './storage.js';

const URL = 'https://api.open-meteo.com/v1/forecast';
const TTL_MS = 30 * 60 * 1000;

/** WMO weather code → our coarse condition (what the spawn rules and HUD understand). */
export function conditionFor(code) {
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
    this.current = null; // {tempC, code, condition, isDay, cell}
    this.inflight = null;
  }

  /** Get the weather around a position (cached). Never throws; resolves null on failure. */
  async update(lat, lng) {
    const la = Math.round(lat * 10) / 10;
    const lo = Math.round(lng * 10) / 10;
    const cell = `${la},${lo}`;
    if (this.current?.cell === cell && Date.now() - this.current.at < TTL_MS) return this.current;
    const cached = storage.get(`weather:${cell}`, TTL_MS);
    if (cached) return (this.current = cached.data);
    if (this.inflight) return this.inflight;
    this.inflight = (async () => {
      try {
        const q = new URLSearchParams({ latitude: la, longitude: lo, current: 'temperature_2m,weather_code,is_day', timezone: 'UTC' });
        const res = await fetch(`${URL}?${q}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const c = (await res.json()).current;
        const w = { tempC: Math.round(c.temperature_2m), code: c.weather_code, condition: conditionFor(c.weather_code), isDay: !!c.is_day, cell, at: Date.now() };
        storage.set(`weather:${cell}`, w);
        return (this.current = w);
      } catch (err) {
        console.warn('[weather]', err.message);
        return null;
      } finally {
        this.inflight = null;
      }
    })();
    return this.inflight;
  }
}

// The weather now, from Open-Meteo. CONFIG.WEATHER says how coarse a position it gets and how long an answer is kept.

import { weatherOf } from '../../core/world/world.js';
import { fetchOk } from '../base/http.js';
import { storage } from '../base/storage.js';

export class WeatherService {
  /** @param {object} rules  CONFIG.WEATHER */
  constructor(rules) {
    this.rules = rules;
    this.current = null; // {tempC, condition, cell, at}
    this.inflight = null;
    this.retryAt = 0;
  }

  /** The weather around a position. Never throws; null = not known right now. */
  async update(lat, lng) {
    const { CELL_DEG, KEEP_MS } = this.rules;
    const [latitude, longitude] = [lat, lng].map((deg) => Number((Math.round(deg / CELL_DEG) * CELL_DEG).toFixed(4)));
    const cell = `${latitude},${longitude}`;
    const holds = (w) => w?.cell === cell && Date.now() - w.at < KEEP_MS;
    if (!holds(this.current)) {
      const saved = storage.get('weather')?.data;
      if (holds(saved)) this.current = saved;
    }
    if (holds(this.current)) return this.current;
    if (Date.now() < this.retryAt) return null;
    this.inflight ??= this.#fetch({ latitude, longitude }, cell).finally(() => (this.inflight = null));
    return this.inflight;
  }

  async #fetch(at, cell) {
    const { URL, OLD_MS, TIMEOUT_MS, RETRY_MS } = this.rules;
    try {
      const q = new URLSearchParams({ ...at, current: 'temperature_2m,weather_code', timezone: 'UTC' });
      const { current: c } = await (await fetchOk(`${URL}?${q}`, { timeoutMs: TIMEOUT_MS })).json();
      this.current = { tempC: Math.round(c.temperature_2m), condition: weatherOf(c.weather_code), cell, at: Date.now() };
      storage.set('weather', this.current);
      return this.current;
    } catch (err) {
      if (this.current?.cell !== cell || Date.now() - this.current.at > OLD_MS) this.current = null;
      this.retryAt = Date.now() + RETRY_MS;
      console.warn('[weather]', err.message);
      return null;
    }
  }
}

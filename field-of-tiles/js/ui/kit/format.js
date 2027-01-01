/** Numbers and times as text. */

/** 950 → "950", 1234 → "1.2k", 12345 → "12.3k", or "12k" in two digits */
export function short(n, digits = 3) {
  const size = Math.abs(n);
  if (size < 1000) return String(Math.round(n));
  const [value, unit] = size < 1e6 ? [n / 1e3, 'k'] : size < 1e9 ? [n / 1e6, 'M'] : [n / 1e9, 'B'];
  return `${Math.abs(value) < 10 ** (digits - 1) ? Math.trunc(value * 10) / 10 : Math.trunc(value)}${unit}`;
}

export const full = (n) => Math.round(n).toLocaleString('en-US');

/** An estimate in two digits: 73729 → "74,000", 1168000 → "1.2 million" */
export function approx(n) {
  const [size, name] = n >= 1e9 ? [1e9, ' billion'] : n >= 1e6 ? [1e6, ' million'] : [1, ''];
  return `${Number((n / size).toPrecision(2)).toLocaleString('en-US')}${name}`;
}

/** 5234 → "5,200 km" */
export function distance(km) {
  const step = km < 100 ? 10 : 100;
  return `${full(Math.round(km / step) * step)} km`;
}

export const plural = (n, one, many = `${one}s`) => `${full(n)} ${n === 1 ? one : many}`;

/** 95 → "1:35" */
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** "40 s", "12 min", "3 h 5 min", "20 h", "3 days" */
export function duration(seconds) {
  if (seconds < 60) return `${Math.ceil(seconds)} s`;
  const minutes = Math.ceil(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours >= 48) return `${Math.floor(hours / 24)} days`;
  const rest = hours < 10 ? minutes % 60 : 0;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(' ');
}

/** "today at 18:40" */
export function moment(time, now) {
  const date = new Date(time);
  const days = [now, now + 864e5].map((t) => new Date(t).toDateString()).indexOf(date.toDateString());
  const day = ['today', 'tomorrow'][days] ?? `on ${date.toLocaleDateString('en', { weekday: 'long' })}`;
  return `${day} at ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
}

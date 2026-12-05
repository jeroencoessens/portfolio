// Small text helpers shared by the UI modules.

/** Escape text for innerHTML. */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** "spring" → "Spring". */
export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

/** 1234 → "1.2 km", 340 → "340 m". */
export const km = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);

/** Distance to something, for a toast: "120 m away". */
export const away = (m) => (Number.isFinite(m) ? `${km(m)} away` : '');

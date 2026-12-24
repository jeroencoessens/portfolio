// Small text helpers shared by the UI modules.

/** Escape text for innerHTML. */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** "spring" → "Spring". */
export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

/** A date, short: "24 Dec 2026", or with its weekday ("Thu, 24 Dec 2026": weekday 'short'). */
export const day = (t, weekday) => new Date(t).toLocaleDateString(undefined, { weekday, day: 'numeric', month: 'short', year: 'numeric' });

/** 1234 → "1.2 km", 340 → "340 m". */
export const km = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);

/** Distance to something, for a toast: "120 m away". */
export const away = (m) => (Number.isFinite(m) ? `${km(m)} away` : '');

/** 95 minutes → "1 h 35 min". */
export function timeLeft(ms) {
  const min = Math.max(1, Math.round(ms / 60000));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
}

/** How rare a species is: ★★☆☆. */
export const stars = (rarity) => `<i class="stars" aria-hidden="true">${'★'.repeat(rarity)}${'☆'.repeat(4 - rarity)}</i>`;

/** Progress dots, filled when done (the `.dots` style): a stop's area, weekly goals. */
export const dotsHtml = (dots = []) => dots.map((on) => `<i class="${on ? 'on' : ''}"></i>`).join('');

/** A buddy perk's label with its numbers filled in (CONFIG.MOVEMENT.BUDDY). */
export const perkLabel = (B, perk) => perk.label.replace('{gift}', km(B.GIFT_EVERY_M)).replace('{sense}', km(B.SENSE_RADIUS_M));

/** The look of the foster care slot, a reward that isn't an item. */
export const FOSTER_LOOK = { icon: 'ui:hand-heart', color: 'var(--rose)' };

/** Icon and colour of a reward: an item from CONFIG.ITEMS, or the foster care slot. */
export const itemLook = (items, id) => (id === 'foster' ? FOSTER_LOOK : items[id] || { icon: 'ui:gift' });

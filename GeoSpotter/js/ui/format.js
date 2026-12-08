// Small text helpers shared by the UI modules.

/** Escape text for innerHTML. */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** "spring" → "Spring". */
export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

/** 1234 → "1.2 km", 340 → "340 m". */
export const km = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);

/** Distance to something, for a toast: "120 m away". */
/** Area dots: the stop plus each spawn around it, filled when done (the HUD pill and the place card). */
export const dotsHtml = (dots = []) => dots.map((on) => `<i class="${on ? 'on' : ''}"></i>`).join('');

/** A buddy perk's label with its numbers filled in (CONFIG.MOVEMENT.BUDDY). */
export const perkLabel = (B, perk) => perk.label.replace('{gift}', km(B.GIFT_EVERY_M)).replace('{sense}', km(B.SENSE_RADIUS_M));

/** The look of the foster care slot, a reward that isn't an item. */
export const FOSTER_LOOK = { icon: 'ui:hand-heart', color: '#ff6f91' };

/** Icon and colour of a reward: an item from CONFIG.ITEMS, or the foster care slot. */
export const itemLook = (items, id) => (id === 'foster' ? FOSTER_LOOK : items[id] || { icon: 'ui:gift' });

export const away = (m) => (Number.isFinite(m) ? `${km(m)} away` : '');

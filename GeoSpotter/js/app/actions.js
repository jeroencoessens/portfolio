// The one action button (and taps on the map): Observe wildlife in reach, or quickly Visit /
// Liberate the place in reach. Only one action plays at a time.

import { game, overlayOpen } from './app.js';
import { focusInteraction } from './hud.js';
import { observe } from './photo.js';
import { claimQuick, openPlace } from './stops.js';

let acting = false;

/** True while an action (and its reward bubbles) is playing. */
export const isActing = () => acting;

/** Run one action at a time; anything else is ignored meanwhile. */
async function exclusive(fn) {
  if (acting || overlayOpen()) return;
  acting = true;
  try {
    await fn();
  } finally {
    acting = false;
  }
}

/**
 * The bottom action button (or a tap on something in reach).
 * @param {string} [shown]  the id the button is about: it's redrawn a few times a second, so something else can be nearer by now
 */
export function act(shown) {
  const poi = shown ? game.pois.get(shown) : focusInteraction();
  if (!poi || !game.isNear(poi.id)) return;
  return exclusive(() => (poi.spawn ? observe(poi) : claimQuick(poi)));
}

/** Tap on a place on the map (in reach or not): its card opens full screen. */
export const tapPlace = (poi) => exclusive(() => openPlace(poi));

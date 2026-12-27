// Decoys, to test performance: drawn like places, but no part of the game. Not saved.

import { CONFIG } from '../../config.js';
import { destinationPoint, haversineM } from '../../core/base/geo.js';
import { game, sources, spawnService } from '../app.js';
import { refreshRenderSet } from '../map/world-objects.js';
import { settings } from '../base/settings.js';

let center = null;

/** Scatter `count` decoys over the draw radius (0 = none). */
export function setDecoys(count) {
  const { hasFix, lat, lng } = game.player;
  const kinds = Object.keys(CONFIG.POI_KINDS);
  center = count && hasFix ? { lat, lng } : null;
  sources.decoys = Array.from({ length: center ? count : 0 }, (_, i) => {
    // sqrt() spreads them evenly over the disc instead of bunching them in the middle.
    const at = destinationPoint(lat, lng, Math.random() * 360, settings.drawRadiusM * Math.sqrt(Math.random()));
    return { id: `decoy:${i}`, name: `Decoy ${i + 1}`, kind: kinds[i % kinds.length], lat: at.lat, lng: at.lng, source: 'decoy' };
  });
  refreshRenderSet(true);
}

// They come along when you leave their area: 'places' is told as you walk.
spawnService.on('places', () => {
  const { lat, lng } = game.player;
  if (center && haversineM(lat, lng, center.lat, center.lng) > settings.drawRadiusM / 2) setDecoys(sources.decoys.length);
});

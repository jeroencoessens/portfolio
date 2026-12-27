// The scene of a photo: the place, the light and the animal, as the photo scene draws them (render/photo/viewfinder.js).

import { hashString } from '../base/hash.js';
import { homeOf } from '../wildlife/groups.js';
import { SHINY, coatOf, lookTint } from '../wildlife/skins.js';
import { paletteFor } from '../world/atmosphere.js';
import { isFrom } from '../world/regions.js';
import { DAYLIGHTS } from '../world/world.js';

const COOL = ['palearctic', 'nearctic']; // parts of the world where most of the land has winters

/** The world around an animal. sun: {azimuth, altitude} in degrees; atmosphere: data/world/atmosphere.js */
export function sceneWorld({ biome, season, zone, daylight, weather, ground, sun }, { SNAP }, atmosphere) {
  const now = { season, zone, daylight, weather, ground };
  return { ...now, biome, sun, sunUp: sun.altitude > SNAP.LIGHT_MIN_ALT, sky: paletteFor(now, atmosphere).sky };
}

/** The sun over your shoulder: good light for whoever looks this way. */
export const kindSun = (yawDeg, daylight, { SNAP }) => ({ azimuth: (yawDeg + 205) % 360, altitude: SNAP.SUN_ALTITUDE[daylight] });

/**
 * A photo of the collection, to take it again. Without one it's a portrait: always the same, in good light, where the species lives.
 * @param {object} [photo]  as the collection keeps it; its `view`: core/collection/collection.js viewOf
 * @param {{ATMOSPHERE:object, REGIONS:object}} data  data/world/
 */
export function sceneOf(entry, look, photo, config, { ATMOSPHERE, REGIONS }) {
  const { GROUPS, SKINS, SNAP } = config;
  const seed = hashString(`${entry.id}/${look}`);
  const daylight = photo?.daylight || DAYLIGHTS.find((t) => entry.time.includes(t));
  const yaw = seed % 360;
  const cool = !entry.lives.length || COOL.some((realm) => isFrom(entry, realm, REGIONS));
  const view = photo?.view || { yaw, seed, zoom: SNAP.START_ZOOM, zone: cool ? 'temperate' : 'tropical', sun: kindSun(yaw, daylight, config) };
  const place = { biome: photo?.biome || homeOf(GROUPS, entry), season: photo?.season || entry.seasons[0], daylight, weather: photo?.weather || null, ...view };
  return {
    ...sceneWorld(place, config, ATMOSPHERE),
    entry,
    tint: lookTint(coatOf(entry), look, SKINS),
    shiny: look === SHINY,
    seed: view.seed,
    yawDeg: view.facing ?? view.yaw, // as you met it…
    zoom: SNAP.START_ZOOM,
    at: { yawDeg: view.yaw, zoom: view.zoom }, // …and where you stood when you took it
    moment: !!photo?.bonuses?.includes('moment'),
    hand: !!photo?.bonuses?.includes('hand'),
  };
}

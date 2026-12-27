// The light of core/world/atmosphere.js on the lamps of a scene.

/** sun: a DirectionalLight; hemi: a HemisphereLight; light: mapLight() or photoLight() */
export function shine({ sun, hemi }, light) {
  sun.intensity = light.sun;
  sun.color.set(light.sunColor);
  hemi.intensity = light.sky;
  hemi.color.set(light.skyColor);
  hemi.groundColor.set(light.grassColor);
}

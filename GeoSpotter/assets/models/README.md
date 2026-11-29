# Custom 3D models

Every POI kind and the player avatar use procedural placeholders by default. To use your own `.glb`:

1. Put the file here, for example `assets/models/tree.glb`.
2. In `js/config.js`, set the `model` of that kind (or of `PLAYER`):

   ```js
   nature: { label: 'Nature', color: '#3fbf5f', asset: 'tree', model: 'assets/models/tree.glb', scale: 1 },
   ```

   The path is relative to `index.html`, so it works from the GitHub Pages subfolder.
3. Reload. If the file fails to load, the game logs a warning and falls back to the procedural asset.

## Authoring tips

- **Units and axes:** 1 unit = 1 m, Y up, and the model's origin at its base (the ground point). Blender's default glTF export (+Y up) is fine.
- **Size:** objects of about 4–9 m look right. Everything is multiplied by `CONFIG.RENDER.WORLD_SCALE` (2.4) and by the kind's `scale`.
- **Facing:** the avatar should face **−Z** (glTF "forward"). It is rotated to the player's heading.
- **Highlight colour:** name the material(s) that should turn `COLORS.POI_NEAR` when the player is in range so the name contains `Highlight`, for example `Highlight_Gem`. If no material has that name, all of them are tinted.
- **Performance:** keep each model under about 5k triangles with one or two materials. Up to `POI.MAX_RENDERED` (80) copies can be on screen.
- **Compression:** Draco or meshopt compression needs the matching decoder wired into `GLTFLoader`; plain `.glb` works out of the box.

## Free sources

- [Kenney](https://kenney.nl/assets): CC0, low-poly kits in a matching style.
- [Quaternius](https://quaternius.com): CC0 characters and nature packs.
- [Poly Pizza](https://poly.pizza): licences vary per model, so check each one.

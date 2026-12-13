# Phase 5.7.0A.2 · Building ground transparency

The cream bases were painted into largely opaque pixels in the source sprites. They were visible when compositing the PNGs directly on green, with no game layers, footprint overlays, or shadows. Resizing made the painted bases more conspicuous.

All 21 PNGs in the village building category were inspected. Seven required repair:

- `house_grey`
- `house_grey_lean_to`
- `house_red_banana`
- `house_red_garden`
- `house_teal_flowers`
- `house_teal_garden`
- `carpenter_workshop`

The original PNGs remain in `assets/packs/village-final/buildings/`. The reproducible repair writes derived PNGs to `buildings-grounded/`. It restricts alpha reduction to individually mapped ground regions and uses foundation exclusions to retain light stone details. The derived sprites retain their original RGB, dimensions, crop geometry, IDs and anchors.

The registry selects the repaired images for the shared runtime and Studio thumbnails. The shared ground pass adds a soft, world-space contact shadow tied to the sprite position, scale and ground anchor. Night lighting shades it with the terrain. Map documents and player saves retain their existing data.

All 227 automated tests passed. Matched captures from the playable renderer compare an overview and a representative house at 1×, 1.5× and 2× in daylight and at night. The daylight detail uses a wider camera than the night detail, and each before-and-after pair uses identical framing.

Changed files include the registry, seven derived PNGs, `dev/tools/repair-building-ground.py`, `src/scenes/visual-packs.js`, `src/scenes/world-lighting.js`, `src/scenes/world-art.js`, the Studio thumbnail loader and the script versions in `index.html`.

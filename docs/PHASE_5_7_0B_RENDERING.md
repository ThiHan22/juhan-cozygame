# Phase 5.7.0B · Village rendering prototype

The Visual Environment inspector section is available in the permanent local [World Studio](http://127.0.0.1:4431). The prototype uses the existing Village Road around the pond and orchard, including the garden house, stilt home, mango, banana, coconut and bamboo. It leaves the authored map geometry and placement records intact. Farmyard My Home remains available as the scale reference.

## Review workflow

1. Open **Inspector → Visual Environment** and select **Frame prototype**. Studio positions the camera and adds a test Juju on a route checked by the village pathfinder.
2. Switch **Original** and **Enhanced** at the same zoom and preview light. Select **Daylight**, **Sunset** or **Night**. The toolbar light selection mirrors the inspector.
3. **Walk Juju** demonstrates the normal grounded gait and foreground occlusion. Pause or scrub **Juju’s route position** to inspect a specific frame. The route is available when the current draft allows safe passage.
4. Adjust shadows, sunlight direction, wind, terrain detail, and foreground transparency. Sliders preview during adjustment and create one undo step when committed. **Lightweight rendering** uses static vegetation and streamlined shadows. **Reset settings** restores Original and the default parameters and can be undone.
5. **Save draft** persists the visual settings. **Play draft** uses those settings with the same renderer and separate save slots. A selected light preset overrides Village Road preview lighting. **Draft game clock** follows the actual game clock in Play Draft and displays daylight in Studio.

## Renderer integration

| Concern | Integration |
| --- | --- |
| Pipeline and camera | The existing Canvas 2D pipeline projects authored terrain and scenery, then shadows and the depth-ordered world, then atmosphere and local light. Studio and Play Draft both call `HouseArt.dynamic`. The viewport retains one world transform and the HTML HUD stays fixed. |
| Registry, anchors and collision | Existing approved atlas and sprite bounds supply the images. Ground effects follow the painted anchor and compiled uniform scale. The renderer reads collision and interactions from the compiled map. |
| Grounding | Cached radial masks supply soft contact and cast shadows. Sunset casts are longer. Original per-object shade is suppressed where enhanced shading takes over. The existing character footprint remains aligned to the feet. |
| Vegetation | Object ID and species vary the wind. Horizontal bands move in the upper canopy and the lower portion retains its exact original placement. Cached alpha-matched tint masks add canopy shading. Reduced motion and Lightweight leave the canopy still. |
| Depth | The existing depth graph and viewport culling still order buildings, characters, foliage and fences. A later-drawn foreground sprite can soften briefly when its painted bounds overlap the active character or focused resident. |
| Terrain and lighting | Detail softly varies existing grass and dirt shading within the dry terrain mask. World scenery keeps the same transform. Approved residential windows, porch lamps and night atmosphere use the existing lighting passes. |
| Data | Optional validated visual settings are stored in the world draft. Earlier documents retain the original defaults. Enhanced effects require the Studio or isolated draft preview and the prototype viewport. |

## Limitations

- Directional shadows approximate sprite footprints. Pillars, stairs and canopies have no separate geometry or shadow-layer artwork. Foliage in fallback artwork remains still in Enhanced.
- Foreground transparency uses a depth-ordered overlap rectangle, so a wide roof or canopy can soften near transparent parts of its sprite.
- The test Juju and route controls are Studio-only. Play Draft uses the actual playable character and the current draft layout.
- Desktop Safari WebDriver required Safari’s **Allow Remote Automation** setting. Physical iPad performance remains unverified. The tablet comparison uses Chrome’s landscape iPad emulation on the desktop host.

## Verification

The baseline passed **229/229** tests. The final suite passed **234/234**, including five checks for schema and preview gating, rendering bounds, shadow anchors and scale, wind and cache limits, and foreground depth. Desktop Chrome verified matched screenshots under three lighting presets, a close-up, live controls, undo/redo, draft reload and rendering in an actual Play Draft save. The isolated server was restarted against the same draft store for the restart check.

## Performance

Each sample measured 180 warmed frames in a fresh headless Chrome context on the same Apple Silicon Mac, at an identical camera within each viewport. Draw time measures CPU submission to Canvas 2D. Frame interval uses animation-frame timestamps. Memory estimates retained decoded village textures, terrain, lighting, effect masks and the main canvas. Browser heap, GPU allocations and other browser caches are outside the estimates.

| Viewport | Light | Mode | Draw p50 / p95 (ms) | Frame p50 / p95 (ms) | Tracked memory (MiB) | Effect cache (KiB) |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Desktop | Daylight | Original | 1.6 / 2.2 | 16.7 / 16.7 | 47.27 | 0 |
| Desktop | Daylight | Enhanced | 1.6 / 2.4 | 16.7 / 16.7 | 47.72 | 463 |
| Desktop | Daylight | Enhanced · Lightweight | 1.6 / 2.3 | 16.7 / 16.8 | 47.30 | 32 |
| Desktop | Night | Original | 1.9 / 3.1 | 16.7 / 16.7 | 49.33 | 0 |
| Desktop | Night | Enhanced | 2.4 / 2.9 | 16.7 / 16.8 | 49.78 | 463 |
| iPad emulation | Daylight | Original | 1.3 / 2.3 | 16.7 / 16.7 | 50.07 | 0 |
| iPad emulation | Daylight | Enhanced | 1.8 / 2.9 | 16.7 / 16.8 | 50.52 | 463 |

Lightweight retained 32 KiB of shadow stamps versus 463 KiB of effect masks in full Enhanced. Desktop daylight draw medians were 1.6 ms in all three modes. At night Enhanced took an additional 0.5 ms at the desktop median. The emulator results reflect the same Mac and cannot measure a physical iPad.

Visual approval is pending. The prototype is available for review through Studio and Play Draft.

## Changed files

- **World Studio** — `dev/world-studio/index.html`, `dev/world-studio/studio.css`, `dev/world-studio/studio.js`, `dev/world-studio/validation.cjs`
- **Game entry, settings and runtime** — `index.html`, `src/main.js`, `src/systems/environment-preview.js`, `src/systems/village-document.js`
- **Shared rendering** — `src/scenes/environment-effects.js`, `src/scenes/outdoor-art.js`, `src/scenes/village-art.js`, `src/scenes/village-terrain.js`, `src/scenes/world-art.js`, `src/scenes/world-lighting.js`
- **Regression tests and project records** — `tests/environment-preview.cjs`, `CHANGELOG.md`, `ROADMAP.md`, `TASKS.md`, `TEST_REPORT.md`, this report

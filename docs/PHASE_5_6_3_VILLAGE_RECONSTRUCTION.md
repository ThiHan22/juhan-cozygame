# Phase 5.6.3 · Master Village Reconstruction

The rebuilt Village Road follows the approved [layout reference](<../asset_Imports new/3632ffbd-9bf3-480d-bb68-f18afaa5c52a.png>). It uses individual approved art, continuous ground and water geometry, and the existing isometric camera. The former corridor is recoverable from Git commit `4358588`.

## Layout and navigation

| Measure | Result |
|---|---:|
| Projected canvas | 3,400 × 2,020 world px |
| Logical navigation bounds | 104 × 94 tiles |
| A* navigation lattice | 325 × 294 cells at 0.32 tile |
| Area inside the authored land outline before water and collision | 4,113.73 tile² |
| Standing area reachable from My Home | 2,915.69 tile² |
| Disconnected standing area | 0 tile² |

The area check samples points every 0.25 tile and verifies each connection with the player's normal radius and segment collision. The reachable area is about 2.93× the approximately 995 tile² of usable land in the original 44 × 30 village.

School, market and shops lead around the pond to the original village services and three residential clusters. The upper and lower bridges cross the stream, and the dock and stairs connect to the riverbank. The water renderer and collision builder share the same bank vertices. Bridge and landing endpoints come from the supplied V3 sprite contacts. The existing depth sort still orders walls, props and actors. Bridge rails draw in front of characters on the deck.

The Farmyard entrance and all three scene IDs remain stable. Local portals activate through explicit interaction and land at checked arrivals in the same scene. An older Village Road position is retained if it can still be occupied, with My Home as the fallback. The dock shares the existing fishing rod, cast state, inventory and save path with the farm pond.

## Browser and texture measurements

| Check | Result |
|---|---:|
| Desktop Chrome normal gameplay, median / p95 frame interval | 16.7 / 17.8–18.5 ms |
| Desktop Chrome normal gameplay, median / p95 scene draw time | 1.1–1.5 / 1.8–1.9 ms |
| Routes from My Home to all 21 tested targets | 0.3–30.0 ms observed, usually under 8 ms |
| Staged PNG requests when starting in the house | 0 |
| Unique staged PNG paths touched through the village overview | 45 |
| Retained village sprites at normal framing | 40 · 25.55 MiB estimated RGBA |
| All placed village sprites after overview | 42 · 30.32 MiB estimated RGBA |
| Ground tile surfaces at normal framing / overview | 23.94 / 26.51 MiB estimated RGBA |

Draw timing covers world scenery, terrain and depth-sorted objects in two 99-frame warm desktop Chrome samples. The earlier corridor report recorded 0.9–1.2 ms median draw time across its three districts. Raster estimates exclude temporary source decoding, browser caches, GPU overhead and other game textures. Visible sprites load lazily, retain their native aspect ratios and are sampled to at most three pixels per world unit. Runtime sprite retention uses a 32 MiB budget and terrain tiles have a separate 18-tile cache.

The overview captures the live renderer at a 0.66 export scale, with the game’s zoom limits preserved. Both bridges crossed with desktop clicks in the actual game without loading screens. A local residential portal, Village Road–Farmyard round trip and Farmyard–House round trip passed. A river cast saved and reloaded through the playable interface. Chrome iPad emulation passed one-finger pan, pinch with a fixed HUD, and tap-to-walk across the upper bridge. A physical iPad and Safari were unavailable.

## Asset checks and handoff

The registered `vegetable_market.png` decoded at 1,272 × 979 and displayed in the gallery and west market. The gallery now shows ground and contact markers after image decoding, removing the marker-only state while lazy images load. The browser run recorded zero unexpected errors or missing paths.

The curved-road and flowing-river sprites and all 11 lighting cuts remain quarantined. Textured roads and continuous water cover the layout without those cuts. The existing resident roles and working animation sequences stay in place. Approved static portraits for other villagers remain in the catalogue for their own integration phase. Phase 5.6.4 remains pending visual approval.

## Changed files

- Layout, navigation and interactions · [village-layout.js](../src/systems/village-layout.js), [scenes.js](../src/systems/scenes.js), [village-life.js](../src/systems/village-life.js), [fishing.js](../src/systems/fishing.js), [main.js](../src/main.js)
- Renderer and asset loading · [village-terrain.js](../src/scenes/village-terrain.js), [village-art.js](../src/scenes/village-art.js), [world-art.js](../src/scenes/world-art.js), [world-scenery.js](../src/scenes/world-scenery.js), [outdoor-art.js](../src/scenes/outdoor-art.js), [visual-packs.js](../src/scenes/visual-packs.js), [index.html](../index.html)
- Developer gallery · [village-assets.html](../dev/village-assets.html), [village-assets.css](../dev/village-assets.css), [village-assets.js](../dev/village-assets.js)
- Regression tests · [day1.cjs](../tests/day1.cjs), [viewport.cjs](../tests/viewport.cjs), [village-assets.cjs](../tests/village-assets.cjs)
- Project records · [ROADMAP.md](../ROADMAP.md), [TASKS.md](../TASKS.md), [CHANGELOG.md](../CHANGELOG.md), [TEST_REPORT.md](../TEST_REPORT.md)

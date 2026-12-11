# Phase 5.6.5 · Navigation, camera and player movement

## Behavior

- The click handler now accepts the village’s real logical bounds, including negative x coordinates. A dry blocked tap can snap to a standable point within 0.75 tile. A tap into deep water cancels the previous route and rejects the destination. Routes are replaced immediately and can replan once if obstructed during travel.
- Routed walking uses the remaining distance budget across each waypoint in the same frame. Keyboard movement retains obstacle sliding. The existing six-frame gait and shared idle anchors continue to use actual distance traveled, including with reduced motion.
- The Village overview fits the decorated play area. Normal framing remains 1× and maximum inspection remains 3×. At 1,440 × 900 the minimum was 0.534×. Panning and zooming let players scout without auto-follow pulling back mid-walk. Follow resumes on a new movement command or a focus or reset action. At full overview, the world camera also carries the river into the visible scenery margins.
- Tree collision follows measured trunk positions while canopy depth extends sideways. Houses now occlude players with their original opacity. Bridge rails composite once above the last visible deck actor. Both overland bridges, the dock and the steps retain the existing crossing geometry.
- Invalid Village Road saves first look for a safe point within two tiles, then fall back to My Home. Existing portal IDs, arrival points and save data use the same format.

## Measurements

| Measure | Phase 5.6.4 | Phase 5.6.5 |
|---|---:|---:|
| Logical dimensions | 104 × 94 | 104 × 94 |
| Connected standing area | 2,864.00 tile² | 2,867.81 tile² |
| Disconnected standing area | 0 | 0 |
| Normal Chrome frame interval, median / p95 | 16.7 / 18.2 ms | 16.7 / 17.7 ms |
| Live overview Chrome frame interval, median / p95 | No live overview | 16.7 / 18.2 ms |
| Normal scene draw time, median / p95 | 1.5 / 2.4 ms | 1.2 / 1.9 ms |
| Normal / overview decoded sprite estimate | 26.09 / 30.87 MiB | 26.09 / 30.87 MiB |
| Staged village PNGs at house startup | 0 | 0 |

Area measurements use a 0.25-tile flood with normal player clearance. The revised trunks recover approximately 3.81 tile². The scene cache retains a 4.43 MiB river margin raster only after it is first shown. The usual terrain tile estimates remain 23.94 MiB at normal framing and 26.51 MiB at overview. These estimates exclude browser and GPU overhead.

The 21 measured interaction approaches completed route searches in 0.3–6.1 ms. On the same village geometry, 15 warm west–east and return route searches measured 8.8 ms median and 18.7 ms p95 with the original per-search allocation. The reusable workspace measured 9.8 ms median and 17.8 ms p95 in that run. This is a small browser sample.

## Validation

The pre-change suite passed 188/188. The final suite passed 194/194. Added regression coverage includes the negative logical edge, wet destinations, field-house entrances, both travel directions on deck centerlines, invalid-save recovery, consecutive route searches, canopy ordering, camera projection and the distinction between a mouse drag and a tap.

Actual desktop gameplay reached a negative-coordinate point with a click, replaced a moving route three times, rejected a pond tap, and passed a portal without activating it. Both players went through six distinct gait frames in each direction and returned to idle. Thihan’s walk test used reduced motion. Both bridges crossed in both directions without loading. The continuous bridge walk measured a 16.8 ms median frame interval and 17.6 ms p95 over 112 sampled intervals. The stable sample after rapid route replacement measured 16.7 ms median and 17.7 ms p95.

Chrome’s iPad emulation verified one-finger pan without a walk, pinch zoom without character movement, a fixed HUD, and a tap-to-walk crossing. Pan and pinch measured 16.7 ms median and 20.1 ms p95 over 175 sampled intervals. Portal travel, existing shop panels, and reloading a river fishing cast also passed in Chrome.

Safari was installed, but its WebDriver session was unavailable because remote automation was disabled. Physical iPad testing was unavailable. The Mohinga and vegetable-market baked sign issues remain open for visual polish.

## Changed files

- Camera and player · [viewport.js](../src/ui/viewport.js), [main.js](../src/main.js), [index.html](../index.html)
- Routes, restoration and collisions · [world.js](../src/systems/world.js), [scenes.js](../src/systems/scenes.js), [village-layout.js](../src/systems/village-layout.js)
- Rendering · [depth.js](../src/scenes/depth.js), [world-art.js](../src/scenes/world-art.js), [village-terrain.js](../src/scenes/village-terrain.js)
- Regressions · [day1.cjs](../tests/day1.cjs), [engine-foundation.cjs](../tests/engine-foundation.cjs), [viewport.cjs](../tests/viewport.cjs)
- Project records · [ROADMAP.md](../ROADMAP.md), [TASKS.md](../TASKS.md), [CHANGELOG.md](../CHANGELOG.md), [TEST_REPORT.md](../TEST_REPORT.md)

NPC integration awaits approval.

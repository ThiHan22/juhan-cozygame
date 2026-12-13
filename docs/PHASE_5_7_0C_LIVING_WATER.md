# Phase 5.7.0C · Living water and bridges

## Audit and implementation

- Village Road's approved water grain is baked into cached terrain tiles. Its original animated highlights were localized to a few fixed sites. The new layer draws moving currents over that grain using cached cross-sections of each authored water polygon. The stream follows the bends, the main river moves more slowly along the bank, and ponds use overlapping rings. The Farmyard pond uses its existing water outline.
- Existing daylight, golden hour and moonlight passes still provide the water lighting. The shared renderer clips new highlights and fishing ripples to water. Lotus and lily sprites move slightly around their published anchors. Bridge supports, docks, boats and shore props contribute water disturbances without changing their positions.
- Both existing bridge PNGs contain the deck, railings and supports in one image. Their calibrated contacts already place feet on the deck plane. The renderer reuses the existing authored rail guides to clip a bounded foreground band, paints the rest before actors, and paints the band after the last actor on the deck. Resident sprites now participate as well as player draw callbacks. No vertical offset is added to character art.
- Existing navigation already joins both banks through each deck corridor. The ground-tap check now distinguishes water from the walkable bridges, dock and stairs. Routes, collision radii, speeds and fishing item logic remain shared with the game.
- **Inspector → Visual Environment → Water & Bridges** provides area settings and per-body overrides for Village Road and Farmyard. The bridge overlay marks the corridor, both entrances, center route and foreground rail guide. Existing collision overlays remain available. Water edits use the existing draft history and runtime bootstrap. Original keeps the previous water appearance. Lightweight drops the animated lily drift and draws fewer surface marks. Reduced motion freezes water phases.

## Verification

The prior full baseline passed **251/251**. The baseline rerun passed all 249 enabled tests with two browser tests skipped by configuration. The final run enabled both browser tests and passed **255/255**. Four new tests cover the water schema and settings inheritance, curved current geometry, static and lightweight behavior, both bridge corridors and blocked water taps.

Desktop Chrome verified Juju and Thihan crossing both bridges in both directions through the real Play Draft click-to-move controls. Juju reversed direction mid-bridge. Actual Play Draft captures cover daylight, sunset and night. Thihan walked onto the dock and used the existing fishing marker to cast. The browser also rejected a ground click in the river. Water settings survived Undo, Redo, save, browser reload and Play Draft. Chrome iPad emulation verified pinch zoom and one-finger panning on an expanded 136 × 114 layout. The desktop and tablet checks used isolated data. No draft was published.

| Chrome viewport | Median draw before → after | P95 draw before → after | Median frame interval before → after |
| --- | --- | --- | --- |
| Desktop | 3.7 → 3.9 ms | 4.0 → 4.4 ms | 16.7 → 16.7 ms |
| Landscape iPad emulation | 3.0 → 3.4 ms | 3.6 → 3.9 ms | 16.7 → 16.7 ms |

Each timing uses 180 warmed frames at matched camera positions per viewport on the same Apple Silicon Mac. Draw times measure CPU submission to Canvas 2D. Physical hardware tablet performance is unverified.

## Artwork and verification limits

The approved bridge art supplies a flattened rear rail, deck, supports and shadows. The foreground band uses the existing artwork silhouette and guide. Independent rail posts, support shadows and a separate rear-rail sprite would require a layered transparent export with the same deck contacts and anchors. The resident pathfinder and draw path share the player bridge geometry. The recorded crossings use Juju and Thihan rather than a scheduled NPC trip. Night reflections use the existing dock and bridge lighting anchors.

## Changed files

- Water settings and map integration · `index.html`, `src/systems/water-settings.js`, `area-layout.js`, `village-document.js`, `village-layout.js`, `src/main.js`
- Water, bridge and lighting renderer · `src/scenes/living-water.js`, `world-art.js`, `outdoor-art.js`, `village-art.js`, `world-lighting.js`, `night-lighting.js`
- World Studio · `dev/world-studio/index.html`, `studio.js`, `validation.cjs`
- Tests and records · `tests/living-water.cjs`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `TEST_REPORT.md`, this report

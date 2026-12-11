# Phase 5.6.4 · Village decoration

Village Road follows the [approved composition reference](<../asset_Imports new/3632ffbd-9bf3-480d-bb68-f18afaa5c52a.png>) on the established 104 × 94 logical map. The decoration pass adds household garden beds, field workyards, market frontage, school and monastery forecourts, and a planted My Home entrance. Eight small planted beds are visual scenery. Named gathering positions keep space available around the market, school and neighborhood lanes for future residents.

Approved soil, grass, road and sandy-bank texture samples share the existing tiled renderer. Dirt spurs and planted shore clusters follow the existing world projection. The pond, stream, river and V3 deck contacts preserve their geometry. Smaller flowers, grass and shore plants are passable. Trees, fences, benches, the farm cart prop and other large objects use collision footprints.

## Before and after

| Measure | Phase 5.6.3 | Phase 5.6.4 |
|---|---:|---:|
| Logical map bounds | 104 × 94 tiles | 104 × 94 tiles |
| Connected standing area | 2,915.69 tile² | 2,864.00 tile² |
| Buildings excluding the market entrance gate | 32 | 32 |
| Placed vegetation instances | 205 | 259 |
| Placed props and structures including the market gate and crossings | 21 | 81 |
| Visible static instances at the normal central frame | 205 | 300 |
| Sprite memory at normal framing | 25.55 MiB | 26.09 MiB |
| Sprite memory at overview | 30.32 MiB | 30.87 MiB |
| Desktop Chrome frame interval, median / p95 | 16.7 / 17.8–18.5 ms | 16.7 / 18.2 ms |
| Desktop Chrome scene draw, median / p95 | 1.1–1.5 / 1.8–1.9 ms | 1.5 / 2.4 ms |
| Approved village PNG requests before entering the village | 0 | 0 |

The flood uses 0.25-tile samples and checks each connection with normal player-radius collision. Solid props account for the 1.8% reduction in sampled standing area. All sampled standing ground remains connected. Visibility counts use static sprite bounds and exclude moving actors. Memory figures estimate retained RGBA rasters. Terrain cache memory stays at 23.94 MiB at normal framing and 26.51 MiB at overview. Warm desktop timing used 99 frames at 1× gameplay framing. The overview made 57 unique approved PNG requests, including terrain samples. Sprite rasters remain within the existing 32 MiB budget.

## Validation

The pre-change suite passed 186/186 and the final suite passed 188/188. The added checks cover every house approach, reserved gathering spots, dry ground under solid props, and passable vegetation. Both bridges and the dock and stairs passed direct segment checks. A blocked approach and a wet tree anchor found during development were corrected. No unresolved navigation issue was found in the measured routes.

Desktop Chrome crossed both bridges without loading, used the local and home portals, opened U Htun’s Workshop, Ma Thida’s Tea Shop and the Village Market, and reloaded a dock cast. Chrome iPad emulation passed pan, pinch, the fixed HUD and tap-to-walk over the upper bridge. The run recorded zero unexpected browser errors or missing texture paths. Physical iPad and Safari were unavailable.

The screenshot set includes the overview, the live central gameplay frame, market, school, all three residential areas, My Home, monastery, pond, field houses, both bridges, the river dock and a side-by-side overview. The large area views use the playable renderer at 1.55 export scale.

## Artwork review

Physical shop signs retain their supplied Burmese lettering. The Mohinga and vegetable market plaques have irregular joined letterforms that need a native-speaker proofread before they can be considered verified. The tea, rice and snack plaques, grocery packaging, market gate, workshop, school and monastery were checked visually. The lettering remains baked into the supplied sprites. Curved Road, Flowing River and the 11 lighting cuts remain quarantined.

## Changed files

- Placement and painting · [village-layout.js](../src/systems/village-layout.js), [village-terrain.js](../src/scenes/village-terrain.js), [index.html](../index.html)
- Regression tests · [day1.cjs](../tests/day1.cjs)
- Project records · [ROADMAP.md](../ROADMAP.md), [TASKS.md](../TASKS.md), [CHANGELOG.md](../CHANGELOG.md), [TEST_REPORT.md](../TEST_REPORT.md)

Phase 5.6.5 awaits visual approval.

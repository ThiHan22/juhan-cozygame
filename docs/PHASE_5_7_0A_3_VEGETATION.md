# Phase 5.7.0A.3 · Legacy vegetation and asset consistency

The mixed style came from two active paths. Village Road already uses approved `village-final` cutouts for its decorative trees and props. Its harvestable trees and the Farmyard still use `stylized-tropical-atlas.png`, a square-cell PNG atlas. A simple procedural bush substitutes while the atlas loads. The resource icons layered on top and on the ground are drawn and cached by `PlantResourceArt`.

The audit traced the runtime pack and village-final registries, the approved Nature, Terrain and Roads, Village Props and Bridges and Docks packs, the older environment pack, and the House, Farmyard and Village Road map and rendering paths. School, monastery, market and field areas are part of Village Road. Their modern compounds and built-in plants did not need a sprite swap. The house interior has its own procedural potted plants and is outside the outdoor replacement rollout.

| Legacy visual and source | Approved match | Runtime disposition |
| --- | --- | --- |
| Padauk and yellow-flowering Padauk, atlas | No species-matched cutout | Retain the atlas, including seasonal resource overlays. The yellow flower bush is a different plant. |
| Banana, atlas and historical environment PNG | `nature/banana`, `banana_cluster` | Farmyard scenic banana uses approved art. Studio can use either sprite for ready fruit. Both have fruit painted in, so non-ready harvest states retain the atlas. |
| Coconut palm, atlas and historical environment PNG | `nature/coconut`, `coconut_small` | Farmyard scenic palm uses approved art. Ready-state replacement is available in Studio. Depleted states retain the atlas. Toddy palms are a different species. |
| Mango, atlas and historical environment PNG | `nature/mango`, `mango_young` | Farmyard scenic mango uses approved art. Ready-state replacement is available in Studio. Depleted states retain the atlas. |
| Bamboo, atlas and historical environment PNG | `nature/bamboo`, `bamboo_large` | Farmyard bamboo uses the approved sprite. Both choices work for Village Road draft replacements. Shoots and materials remain separate resources. |
| Harvestable hibiscus, atlas | No verified hibiscus cutout with separate flower states | Retain its atlas and harvest visuals. Generic red and pink flowering shrubs are decorative. |
| Generic shrubs and flower accents, atlas | `nature/green_bush`, `yellow_flower_bush` and approved flowering bush variants | Use approved plants for generic shrub and flower rendering when decoded. Keep foliage already painted into building sprites. |
| Grass, verge dots, ground speckles and procedural rocks | `nature/wild_grass`, `tall_grass`, `fern`, `pebbles`, `mossy_rock`, `boulder` | Village Road already uses approved hand-placed cutouts. Keep the inexpensive procedural Farmyard ground texture and clearing marks, which cover a different role than individual objects. |
| Farmyard fences, gate and broken/repaired variants, procedural | `village-props/bamboo_fence`, `wooden_gate` | Village Road already uses the cutouts. Keep procedural Farmyard variants for both orientations and repair states. |
| Loose branches, stones, weeds, pots, bicycle, signs and approaches | `fallen_log`, `pebbles`, `clay_pots` and modern props only where equivalent | Keep functional Farmyard objects and original interactions. A fallen log is not the collectible branch pile. Village Road benches, wells, clotheslines and containers already use registered art. |
| Farm pond, banks, crossings and house-adjacent vegetation | Modern water/shore textures, plant cutouts and deck sprites | Village geometry already uses modern textures and art. The Farmyard keeps its existing procedural pond and crossing geometry. |

## Artwork gaps

- Padauk needs an identifiable hand-painted tree without attached blooms and detachable ready flowers. Hibiscus needs a verified bush with detachable flowers.
- Banana, mango and coconut need fruit-free versions with identical crop, perspective and foot alignment to their approved bearing sprites. That would let the same trunk and canopy stay on screen across ready, collected, fallen and expired states.
- Approved standalone bamboo shoots and material, fallen fruit and flowers can replace the existing item drawings in a later art pass. Current item IDs, quantities and stock behavior remain intact.
- Farmyard fence art needs compatible orientations and broken/repaired variants, with an open and closed gate if the gate is included. Comparable interior flowers and farm cleanup props are future art work.

## Replace Asset workflow

Select an unlocked object or Shift-select a group in World Studio and choose **Replace Asset**. Choose selected objects or all matching unlocked instances within Village Road. The dialog shows both appearances and the object count before confirmation. A bulk change is one undoable operation. **Save draft** and **Play draft** use the existing workflows.

Compatibility groups restrict replacements to related approved visuals. Resource species, stable IDs, positions, scale, authored collision and interaction offsets stay on the logical object. Source-pixel anchors are recalculated from the replacement art, and source-pixel light apertures use the replacement template. Draft compilation rebuilds collision, depth ordering and interaction targets. Critical services, crossings, portals and locked objects are excluded. Draft replacement is currently for Village Road. Farmyard inherits the shared decorative rendering changes.

## Verification

- Full suite passed **228/228**, including a new replacement regression and the existing harvest and save compatibility tests.
- Desktop Chrome replaced ten decorative bamboo instances in one confirmation, undid and redid the operation, replaced one harvestable bamboo separately, and saved and loaded the resulting map in the actual playable preview.
- The replaced resource site yielded two shoots and one bamboo material. A second harvest on the same day was rejected, the harvested state reloaded from a preview slot, and the next morning restored the ready state.
- Median Studio draw time was approximately **1.5 ms before** and **0.7 ms after** in one matched-camera check. This sample shows no observed regression and is too small to establish a general speedup.
- Verification used an isolated draft and playtest slot. Phase 5.7.0B remains paused.

Changed files include the VillageDocument compiler, Farmyard plant metadata, outdoor and village renderers, Studio Inspector HTML/CSS/JS, cache tokens in `index.html`, and `tests/world-studio.cjs`.

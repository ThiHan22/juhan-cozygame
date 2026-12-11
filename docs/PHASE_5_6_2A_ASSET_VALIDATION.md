# Phase 5.6.2A · Asset Repair V3 validation

**15 replacements staged, 2 held.** The approved registry now has **127 staged sprites**. The 112 sprites from Phase 5.6.2 retain their files and IDs. All 17 previous versions and all V3 candidates remain in their original source folders. None of the previous quarantined versions is selected for gameplay. The nine-pack history is recorded in the [Phase 5.6.2 report](PHASE_5_6_2_ASSET_VALIDATION.md).

[Compare all 17 repairs in the developer preview](../dev/village-assets.html) · [Registry inventory](village-asset-inventory.csv)

## Review decisions

All 17 manifest candidates decoded as PNGs with real alpha and matched their declared dimensions. I compared the previous, supplied, and reviewed versions on checkerboard, light, and dark backgrounds. A candidate passing the PNG and alpha checks could still fail on clipped artwork, foreign fragments or usable connectors. Seven replacements passed as supplied. Eight approved replacements and both held candidates were recut from the two supplied source sheets at their native pixel size. The recuts isolate the connected sprite and retain its original RGBA pixels. The tool records the source sheet, crop rectangle and hashes. No source file was edited.

| Candidate | Decision | Findings |
| --- | --- | --- |
| Market gate | Staged as supplied | The opening is transparent and the timber gate has no lettering. Keep the pillars clear of the walking lane. |
| Field house | Staged as supplied | The left-edge fragment is gone. The stilt feet and lean-to remain visible for collision placement. |
| Large wooden bridge | Staged as supplied | The previous edge fragments are gone. Both stair mouths and the full deck are visible. |
| Small wooden bridge | Staged as supplied | The neighboring foliage is gone. Both end landings are visible. |
| Boat dock | Staged as supplied | The lower stray fragment is gone. The attached boat is part of this static image. The separately staged Myanmar boat is available for interactions. |
| Riverside stairs | Staged as supplied | The upper fragment is gone and both landings are present. The water apron needs to be blended into the placed shoreline. |
| Double palm | Staged as supplied | The extra right-hand foliage is gone. Register at the shared root. |
| Rain tree | Staged from source recut | Restored the clipped right canopy. Anchor at the trunk and allow canopy overhang. |
| Fallen log | Staged from source recut | Removed the neighboring canopy at left. The body and roots are intact. |
| Cobblestone | Staged as a standalone paving inset | Recut the full diamond. Repeat seams still need matching. |
| Muddy puddle | Staged as a standalone decal | Removed the edge fragments and recovered the full perimeter. |
| Straight road | Staged as a standalone strip | Recut both verge ends. Width and contact positions still need matching to the road kit. |
| Curved road | **Held** | The recut removes the stray sliver. The two dirt-road mouths measure approximately **115 and 185 px** across in the recut. A single uniform scale cannot match both to the straight-road connector. Supply a curve with consistent mouth widths, or retain the procedural bend. |
| Lantern | Staged from source recut | Removed adjacent ox and foliage. Warm color is confined to the painted panes. Live glow belongs to the later lighting phase. |
| Bullock cart | Staged from source recut | Restored the clipped rear ox head and removed edge fragments. The oxen and cart form a static composition. |
| Flowing river | **Held** | The recut restores the clipped bank. Irregular bank ends, foam, rocks and lily pads leave visible breaks when the piece is repeated or joined to the sandy bank. Supply matched repeat segments and shoreline masks, or retain procedural water for continuity. |
| Sandy riverbank | Staged as a standalone shore patch | The recut excludes the neighboring stream fragment. The irregular foam edge still needs blending into continuous water. |

**13 assets remain quarantined.** Both held replacements and their previous versions are available for comparison. The other 11 are the existing Lighting pack entries. They stay excluded. Dynamic sunlight, environmental shadows, warm indoor nighttime lighting, and water reflections belong to Phase 5.6.9.

Staged artwork was compared with Buildings V2 for timber, roof perspective and scale. The three-background review showed no visible checkerboard, opaque background or unwanted outer glow on the approved cuts. The new ground markers, bridge mouths, dock contacts and stair landings are visual estimates in source pixels. Actual walking widths, collision, shoreline blends and scale relative to the playable characters require testing in the reconstructed map.

## Master village reference

Use [3632ffbd-9bf3-480d-bb68-f18afaa5c52a.png](../asset_Imports%20new/3632ffbd-9bf3-480d-bb68-f18afaa5c52a.png) as the design reference. The identical copy under `references/` is preserved. The reference calls for the large school compound (`village-final/buildings/school_large`) in the upper-left, market at left, a wide pond left-center, My Home upper-center, residential clusters in the middle and lower-left, field houses lower-center, the stream and two wooden bridges at right, and the large monastery compound (`village-final/buildings/monastery_large`) and residential area toward the right. The wide river runs along the bottom with a boat, dock and clickable area portals. The image is linked only in developer tools and documentation.

## Texture budget and testing

The 127 staged sprites total **53.37 MiB on disk** and an estimated **131.45 MiB decoded RGBA** if all were loaded together. The 15 repairs add **13.12 MiB on disk** and **33.46 MiB decoded**. The large wooden bridge alone is approximately **5.15 MiB decoded**. These estimates exclude GPU overhead. All 127 staged textures have unique paths. The normal game requests none of this extension.

- Complete baseline suite **183/183 passed**. Post-repair suite **184/184 passed**, including source hashes, runtime registration, quarantine, and layout reference separation.
- `python3 dev/tools/validate-village-assets.py --check` regenerated the audit in memory and verified the generated outputs against the untouched inputs.
- Chrome decoded **188 distinct image paths** across the registry, repairs, source art and layout. All 17 browser comparisons displayed their three versions under each backdrop. Playable Chrome passed House → Farmyard → Village Road → Farmyard, inventory, and an isolated version-28 save reload with 612 coins and the original Village Road coordinates. Startup and travel produced zero missing texture paths, page errors or staging requests.
- Phase 5.6.3 is awaiting approval. The validated assets can be trialed against the approved layout. Use existing roads and water where the held connector art is needed, and validate the new anchors and bridge crossings in the browser before placement is finalized.

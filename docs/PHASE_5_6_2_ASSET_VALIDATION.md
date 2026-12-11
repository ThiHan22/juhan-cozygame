# Phase 5.6.2 · Village asset validation report

This is the Phase 5.6.2 baseline. See the [Phase 5.6.2A repair report](PHASE_5_6_2A_ASSET_VALIDATION.md) for the current staging decisions.

Buildings V2 is the master visual reference. The nine approved packs were audited in place under `asset_Imports new/`. Outdated packs were excluded. The current village still uses its existing art, map, interactions and save format.

[Developer preview](../dev/village-assets.html) · [Per-file validation inventory](village-asset-inventory.csv)

## Pack results

“Staged” means the sprite passed this file and visual audit and is available to the existing renderer through its registry. Ground registration, placement and any animation behaviour still require scene-level checks. "Reference" covers contact sheets and original composite artwork.

| Approved pack | Imported images | Sprite candidates | Staged | Quarantined | Reference |
| --- | ---: | ---: | ---: | ---: | ---: |
| NPC_V2 | 19 | 18 | 18 | 0 | 1 |
| SweetHome_Animals | 21 | 20 | 20 | 0 | 1 |
| SweetHome_Bridges_Docks | 8 | 7 | 3 | 4 | 1 |
| SweetHome_Buildings_V2 | 21 | 21 | 19 | 2 | 0 |
| SweetHome_Lighting | 12 | 11 | 0 | 11 | 1 |
| SweetHome_Nature | 32 | 28 | 25 | 3 | 4 |
| SweetHome_Terrain_Roads | 16 | 14 | 10 | 4 | 2 |
| SweetHome_Village_Props | 16 | 14 | 12 | 2 | 2 |
| SweetHome_Water_River | 8 | 7 | 5 | 2 | 1 |
| **Total** | **153** | **140** | **112** | **28** | **13** |

Every manifest candidate resolved to a decodable PNG with alpha. Declared dimensions matched the files where provided. NPCs were 384 × 512 and animals 384 × 384, as specified in the pack READMEs. The inventory records actual dimensions, alpha bounds, clear and near-opaque pixel counts, ground hints, file hashes and per-file findings. It distinguishes intentional references from undeclared sprites. No unexpected standalone files or duplicate manifest IDs were found.

No byte-identical or decoded-pixel duplicates were identified across the approved images or against same-size images in the existing asset directories. The small and large building variants are distinct artwork and keep individual IDs. The registry can reuse one path for future byte-identical files.

## Quarantine

| Pack | Asset IDs | Finding and fix |
| --- | --- | --- |
| Bridges and docks | `large_wooden_bridge`, `small_wooden_bridge`, `boat_dock`, `riverside_stairs` | Detached fragments at the crop margins. Recut from the preserved sheet and mark deck mouths or landing positions. |
| Buildings V2 | `market_gate`, `field_house` | The gate opening has a village street baked into it. The shelter includes a stray orange strip. Request an isolated gate and recut the shelter. |
| Lighting | All 11 sprites | The source has a baked checkerboard and the pack describes approximate removal. The crops retain problems such as broad pale matte, adjacent artwork, opaque painted terrain, baked scenery, or combined prop and light layers. Supply isolated translucent overlays with clean falloff. |
| Nature | `double_palm`, `rain_tree`, `fallen_log` | Detached foliage or grass from neighboring crops. Recut with a clean margin. |
| Terrain and roads | `cobblestone`, `muddy_puddle`, `straight_road`, `curved_road` | Detached fragments or cut edges. Recut and publish paired connector positions and tile footprints. |
| Village props | `lantern`, `bullock_cart` | Detached slivers outside the silhouettes. Recut before registering ground contacts. |
| Water and river | `flowing_river`, `sandy_riverbank` | Neighboring artwork on the river or a faint gray matte in the riverbank padding. Recut and check shore transitions on dark and light backgrounds. |

The preview provides checkerboard, dark and daylight backdrops to expose opaque fragments and fringe. The per-file inventory names each affected lighting sprite and describes its individual issue. **55 staged sprites** have visible alpha touching an outer pixel at the audit threshold. These are tight crops to check at placement or atlas boundaries. No margin, alpha, palette or artwork was altered by the importer.

## Ground registration, scale and perspective

- The candidates contain **38 source pixel hints**, **21 normalized building hints**, and **81 estimated silhouette bases** where the source omitted an anchor. All staged registrations are labeled provisional. The shared NPC hint is near the standing feet, and the farmer and boatman have painted grounding below their feet. Animal hints register the sprite base. Birds, butterflies and fish may need separate flight or waterline pivots. No animation frames were supplied for the new characters or animals.
- Use the Buildings V2 roofs, foundations and doorway widths to calibrate each placement. Compare scale with Juju and Thihan at 1×, establish the front and back footprint edges, and test player clearance around stairs and props. The large school and monastery are compound pieces. Shop fronts are brighter and several have manifest sign-review flags. Check Burmese lettering and daytime and nighttime palette against the smaller homes.
- The terrain pieces use a broadly compatible isometric view. Their raised sides, differing crop sizes and unavailable connector metadata prevent treating them as guaranteed repeat tiles. The staged road and water cuts are suitable for standalone review. Test joins and repeat them under all orientations actually used before defining a road or stream kit.
- The `bamboo_bridge`, `fishing_platform`, `lotus_pond` and `reed_pond` are available for placement trials. Establish a bridge crossing line, shore contacts and water depth separately from their visible silhouettes.

## Registry and texture costs

Staged PNGs are byte-for-byte copies under `assets/packs/village-final/`. Entries use `village-final/<category>/<manifest_id>` and the original `SweetHomePackData.assets` schema. The extension is loaded by the developer preview. Gameplay entry and texture loading are unchanged. References and quarantined originals stay in the source folders, which are excluded from deployment.

The staged PNGs total **40.24 MiB on disk** and an estimated **97.98 MiB decoded at four bytes per pixel** if loaded all at once. This estimate excludes mipmaps, GPU allocation overhead and duplicate browser surfaces. Buildings account for **43.48 MiB decoded**, and each 1536 × 1024 compound is **6 MiB**. For later placement, load only used sprite IDs, prioritize visible districts, and profile memory on target devices before considering derived size tiers or atlases. The developer preview filters by category and lazy-loads the visible card images.

With Pillow available, run `python3 dev/tools/validate-village-assets.py --check` to revalidate metadata and generated output without writing files. Omit `--check` to regenerate the dedicated registry extension, developer data, CSV and byte-preserved runtime copies.

## Test results and readiness

- The initial baseline encountered seven absent tracked legacy environment files, including the required village atlas manifest. Restoring the exact tracked bytes cleared that startup and test blocker. The recovered baseline passed **181/181** automated tests.
- Following integration, **183/183** automated tests passed. The new checks verify stable registry IDs, unchanged prior entries, shared lookup, correct registered files and dimensions, byte-preserved copies, and separation of quarantined files and previews from gameplay.
- Local Chrome decoded all **153** preview and source image paths at their recorded dimensions. Preview category filters, audit statuses, background and anchor controls passed. Playable Chrome completed House → Farmyard → Village Road → Farmyard, opened shared storage, and reloaded an isolated version-28 fixture with 612 coins and its original Village Road coordinates. The smoke test recorded zero unexpected errors, missing paths, or requests for staged assets.
- Phase 5.6.3 is awaiting approval. The staged set can support placement trials after sign, anchor, footprint, seam and memory checks. Use the existing scene lighting while corrected overlays are pending. Quarantined art requires replacement cuts or separate layers before use.

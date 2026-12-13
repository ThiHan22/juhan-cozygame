# Phase 5.7.0B.1 · Global World Studio and background repair

The approved Enhanced renderer is the default outdoors. **World rendering** in the game’s Display settings retains Original and Lightweight. Published area settings keep their saved visual parameters. Indoor views use the existing cutaway renderer and lighting. Local Play Draft can preview a different time of day without advancing the gameplay clock.

## Area architecture and editing

World Studio runs through the existing launcher at [127.0.0.1:4431](http://127.0.0.1:4431). The Area menu follows the existing runtime scene IDs. My Home is an overview of the same house used by all interior views.

| Area | Runtime map | Editing |
| --- | --- | --- |
| Village Road | `road` | Existing map, asset, resident, animal, lighting and terrain tools plus Background Manager. |
| Farmyard | `garden` | Move compatible trees, fences, storage, sheds, production equipment and the coop. Scale compatible scenery numerically or with corner handles. Place, replace, duplicate or remove compatible decorative sprites. Paint grass and dirt surfaces and edit authored path widths and points. Safely adjust portal interaction anchors near their fixed entrances. |
| My Home | `house` | Whole-house preview and house-wide lamp intensity. |
| Living Room, Bedroom, Kitchen, Laundry, Bathroom | Existing regions in `house` | Move compatible furniture and storage, place compatible decorative furniture, and adjust room lighting. Clothing, cooking, bed, sitting and bathroom routines continue to use the original world and stable IDs. |

The existing Village Road store remains the root store. Farmyard, Home and room drafts use independent stores under `areas/<area>/`. The server composes the selected Play Draft with published data for the other areas. Each area has its own draft revision, undo and redo, import and export, route checks, version history, backups, restore and local publication. Unsaved edits survive switching areas within the open Studio tab. Save a draft to keep it across refresh or restart. Play Draft uses separate gameplay save slots per area. Browser QA used a temporary store.

Critical moves ask for confirmation and run navigation checks before the draft changes. Checks include porch and village arrivals, equipment access, room passages, cooking, bathroom access, storage and both sleep and sofa positions. Published authoring changes retain stable IDs. Player equipment placement records continue to take precedence where they already exist.

## Background and Padauk artwork

The former Village Road backdrop was `assets/environment/village/road-panorama.webp`, drawn by `src/scenes/world-scenery.js`. The oversized trees, palms and bamboo are painted into that scene. Village Road now reuses `assets/environment/village/horizon.webp` from the approved mountain artwork, layered over world-anchored grassland using the approved terrain texture. The existing river, pond, roads, buildings, and playable vegetation are preserved. The legacy panorama is available in the Background Manager for comparison.

**Inspector → Visual Environment → Background** provides image import and preview, uniform scaling, positioning, horizon alignment, haze, brightness, saturation, edge blending, visibility and reset. The toolbar offers Daylight, Sunset and Night. Imported artwork is decoded and stored as a bounded image in the area document so exports and versions remain portable. The renderer uses the actual image aspect ratio and one world transform. Large imports may be downsampled or encoded as JPEG when WebP is unavailable.

The Padauk asset is **`village-final/nature/padauk_bloom`**, drawn by `roadside-tree` in the approved village when flowering. The exact transparent file is [padauk_bloom.png](../assets/packs/village-final/nature-review/padauk_bloom.png). It is **842 × 470** with a catalog anchor at **482, 464**. The rocks and vegetation around the visible roots are baked into those pixels. The approved layout had no separate registry prop immediately under that Padauk to remove. The delivered source copy is byte-identical to the archive and runtime file.

A clean Padauk needs an artist-edited transparent PNG on the same canvas with the same root anchor and scale. Keep the trunk, branches, leaves, blossoms and roots and remove stones and ground cover beyond the roots. Independent rocks, shrubs and grasses remain available in the Studio library. The existing flowering, harvesting and regeneration behavior stays linked to each tree’s stable object ID.

## Protected or unsupported operations

- Crop plots, ownership, machine queues and inventory are controlled by the gameplay save. Farmyard surface edits are visual and preserve the crop lattice, collisions and pathways used by gameplay.
- The cottage, pond, structural floor and walls, bathroom privacy geometry, stoves, sinks and the coordinated dining group have fixed dependencies. The Studio protects their footprints. Functional furniture and equipment offer position edits where their interactions can follow safely. The existing authored artwork for fixed fixtures supplies their visual scale.
- New scenery buildings are decorative. New portals, rooms, production facilities and crop plots require their normal gameplay systems. Studio can adjust existing compatible interaction anchors.
- Screenshots and hardware measurements use desktop Chrome. Tablet checks use Chrome iPad emulation on the same host.

## Verification and evidence

The full automated suite passed **241/241** tests, preserving the 234-test baseline and adding seven area, persistence, rendering preference and background tests. Desktop browser verification loaded the real Play Draft game for all eight entries. It confirmed draft isolation, local route validation, independent edits, artwork import, undo and redo, and draft persistence after reload and a server restart. Version publication and backup/restore were verified using synthetic test data. All existing owner drafts and the live publication were left untouched.

## Performance

Measurements use 180 warmed frames per mode in fresh desktop Chrome contexts on one Apple Silicon Mac. The viewport and camera matched in every sample. Draw time measures Canvas 2D submission. Tracked retained memory includes the main canvas, terrain, decoded village textures, lighting and effect canvases. Browser heap and GPU allocations are outside the estimate.

| Rendering | CPU draw p50 / p95 (ms) | Frame interval p50 / p95 (ms) | Scenery canvas (MiB) | Tracked retained memory (MiB) |
| --- | ---: | ---: | ---: | ---: |
| Legacy backdrop | 3.8 / 4.2 | 16.7 / 16.8 | 6.00 | 71.42 |
| Original effects | 1.4 / 2.4 | 16.7 / 16.8 | 3.76 | 68.67 |
| Enhanced | 3.8 / 4 | 16.7 / 16.8 | 3.76 | 69.18 |
| Lightweight | 1.6 / 3.7 | 16.7 / 16.8 | 3.76 | 68.70 |
| Enhanced at night | 4.7 / 5.2 | 16.7 / 16.8 | 3.76 | 71.23 |

The new backdrop reduces the scenery cache by **2.24 MiB**. Enhanced effects retain about **522 KiB** in this view. Lightweight retains **32 KiB** for environment masks.

## Changed files

- **Studio server and editor** — `dev/world-studio/index.html`, `studio.css`, `studio.js`, `area-editor.js`, `server.cjs`, `modules/world.cjs`, `validation.cjs`, `preview-slot.js`
- **Scene data and state** — `src/systems/area-layout.js`, `environment-preview.js`, `village-document.js`, `world.js`, `scenes.js`, `options.js`, `save.js`
- **Rendering and game entry** — `index.html`, `src/main.js`, `src/ui/entry.js`, `src/scenes/environment-effects.js`, `outdoor-art.js`, `village-art.js`, `village-terrain.js`, `world-art.js`, `world-lighting.js`, `world-scenery.js`
- **Tests and records** — `tests/world-studio-areas.cjs`, `CHANGELOG.md`, `ROADMAP.md`, `TASKS.md`, `TEST_REPORT.md`, this report

# Sweet Home 5.7.0E.2 · Living NPC foundation

## Runtime

All 18 registered residents can use the same controller. A resident walks only after their world document selects **Animated when complete**, all four directions contain six distinct frame references, a ground anchor is valid, and all referenced PNGs load. The approved static image serves as the idle pose and as the fallback while artwork is incomplete or unavailable. No walking artwork was supplied during this phase.

The controller uses the existing logical tile navigation, swept collision checks and acceleration/braking function. Its configurable movement rate in tiles/s is independent of the clip’s rate in FPS. Direction follows the actual displacement with tolerance around diagonals. Residents yield to the player, keep passable footprints and hold during conversation or approach. Routes use named clock phases, authored home/workplace points or ordered waypoints. Bounds reject out-of-area routes, including intermediate path points. Bridge decks and portal entrances are protected as routine stops. A blocked route retries twice with staggering, then holds position until another phase. The default phase targets are home, workplace, a route through waypoints, then home. The existing Farmyard visitor and service targets keep priority.

Configured residents enter the shared dynamic depth graph. Their render entries are culled with fresh bounds. Rendering reuses road occlusion, foreground transparency, bridge deck projection and the existing foreground rail pass. Screen hit areas follow the rendered feet while stable service points continue to support access to shops. Idle art is the existing approved still, so a selectable facing controls the authored walk cycle and does not create a new directional idle illustration.

The resident settings live in the Village Road document alongside existing placement metadata. Undo/redo, local draft saves, JSON exports, and Play Draft use that same document. NPC motion positions are transient. On reload the controller starts at the configured placement and follows the current saved clock phase. There is no player save format migration.

## World Studio workflow

Select Ko Phone in **Find a placed object** and open **NPC Movement & Routine**. The Inspector provides position, spawn, home, workplace, associated building, service point, waypoints, bounds, facing, walk speed, FPS and one destination choice per clock phase. Coordinates in this panel are Village Road projection pixels. Bounds are `[x, y, width, height]`. The phase selector and overlay show the route and ground anchor. The clip canvas previews the selected imported direction and shows the original still while that direction has no assigned clip.

To assign artwork, select the direction, confirm the files are approved for that resident, and choose six PNGs. The Inspector orders them by the direction and numbered filename and checks completeness before assigning them. **Apply properties** commits the assignment to draft history. **Save draft** persists it. **Play draft** opens the isolated game. Unapplied clips can be cleared or discarded by leaving the selection. Imported PNGs are stored byte-for-byte under the local World Studio data directory in `npc-frames/`, keyed by SHA-256. Map JSON contains references to those originals. A map transferred to a new store needs the corresponding PNGs reimported. Imported sequences preview independently in Studio even while the playable resident is stationary.

## Ko Phone artwork order

| Direction | Required files |
| --- | --- |
| SE · front right | `ko_phone_se_01.png` through `ko_phone_se_06.png` |
| SW · front left | `ko_phone_sw_01.png` through `ko_phone_sw_06.png` |
| NE · rear right | `ko_phone_ne_01.png` through `ko_phone_ne_06.png` |
| NW · rear left | `ko_phone_nw_01.png` through `ko_phone_nw_06.png` |

**Total: 24 new walking cels.** Use a 384 × 512 non-interlaced 8-bit RGBA PNG canvas, a clear alpha border, and a common pixel anchor **(192, 496)**. Keep the planted foot on the baseline and preserve the approved head wrap, curly hair, shirt, checked longyi, body proportions and scale. Author each direction and preserve accessory orientation. The intended loop uses alternating contact, compression and passing poses. Frame numbering follows playback order. Starting defaults are **1.65 tiles/s** and **8 FPS**. Ko Phone’s existing still remains the idle asset. Each file can be up to 850 KB.

The importer checks PNG dimensions, RGBA pixel data, a transparent outer border, the requested direction, indices 1 through 6, distinct byte hashes and a valid common anchor. Pose quality, foot placement within the supplied grid and visual continuity need review against the actual drawings. The approved runtime pose is at [Ko Phone’s original cutout](../assets/packs/village-final/npc/ko_phone.png).

## Verification and remaining work

The full suite passed **269/269** with both World Studio browser regressions enabled. The seven targeted regressions cover clip naming and validation, stationary fallback, four-direction headings, phase routing, acceleration and stopping, independent playback, interaction hold, obstacle and bounds checks, dynamic depth, original PNG retention, and persistence through a reopened store and Play Draft.

Isolated Chrome testing configured Ko Phone, checked undo/redo, enabled the anchor and route overlay, rejected a one-frame import, saved and reopened the draft, and loaded it in Play Draft. His ID and dialogue target position stayed stable with incomplete artwork. Publication status remained the approved base. Actual rendered Ko Phone locomotion and visual continuity await the approved 24 frames.

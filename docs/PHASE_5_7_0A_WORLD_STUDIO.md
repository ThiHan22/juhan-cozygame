# Phase 5.7.0A · Sweet Home World Studio

World Studio edits a versioned overlay of the approved 104 × 94 Village Road. It uses the game’s isometric renderer, art registry, camera, terrain textures, collision index, pathfinder and Phase 5.6.9A lighting. The approved village remains the source for the normal game.

The separate [Git publishing workflow](WORLD_STUDIO_GIT_PUBLISHING.md) covers repository maps, backups and the GitHub Desktop → Vercel deployment path.

## Run locally

From the game repository, run this command with Node.js installed.

```sh
node dev/world-studio/manage.cjs open
```

The desktop app and command open [World Studio](http://127.0.0.1:4431/). The separate [local playable game](http://127.0.0.1:4432/) is read-only. The project store is `.world-studio/`. Pass `--port`, `--play-port` and `--data-dir` for an isolated workspace. The manager accepts `restart` and `stop` for the same project and store.

## Controls

| Task | Control |
| --- | --- |
| Find or place a sprite | Search the approved asset library. Drag a sprite onto the map, or select it and click the map. NPC and animal cards select existing identities for repositioning. |
| Select and move objects | Click the sprite or choose its ID in **Find a placed object**. Drag the object to move it. Shift-click to select a group. |
| Pan, zoom and align | Drag empty ground or use **Pan**. Use **Overview**, +, − or Ctrl/⌘ + wheel. Turn on half-tile snapping when needed. |
| Edit a building | Apply position, uniform scale, solid state and depth in the inspector. Expand **Footprint and anchors** for collision, entrances, service positions and NPC standing points. Source anchors are PNG pixels. Building attachment offsets are local logical tiles. |
| Edit a resident or animal | Change its standing position, home, spawn, interaction point, waypoints, allowed area or associated building. Existing service identity and dialogue stay with the same resident. |
| Edit terrain | Choose **Terrain** and a dirt road, grass boundary, pond shoreline, stream or river bank. Drag a control point or Shift-click to append. For a new road, click two points. Use walkable grass and blocked-area brushes for local collision changes. |
| Edit a crossing | Select the bridge, dock or stairs. Inspect its near and far points and deck half width in **Footprint and anchors**. |
| Resize | Set north, south, east or west tile offsets in **Map boundaries**. The offsets follow the isometric logical axes. The projection origin and IDs stay fixed. A shrink requires confirmation and validation. |
| Inspect layout and lighting | Use the layer toggles for footprints, collisions, bridges, portals, interactions, connected and disconnected ground, and light anchors. Choose Daylight, Sunset or Night. **My Home reference** opens the actual Farmyard render for scale comparison. |
| Manage edits | Use Undo, Redo, Duplicate, Delete and Lock in the toolbar or inspector. Ctrl/⌘ + Z undoes, Ctrl/⌘ + Shift + Z redoes, Ctrl/⌘ + D duplicates and Ctrl/⌘ + S saves. |
| Test and publish | Click **Validate**, then **Play draft**. Choose **Load Game → Load Slot 1** for the separate Village Road playtest slot. Use **Publish locally** only after review. **Versions** loads saved drafts, imports and exports JSON, and restores retained publications. |

## Publishing and compatibility

The editor and playable server bind to loopback on separate ports. The editor verifies request origin and a session token for writes. The playable server rejects editor routes and all writes. Production serves the standard game entry, and the deployment excludes `dev/`. World documents are separate from player saves. Draft playtests use a separate slot key inside the isolated playable origin.

Publication checks both directions of each bridge, dock and stair route, and paths from the Farmyard to services, portals and fishing. The editable draft remains separate from the active local version. Publishing and restoring require explicit confirmation. Each publish or restore writes an atomic record with prior versions retained. Existing valid player coordinates stay in place. The game relocates invalid coordinates to safe nearby ground or the Farmyard arrival. The local publication workflow does not deploy a release.

## Scope and known limits

- NPC and animal home, waypoint and allowed-area metadata are available for future schedules. Current poses, behavior, trades and friendship are preserved. Spawn changes can place a resident or animal when no explicit standing point is set.
- The editor reports potential foreground occlusion using painted bounds. This is a review aid. Publish requires clear navigation, with non-blocking placement warnings shown separately.
- Footprints use the engine’s axis-aligned logical rectangles. Approved sprites have no authored rotation or mirror metadata for their collision, art and interactions. Studio uses uniform scale.
- The existing terrain uses textured shapes. Boundary expansion extends terrain without stretching scenery or moving buildings. Lighting overrides use the revised evening and night passes. A painted window or fixture still constrains where an aperture can convincingly appear.
- Static water, actor animation, bridge occlusion, art proportions, crowded placements and movement-speed tuning remain the follow-up visual polish work.

## Verification and performance

The existing baseline passed **213/213**. The final suite passed **222/222**, including document schema, stable IDs, scaled collision and entrances, relocated resident service points, expansion in all four directions, negative navigation rows, bridge checks, unsafe save positions, and draft save isolation.

Desktop Chrome verified dragging and scaling a house, moving a resident, placing and deleting a tree, undo and redo, locking, duplication, connected-ground overlays, road editing, draft save and reload, JSON import and export, and the real game preview. The first house placement blocked the Village 1 portal, and validation prevented publication. After repositioning the house, the expanded **110 × 97** draft passed all **23** critical route and crossing checks. The isolated server published the test version and restored the approved version. Requests to read or mutate Studio state through the playable server were rejected, and the preview wrote to its own save key.

Measured in desktop Chrome at 1540 × 950, with 180 frames per Studio view. The edited view included terrain and navigation overlays.

| View | Median frame interval | P95 frame interval | Median draw | P95 draw |
| --- | ---: | ---: | ---: | ---: |
| Approved overview | 16.7 ms | 16.8 ms | 1.4 ms | 2.6 ms |
| Expanded draft | 16.7 ms | 16.8 ms | 2.6 ms | 2.9 ms |

The successful browser validation took about **1.28 seconds** including the HTTP round trip. Both views reported about **32.67 MiB** of retained sprite textures. The expanded overview used **25.49 MiB** of cached terrain and **4.43 MiB** for the river margin.

Phase 5.7.0B remains paused for owner review.

## Changed files

- Editor · `dev/world-studio/index.html`, `studio.css`, `studio.js`, `server.cjs`, `validation.cjs`, `preview-slot.js`
- Runtime · `index.html`, `src/systems/village-document.js`, `village-layout.js`, `scenes.js`, `world.js`, `village-npcs.js`, `village-life.js`, `save.js`
- Rendering · `src/scenes/world-art.js`, `village-terrain.js`, `depth.js`, `world-lighting.js`, `night-lighting.js`
- Tests and documentation · `tests/world-studio.cjs`, `README.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `TEST_REPORT.md`, this report

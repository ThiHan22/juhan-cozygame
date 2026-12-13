# Phase 5.7.0B.2 · Horizontal Flip

Select a compatible object in World Studio and use **Flip Horizontal** beside the scale controls. Shift-click compatible objects to flip them together. **Reset orientation** restores the original orientation. The edit previews immediately and participates in Undo and Redo. Existing duplication carries the orientation when the object is eligible for duplication.

The optional `flipX` document field remains false by default for earlier drafts and saves. It is carried by draft and version storage, JSON export and the same runtime compilation used by Studio, Play Draft and the locally published game. The renderer reflects existing artwork around the ground anchor. The isometric reflection exchanges the logical axes of the footprint and transforms linked points around that same anchor. Readable signage, travel gates, crossings and fixtures with separate directional gameplay anchors are protected. Decorative gates can be flipped. Farmyard and interior editing retain their existing workflows.

## Verification

- The permanent macOS launcher opened the updated Studio at port 4431. Chrome verified a house, a village fence, a bench, a harvestable tree, a Farmyard fence and an indoor table. Browser checks covered scale and anchor retention, Undo, Redo, Reset orientation, duplication and Play Draft. Verification used in-memory edits and preserved the permanent draft and publication revision.
- The suite passed **251/251** tests, including 246 existing tests and five new tests for collision geometry, protected artwork, resident positions, local area documents and night lighting.
- No artwork was generated or modified.

## Changed files

- Studio · `dev/world-studio/studio.js`, `area-editor.js`, `panels.js`
- World documents and interaction anchors · `src/systems/village-document.js`, `area-layout.js`, `plant-resources.js`
- Renderer and light masks · `src/scenes/world-art.js`, `outdoor-art.js`, `village-art.js`, `world-lighting.js`, `night-lighting.js`
- Tests and documentation · `tests/world-studio-mirror.cjs`, this report

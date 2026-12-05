# World camera

The garden uses the game’s bounded canvas camera, a 2,420 × 1,436 art surface, and a starting view centered on the homestead. Village Road frames the larger village and allows bounded exploration of its side lanes. While walking, the selected character draws the camera smoothly back toward the safe interior of the frame. Camera follow pauses during drag and pinch gestures. Interaction markers stay anchored to the projection during pan and zoom.

- Desktop: click to move or use WASD or arrow keys. Drag the world or scroll on either axis to pan. Pinch on the trackpad or hold **Ctrl** while scrolling to zoom around the pointer. **+** and **−** zoom, **0** resets the overview, and **Focus Character** centers the active outdoor character at the current zoom.
- Touch: tap ground or objects, drag with two fingers to pan, pinch to zoom, and tap portraits to switch characters. The same actions work in portrait and landscape.
- Touch panning uses the pair’s centroid and zoom uses the distance between the two contacts. One mode locks after crossing its movement threshold. A camera gesture suppresses the resulting click. Build Mode uses the same guarded canvas input. The world-target calculation converts viewport coordinates through the current camera and isometric projection.

The Home Farm and Village Road draw separate Hpa-An-inspired panoramas in the world canvas before terrain and buildings. Each painting loads on its first scene visit and keeps the same camera transform as the map. Its edges blend into world-space sky and grass that extend past the map boundaries. The HUD stays fixed and scenery has no hit targets.

Wheel events normalize pixel, line and page deltas before panning. A trackpad pinch reported both as a native gesture and as Ctrl+wheel uses one input stream. Camera listeners handle world input only, so Inventory, shops, Settings and other panels scroll normally.

Navigation uses the map boundaries and solid footprints for water, trees, buildings, fence sections and uncleared obstacles. The doorway and road gate retain their existing transitions.

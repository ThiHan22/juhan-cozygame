# World camera

The garden uses the game’s bounded canvas camera, a 2,420 × 1,436 art surface, and a starting view centered on the homestead. Village Road frames the larger village and allows bounded exploration of its side lanes. While walking, the selected character draws the camera smoothly back toward the safe interior of the frame. The camera stays still while the player drags or pinches. Interaction markers stay anchored to the projection during pan and zoom.

- Desktop: click to move, use WASD or arrow keys, drag to pan, or scroll with the wheel or trackpad. On Village Road the vertical wheel zooms around the cursor. Use **+** and **−** to zoom, or **0** to reset the overview. **Focus Character** centers the active outdoor character at the current zoom.
- Touch: tap ground or objects, drag with two fingers to pan, pinch to zoom, and tap portraits to switch characters. The same actions work in portrait and landscape.
- Touch panning uses the pair’s centroid and zoom uses the distance between the two contacts. One mode locks after crossing its movement threshold. A camera gesture suppresses the resulting click. Build Mode uses the same guarded canvas input. The world-target calculation converts viewport coordinates through the current camera and isometric projection.

The Home Farm draws the Hpa-an panorama in the world canvas before terrain and buildings. Its projected position stays constant and its transform matches the house and ground at every pan and zoom. The panorama’s edges blend into the continuous sky and terrain. It has no hit targets. Village Road uses its green terrain and the HUD stays fixed across both scenes.

Navigation uses the map boundaries and solid footprints for water, trees, buildings, fence sections and uncleared obstacles. The doorway and road gate retain their existing transitions.

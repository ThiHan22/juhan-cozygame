# Phase 5.7.0A.4 · Nature assets and Studio scaling

## Nature mapping

The source is the approved SweetHome_Nature_Review_Pack.zip. The original ZIP and existing game sprites remain available. The runtime copies preserve aspect ratio. A detached fleck above the coconut and isolated stray alpha pixels beside the hibiscus were cleaned locally. The other three PNGs were copied byte for byte.

| Approved asset | Functional use | Decorative use |
| --- | --- | --- |
| Padauk bloom | Ready-to-harvest Padauk | Place as a blooming tree |
| Hibiscus bloom | Ready-to-harvest hibiscus | Place as a blooming shrub |
| Mango without fruit | Harvested, fallen and expired mango. Ready uses the approved bearing sprite | Place as fruitless scenery |
| Banana without fruit | Harvested, fallen and expired banana. Ready uses the approved bearing sprite | Place as fruitless scenery |
| Coconut without fruit | Harvested, fallen and expired coconut. Ready uses the approved bearing sprite | Place as fruitless scenery |

Market and inventory logic use the original resource records. The map still contains the existing object IDs, collision data and plant types. Placing a library sprite creates decoration. Replacing the appearance of an existing harvestable plant preserves its harvest interaction. Bamboo retains its separate shoot and material art.

The paired fruiting and depleted artwork is drawn at a shared projected height and per-asset ground anchor. The mango canopy becomes wider and rounder after harvesting. The banana fronds change angle and spacing. The coconut’s crown and trunk lean change most visibly. The artist can improve continuity with matching fruit and fruitless poses. Padauk and hibiscus still use their previous non-ready poses because the pack supplies blooming art only.

## Scaling

Select an unlocked environmental object in Village Road. Use **Uniform scale**, the slider, or drag a corner handle. The slider and handles preview without rebuilding navigation. Release commits the change once and rebuilds collision and depth sorting from the draft geometry. The group slider and corner handles apply one proportional factor to the selected objects around their individual ground anchors. **Vary scale ±15%** uses the entered seed and stable object IDs, and **Reset scale** restores the authored sizes. The editing range is 0.25×–3×. Existing saved numeric scales load as before. Fixed gates, crossings, residents and animals are outside the new controls.

## Verification

- Baseline passed 228 tests and the updated full suite passed 229 tests.
- Chrome placed all five PNGs, tested 0.5×, 1×, 1.5×, 2× and 3×, dragged a corner, proportionally resized two selected objects, applied seeded variation, reset, and checked undo and redo. Restarting the isolated Studio server preserved the saved draft.
- An isolated playable draft loaded a replacement. Its mango, banana and coconut harvests yielded 3, 3 and 2 respectively. Duplicate collection was rejected, harvested phases reloaded from a preview slot, and the following morning restored availability.
- A matched 1500 × 960 Studio overview sampled 180 frames per configuration. The previous visual path and revised nature path both measured 16.7 ms median frame interval and 1.4 ms median drawing time. This is an isolated desktop comparison.
- Visual evidence includes an actual renderer comparison at a shared foot line and a Studio demonstration recording.

Changed files include the five nature PNGs, the village asset catalog, outdoor and village renderers, the World Studio Inspector and styles, village layout and document compiler, script cache tokens, and the village asset and Studio tests. The owner’s draft and publication were outside the verification environment. Phase 5.7.0B remains paused.

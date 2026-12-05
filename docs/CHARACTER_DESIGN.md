# Juju and Thihan character design

Image 1 is authoritative for identity. Image 2 guides activity poses and expressions. Image 3 records the rendering reference supplied with the request. The original three attachments are byte-for-byte copies under `assets/references/characters/`.

| Character | Identity to preserve |
| --- | --- |
| Juju | Dark pigtails with warm ties, rounded face, circular cheek decoration, white short-sleeved blouse, rust-red Myanmar htamein and bare feet |
| Thihan | Short dark hair, small round facial features, muted teal short-sleeved shirt, dark blue Myanmar longyi, green front waist knot and bare feet |

The neutral image cutouts retain the original contours and colors. The rear Thihan cutout corrects the waist knot repeated in the source turnaround. The in-world rig uses the same front and rear heads, a drawn side silhouette, and joined illustrated sleeves. Juju and Thihan keep their original gameplay and save IDs `juju` and `thithi`.

## Phase 5.2 world artwork

Juju and Thihan use six-frame outdoor walking sequences in all four isometric directions. The bag is part of those illustrations. The outdoor idle art uses the exact front and rear views and reflects the supplied three-quarter idle where the opposite view is absent. The existing bag-free indoor gait uses the original rig.

Sweeping, mopping, doing dishes, washing laundry, hoeing, planting, watering, refilling and tomato harvesting use reviewed authored frames where available. Rear hoeing and watering and directional collection have still poses. Cooking, seated dining, sitting, sleeping and reactions use the supplied single poses. The active fishing sequence chooses artwork for cast, wait and bite or reel. The live line and bobber attach to the rendered rod tip. Seated and sleeping illustrations are clipped around the body so the existing chairs, sofa, pillows and bed retain their positions and depth.

The game continues to select visual poses from its existing activities. Privacy, routing and occlusion use the original scene rules. Open `dev/characters.html` with the local game server to inspect the source pose, applied frame and ground anchor.

## Phase 5.3 live animation

The live resolver switches between idle, walking, working, carrying, sitting, sleeping, eating and reactions. Outdoor walking selects one of four supplied six-frame clips from actual displacement. At normal walk speed the clip plays at 8 fps, with one scale per character and each frame's feet aligned to the ground. The supplied bag-free standing pose is used for south-facing indoor idle. North-facing indoor idle and indoor locomotion use the existing rig. Alternate wardrobe palettes use the same supplied clips with garment-only tint masks.

Quick housekeeping uses the same activity elapsed time as its progress indicator, including pause and save restoration. The four-frame farm actions fit the completed interaction window. Tools are drawn as part of the supplied frame or by the fallback rig. The original household and farm rules still determine the tool, result and work duration. Tea has a prepared seated visual state for a future interaction.

See the [missing artwork report](ANIMATION_ARTWORK_GAPS.md) for specific directions, frame counts and available fallbacks.

## Runtime files

| Path under `assets/characters/{juju,thihan}/` | Contents |
| --- | --- |
| `idle/front.png`, `idle/back.png` | Transparent 512 × 512 standalone identity cutouts |
| `idle/head-front.png`, `idle/head-back.png` | Transparent 256 × 256 head layers for the shared rig |
| `emotions/{neutral,happy,laughing,excited,surprised,thinking,worried,sad,embarrassed,tired,angry,in-love}.png` | Transparent 256 × 256 portraits without printed labels |
| `activities/{sleep,happy,excited,laughing,surprised,worried,sad,angry}-face.png` | Transparent 256 × 256 expression layers for the rig |

Previous standalone SVGs and PNGs remain in `assets/` as backups. The portrait and sprite crops pad the source at its native pixel resolution. The references with printed scenery and titles are kept out of the runtime image manifest.

On macOS, regenerate the crop assets from the game root with the SDK toolchain.

```sh
clang -Wall -fobjc-arc -framework Foundation -framework ImageIO -framework CoreGraphics dev/tools/extract-characters.m -o /tmp/sweet-home-extract-characters
/tmp/sweet-home-extract-characters
```

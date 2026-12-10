# Juju and Thihan character design

Image 1 is authoritative for identity. Image 2 guides activity poses and expressions. Image 3 records the rendering reference supplied with the request. The original three attachments are byte-for-byte copies under `assets/references/characters/`.

| Character | Identity to preserve |
| --- | --- |
| Juju | Dark pigtails with warm ties, rounded face, circular cheek decoration, white short-sleeved blouse, rust-red Myanmar htamein and bare feet |
| Thihan | Short dark hair, small round facial features, muted teal short-sleeved shirt, dark blue Myanmar longyi, green front waist knot and bare feet |

The neutral image cutouts retain the original contours and colors. The rear Thihan cutout corrects the waist knot repeated in the source turnaround. The in-world rig uses the same front and rear heads, a drawn side silhouette, and joined illustrated sleeves. Juju and Thihan keep their original gameplay and save IDs `juju` and `thithi`.

## Playable character animation

Idle, walking and carrying use the same approved head artwork, wardrobe colors, clothing geometry and ground origin in the house, farmyard and village. Walking selects one of four isometric facings from actual displacement and advances six contact, passing and swing poses at 8 fps at normal walk speed. Stopping returns to a standing pose in the last facing. The separate shoulder-bag accessory is worn outdoors. The supplied full-body walking and standing illustrations are available from the source-art toggle on the local `dev/characters.html` preview.

Juju and Thihan use the approved Gentle Smile with curved eyes and a closed mouth. Juju’s approved head preserves thanaka and yellow ponytail ties. Thihan’s approved head has rounded, short hair with a small irregular fringe and clear cheeks. The existing cooking pose remains the reference for Thihan’s clothing and body. Normal authored activities use registered smile overlays that keep the existing body, tool and furniture geometry. Reactions use a separate state and expire after about 2.4 seconds. Low energy and urgent hunger can show a need expression. Alternate wardrobe colors apply to the common body and use clothing-only masks for authored work frames.

Both characters can double-tap empty ground in the farmyard or village to run at 1.6 times walking speed. Each supplied eight-frame sheet plays at 11 fps. Juju’s sheet faces south-east and Thihan’s faces south-west. The opposite facing reflects the authored sheet at the same scale and ground line. North-east and north-west use the existing rear-view body with keyed running steps. The run ends at the route destination, and changing clothes keeps the current outfit colors through the garment masks.

Sweeping, mopping, doing dishes, washing laundry, hoeing, planting, watering, refilling and tomato harvesting use reviewed authored frames where available. Rear hoeing and watering and directional collection have still poses. Cooking, seated dining, sitting and sleeping use the supplied single poses. Fishing selects artwork for cast, wait and bite or reel. The live line and bobber attach to the rendered rod tip. Seated and sleeping illustrations are clipped around the body so the existing chairs, sofa, pillows and bed retain their positions and depth.

Quick housekeeping uses the same activity elapsed time as its progress indicator, including pause and save restoration. The four-frame farm actions fit the completed interaction window. Tools are drawn as part of the supplied frame or by the fallback rig. The original household and farm rules still determine the tool, result and work duration. Tea has a prepared seated visual state for a future interaction.

See the [missing artwork report](ANIMATION_ARTWORK_GAPS.md) for specific directions, frame counts and available fallbacks.

## Runtime files

| Path under `assets/characters/{juju,thihan}/` | Contents |
| --- | --- |
| `idle/front.png`, `idle/back.png` | Transparent 512 × 512 standalone identity cutouts |
| `idle/head-front.png`, `idle/head-back.png` | Transparent 256 × 256 head layers for the shared rig |
| `emotions/{neutral,happy,laughing,excited,surprised,thinking,worried,sad,embarrassed,tired,angry,in-love}.png` | Transparent 256 × 256 portraits without printed labels |
| `activities/{sleep,happy,excited,laughing,surprised,worried,sad,angry}-face.png` | Transparent 256 × 256 expression layers for the rig |

Regenerate the approved head and running images with `dev/tools/extract-approved-locomotion.py` and the registered activity smiles with `dev/tools/build-gentle-mouths.py`.

Previous standalone SVGs and PNGs remain in `assets/` as backups. The portrait and sprite crops pad the source at its native pixel resolution. The references with printed scenery and titles are kept out of the runtime image manifest.

On macOS, regenerate the crop assets from the game root with the SDK toolchain.

```sh
clang -Wall -fobjc-arc -framework Foundation -framework ImageIO -framework CoreGraphics dev/tools/extract-characters.m -o /tmp/sweet-home-extract-characters
/tmp/sweet-home-extract-characters
```

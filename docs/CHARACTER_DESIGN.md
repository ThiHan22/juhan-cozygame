# Juju and Thihan character design

Image 1 is authoritative for identity. Image 2 guides activity poses and expressions. Image 3 records the rendering reference supplied with the request. The original three attachments are byte-for-byte copies under `assets/references/characters/`.

| Character | Identity to preserve |
| --- | --- |
| Juju | Dark pigtails with warm ties, rounded face, circular cheek decoration, white short-sleeved blouse, rust-red Myanmar htamein and bare feet |
| Thihan | Short dark hair, small round facial features, muted teal short-sleeved shirt, dark blue Myanmar longyi, green front waist knot and bare feet |

The neutral image cutouts retain the original contours and colors. The rear Thihan cutout corrects the waist knot repeated in the source turnaround. The in-world rig uses the same front and rear heads, a drawn side silhouette, and joined illustrated sleeves. Juju and Thihan keep their original gameplay and save IDs `juju` and `thithi`.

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

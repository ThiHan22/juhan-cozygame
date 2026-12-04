# Lucky and the pet sprite atlases

Lucky is a white terrier with a teal collar. The supplied sprite sheets now draw Lucky in the farmyard, cutscene and profile, and draw the brown stray during the rescue. The two unmodified dog sheets and the prop sheet are archived in `assets/references/pets/`.

| Source sheet | Original dimensions | Runtime frames | Atlas |
| --- | --- | ---: | --- |
| Lucky | 1261 × 1247 | 16 source poses plus one drinking variant | `assets/pets/lucky/sprites.png` |
| Stray dog | 1774 × 887 | 8 | `assets/pets/stray-dog/sprites.png` |
| Doghouse and accessories | 1536 × 1024 | 2 doghouses, 3 bowls and a ball | `assets/pets/doghouse/sprites.png` and `assets/pets/accessories/sprites.png` |

The extractor measures explicit silhouettes and foot anchors in the supplied images. It removes near-transparent matte pixels using the source alpha, preserving the white and cream fur. Every packed frame has transparent space around its edges. In the drinking variant, the embedded food bowl is removed to make room for the supplied water-bowl sprite.

`assets/pets/animations/manifest.js` defines the texture cells, anchors, scales, native facing and clip speeds. The renderer reuses four RGBA textures. Lucky’s front and rear walks are mirrored horizontally for four world directions. The rescue uses the stray’s charge, halt, bark, turn and retreat poses. The red ball appears during an active Play interaction. At three friendship hearts, Lucky shows his supplied joyful expression and a stronger play bounce.

The two doghouse art states share a footprint, and the curl-up sprite is clipped to the repaired doorway at Lucky’s usual resting point. Bowls on the farm reflect the saved food and water states. The portrait uses Lucky’s sitting or joyful frame and displays mood, current activity and friendship.

Regenerate the atlases with `python3 dev/tools/extract-lucky-sprites.py` in an environment with Pillow installed. The game uses the checked-in PNGs and runs without an asset build step.

See [pet behavior](PET_SYSTEM.md) and [asset register](ASSET_REGISTER.md).

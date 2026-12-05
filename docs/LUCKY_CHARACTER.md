# Lucky and the pet sprite atlases

Lucky is a small cream-white terrier. The farmyard, rescue and pet profile use the supplied hand-drawn artwork. The pack provides eight individual poses for front and rear idle, walk, run, sit, sleep, eat and wag. The existing movement simulation moves the grounded pose along the route. Walk and run each have one drawing. Phase 5.3 brings the run and curled sleeping poses into scale with the standing pet. Play and friendship use the supplied run or wag poses.

The older sheets are archived in `assets/references/pets/`. The brown stray and pet props still use their original atlases. The previous Lucky atlas provides a visual fallback while the new pack images load.

| Source sheet | Original dimensions | Runtime frames | Atlas |
| --- | --- | ---: | --- |
| Lucky | 1261 × 1247 | 16 source poses plus one drinking variant | `assets/pets/lucky/sprites.png` |
| Stray dog | 1774 × 887 | 8 | `assets/pets/stray-dog/sprites.png` |
| Doghouse and accessories | 1536 × 1024 | 2 doghouses, 3 bowls and a ball | `assets/pets/doghouse/sprites.png` and `assets/pets/accessories/sprites.png` |

The extractor measures explicit silhouettes and foot anchors in the supplied images. It removes near-transparent matte pixels using the source alpha, preserving the white and cream fur. Every packed frame has transparent space around its edges. In the drinking variant, the embedded food bowl is removed to make room for the supplied water-bowl sprite.

`assets/packs/catalog.js` defines the new Lucky image paths, anchor coordinates and scales. `assets/pets/animations/manifest.js` defines the legacy texture cells and clip speeds. The rescue uses the stray’s charge, halt, bark, turn and retreat poses. The red ball appears during an active Play interaction. At three friendship hearts, Lucky shows the wag pose and a stronger play bounce.

The two doghouse art states share a footprint, and the curl-up sprite is clipped to the repaired doorway at Lucky’s usual resting point. Bowls on the farm reflect the saved food and water states. The portrait uses Lucky’s sitting or joyful frame and displays mood, current activity and friendship.

Regenerate the atlases with `python3 dev/tools/extract-lucky-sprites.py` in an environment with Pillow installed. The game uses the checked-in PNGs and runs without an asset build step.

See [pet behavior](PET_SYSTEM.md) and [asset register](ASSET_REGISTER.md).

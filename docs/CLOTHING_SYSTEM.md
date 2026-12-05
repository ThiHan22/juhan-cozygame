# Clothing

Each character has a configurable palette in `src/systems/laundry.js`. Morning selects a new palette and adds exactly one previous outfit to the dirty collection per person. The original faces, hair and silhouette remain the same. On Day 1 they start wearing their familiar clothes, with two earlier outfits waiting in the basket.

Each outfit has a stable day and owner ID, wardrobe color, cleaning stage, location, four stain progress values and drying minutes. The previous morning stamp prevents duplicate generation. Clothing remains in the wardrobe once stored. A clothing shop, seasonal outfits and customization are future work.

## Character rendering

The current day's saved outfit supplies the same shirt, shading and longyi palette to walking, housework, outdoor work, dining, sitting and reclining. The first palette preserves Juju’s white-and-rust outfit and Thihan’s teal and navy. Thihan’s green waist knot belongs on the visible front. Portraits use the original clothing colors. The wardrobe and daily outfit schedule still own the palette choice.

Illustrated frames use the same source PNG and foot pivot for every outfit. `assets/characters/wardrobe-masks.png` limits palette tinting to the blouse or shirt and longyi. The renderer caches tinted frames, and the original pack artwork stays intact. Regenerate the mask atlas with `python3 dev/tools/build-wardrobe-masks.py` using Pillow and NumPy.

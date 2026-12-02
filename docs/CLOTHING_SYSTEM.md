# Clothing

Each character has a configurable palette in `src/systems/laundry.js`. Morning selects a new palette and adds exactly one previous outfit to the dirty collection per person. The original faces, hair and silhouette remain the same. On Day 1 they start wearing their familiar clothes, with two earlier outfits waiting in the basket.

Each outfit has a stable day and owner ID, wardrobe color, cleaning stage, location, four stain progress values and drying minutes. The previous morning stamp prevents duplicate generation. Clothing remains in the wardrobe once stored. A clothing shop, seasonal outfits and customization are future work.

# Crop database

The approved crop table lives in `src/systems/farm.js`. Prices are in kyat and available to future shopping, selling and recipe logic.

| Crop | Watered game days | Seed price | Yield per plot | Selling price per vegetable |
| --- | ---: | ---: | ---: | ---: |
| Tomato | 3 | 10 | 3 | 15 |
| Potato | 2 | 5 | 2 | 10 |
| Carrot | 2 | 5 | 2 | 12 |
| Cucumber | 3 | 8 | 3 | 12 |
| Chilli | 3 | 8 | 4 | 8 |

Crop IDs stay independent of display labels. Chilli retains the earlier save ID `chili`. Eggplant remains readable and usable for prior saves with an existing plant, seed or harvest. Fresh seed discovery and shed replenishment use the five approved crops.

Local Canvas layers in `src/scenes/crop-art.js` draw the seed, sprout, growing plant, mature fruit or roots, ripe produce and harvest inventory icon.

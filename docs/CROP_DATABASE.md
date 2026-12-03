# Crop database

The approved crop table lives in `src/systems/farm.js`. Prices are in kyat and used by the roadside cart.

| Crop | Active growth seconds | Seed price | Yield per plot | Selling price per vegetable |
| --- | ---: | ---: | ---: | ---: |
| Tomato | 20 | 10 | 5 | 15 |
| Potato | 18 | 5 | 3 | 10 |
| Carrot | 16 | 5 | 3 | 12 |
| Cucumber | 22 | 8 | 4 | 12 |
| Chilli | 15 | 8 | 6 | 8 |

Crop IDs stay independent of display labels. Chilli retains the earlier save ID `chili`. Eggplant remains readable and usable for prior saves with an existing plant, seed or harvest. Fresh seed discovery and shed replenishment use the five approved crops.

Local Canvas layers in `src/scenes/crop-art.js` draw the seed, sprout, growing plant, mature fruit or roots, ripe produce and harvest inventory icon.

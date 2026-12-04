# Crop database

The approved crop table lives in `src/systems/farm.js`. Prices are in kyat and used by the roadside cart.

| Crop | Active growth seconds | Seed price | Yield per plot | Selling price per vegetable | Active tiles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tomato | 45 | 10 | 5 | 15 | 8 |
| Potato | 30 | 5 | 3 | 10 | 8 |
| Carrot | 35 | 5 | 3 | 12 | 8 |
| Cucumber | 50 | 8 | 4 | 12 | 8 |
| Chilli | 60 | 8 | 6 | 8 | 8 |

Each active planting occupies one slot for its crop until harvest. Empty tilled or harvested soil uses no crop capacity. Crop IDs stay independent of display labels. Chilli retains the earlier save ID `chili`. Eggplant remains readable and usable for prior saves with an existing plant, seed or harvest. Fresh seed discovery and shed replenishment use the five approved crops.

Local Canvas layers in `src/scenes/crop-art.js` draw the seed, sprout, growing plant, mature fruit or roots, ripe produce and harvest inventory icon. Watered plants show a compact progress bar until the harvest marker becomes available.

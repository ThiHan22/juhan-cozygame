# Crop database

The approved crop table lives in `src/systems/farm.js`. Prices are in kyat and used by the roadside cart.

| Crop | Active growth seconds | Seed price | Yield per plot | Selling price per vegetable | Active tiles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tomato | 45 | 10 | 5 | 15 | 8 |
| Potato | 30 | 5 | 3 | 10 | 8 |
| Carrot | 35 | 5 | 3 | 12 | 8 |
| Cucumber | 50 | 8 | 4 | 12 | 8 |
| Chili | 35 | 8 | 6 | 8 | 8 |
| Cabbage | 30 | 5 | 3 | 10 | 8 |
| Mung Bean | 40 | 9 | 4 | 11 | 8 |
| Onion | 40 | 8 | 4 | 11 | 8 |
| Chickpea | 45 | 12 | 5 | 12 | 8 |
| Peanut | 50 | 12 | 5 | 12 | 8 |
| Sesame | 50 | 14 | 6 | 11 | 8 |
| Paddy Rice | 60 | 12 | 6 | 10 | 8 |

Each active planting occupies one slot for its crop until harvest. Empty tilled or harvested soil uses no crop capacity. Crop IDs stay independent of display labels. Chili retains the earlier save ID `chili`. Eggplant remains readable and usable for prior saves with an existing plant, seed or harvest. The starter pouch keeps its original mix. The shed and cart carry additional seeds.

The Canvas renderer uses the supplied growth-stage sprites for nine crops and retains the established artwork for the other crops. Watered plants show a compact progress bar until the harvest marker becomes available.

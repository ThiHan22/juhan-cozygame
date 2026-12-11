# Upgrade Center

Open the hammer button from the house, farm or village road. Its badge counts upgrades the household can afford with the current coins and prerequisites. The green accent indicates a running upgrade. The center shows active jobs above the Characters, Farming Tools, Machines, Livestock, Home & Storage, and Inventory & Storage categories.

Upgrades are sequential and shared through the household wallet. Up to two can run at once. Levels 2, 3 and 4 take 20, 40 and 60 active seconds respectively. A single save checkpoint records the cost, receipt and timed job. Closing the panel, switching characters, travelling or changing the world phase leaves jobs running. Pause, a hidden tab and time away freeze progression. Completion saves the new level and shows a notification. Actions already underway keep their original timer, capacity or cost snapshot where the upgrade would affect it.

## Characters and tools

| Upgrade | Levels 1 through 4 | Coin costs for levels 2 through 4 |
| --- | --- | --- |
| Juju and Thihan max energy, each | 100 / 120 / 150 / 200 | 2,000 / 5,000 / 10,000 |
| Juju and Thihan full rest, each | 40 / 25 / 20 / 15 seconds | 3,000 / 6,000 / 12,000 |
| Thihan farming energy saved | 0 / 10 / 20 / 30% | 2,500 / 5,000 / 10,000 |
| Juju cooking time saved | 0 / 10 / 20 / 30% | 2,000 / 4,500 / 8,000 |
| Juju housekeeping time saved | 0 / 15 / 25 / 40% | 1,000 / 2,500 / 5,000 |
| Watering Can capacity | 10 / 20 / 40 / 60 uses | 800 / 4,000 / 8,000 |
| Garden Hoe clearing time saved | 0 / 20 / 35 / 50% | 1,500 / 3,500 / 7,000 |
| Fishing Rod bite chance | 60 / 70 / 80 / 90% | 2,500 / 5,000 / 10,000 |

An energy capacity upgrade preserves the current energy. The next rest or overnight recovery can fill the new capacity. A can upgrade preserves the water already inside. Fill the added space on the next pond refill. The rod requires discovery at the shed. Each new cast uses the current rod level and can miss at any level. Successful bites still require reeling.

## Machines, livestock and home

| Upgrade | Levels | Coin costs |
| --- | --- | --- |
| Rice Mill speed | 30 / 25 / 20 / 15 seconds | 2,500 / 5,000 / 10,000 |
| Grinder, Noodle Press and Bean and Oil Machine speed, each | 0 / 16⅔ / 33⅓ / 50% time saved | 2,500 / 5,000 / 10,000 |
| Production slots, each implemented machine | 1 / 2 / 3 / 4 | 2,500 / 5,000 / 10,000 |
| Coop capacity | 3 / 6 / 9 / 12 chickens | 3,500 / 7,000 / 14,000 |
| Egg speed | 60 / 50 / 40 / 30 seconds | 2,500 / 5,000 / 10,000 |
| Kitchen slots | 1 / 2 / 3 | 4,000 / 8,000 |

Only installed equipment qualifies. Every machine slot takes a separate set of ingredients and keeps its output until collected. Coop capacity includes ordered birds and preserves existing flocks. Each chicken needs its own feed. The refrigerator shares Main Storage capacity.

## Inventory & Storage

| Upgrade | Capacity levels | Coin costs for levels 2 through 4 |
| --- | --- | --- |
| Thihan’s Shoulder Bag | 30 / 50 / 80 / 120 items | 800 / 2,000 / 5,000 |
| Juju’s Shoulder Bag | 30 / 50 / 80 / 120 items | 800 / 2,000 / 5,000 |
| Main Storage | 100 / 150 / 250 / 400 items | 3,000 / 6,000 / 12,000 |

Each card shows the current artwork, upcoming capacities, time, price and any missing coins. A completed upgrade updates the Inventory artwork and capacity. Main Storage also changes the garden box artwork on the original footprint. Existing levels and paid jobs keep their recorded progress.

Kitchen slots reserve ingredients independently and let batches finish in parallel. A cooking or ready dish occupies a slot. Bring serves dishes in completion order. Store portions puts any ready dish in the refrigerator for a later meal and frees its slot. The refrigerator and pantry remain connected ingredient sources. Washing machines and future kitchen appliances are previews.

U Htun sells machinery and livestock for delivery the following morning. The new household balance remains 500 coins. Save version 27 preserves levels, paid jobs, remaining time, and separate production and kitchen batches. Earlier saves start at Level 1 and retain existing money, equipment, deliveries, birds and work. An already-started legacy fishing cast retains its saved outcome rules. Settings live in `src/systems/upgrades.js`.

See [production](PRODUCTION_SYSTEM.md), [economy](GAME_ECONOMY.md) and [save compatibility](SAVE_SYSTEM.md).

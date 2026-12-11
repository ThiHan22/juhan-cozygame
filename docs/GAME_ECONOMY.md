# V2.3 economy

The household starts with 500 coins. Uncle Ben’s cart opens in the Afternoon from Day 1. The equipment catalog is also available for inspection through Household Finances. Reaching 1,000 coins records Lucky’s rescue for the next morning. The milestone persists after spending.

## Equipment shops

| Equipment | Price | Purchase requirement |
| --- | ---: | --- |
| Rice Mill | 10,000 coins | Affordable on Day 1 |
| Chicken Coop | 5,000 coins | Installed Rice Mill |
| Chicken | 1,000 coins each | Installed coop and a free space |
| Bean and Oil Machine | 10,000 coins | Sufficient funds |
| Rice Flour Grinder | 4,500 coins | Installed Rice Mill |
| Noodle Press | 6,500 coins | Installed Rice Flour Grinder |

U Htun sells the four processing machines, the coop and chickens. The equipment cards are visible from Day 1. They identify ownership, pending delivery, affordability and missing prerequisites. Selecting equipment as a goal is free. An unpurchased goal uses the current price. Old paid receipts keep the amount already charged. Deliveries arrive the following morning. Place delivered machines and coops through Edit Farm before using them. Coop capacity counts paid pending birds as well as those already on the farm.

Owned equipment is upgraded through the hammer button. The shared wallet and finance ledger record upgrade payments, and storage capacity upgrades are in Home & Storage. Earlier Storage Upgrade goals can still appear in Household Finances. See [the Upgrade Center](UPGRADE_SYSTEM.md).

## Pacing model

Established crops keep their seed prices, selling prices and yields. Chili now takes 35 active seconds. The new equipment prices are configurable in `src/systems/economy.js`.

| Six-plot strategy | Net batch | Time to 1,000 | Time to 10,000 |
| --- | ---: | ---: | ---: |
| Three potatoes and three carrots | 168 coins | 12 min | 228 min |
| Mixed planting | 266 coins | 10 min | 180 min |
| Six tomatoes | 390 coins | 12 min | 150 min |

The simulation assumes a four-, five- or six-minute batch per household day, respectively, including movement, seed replacement, watering, harvest and trading. At the previously reported gain of 1,500 coins in 30 minutes, the current Rice Mill would take about 190 minutes from the starting balance. These are modeled estimates. Actual earnings depend on the player’s route and crop mix.

See [production](PRODUCTION_SYSTEM.md), [the shop](SHOP_UI.md) and [crop data](CROP_DATABASE.md).

# Phase 5.6.8 · Village Economy, Shops, Trading and Orders

Village Road has eight trading services, a rotating morning farm-gate visitor, and up to three daily shop requests. The existing 500-coin starting wallet, bag and Main Storage capacities, harvest yields, prices, machine recipes, equipment deliveries and upgrade costs remain in use. Purchases go into the active character’s bag. Sales and order fulfillment can draw from that bag or Main Storage. Uncle Ben continues to visit separately in the afternoon.

## Shop and NPC service matrix

| Resident | Location and approved label | Service |
| --- | --- | --- |
| Ma Myat | Mohinga Shop · မုန့်ဟင်းခါးဆိုင် | Mohinga portions. Buys rice, fish, noodles, chickpea flour and pressed oil. Requests rice, fish and noodles |
| Ko Ye | Tea Shop · လက်ဖက်ရည်ဆိုင် | Existing milk tea and steamed beans at existing prices. Buys beans and takes bean orders |
| Gyi Gyi Moe | Grocery Shop · ကုန်စုံဆိုင် | Seeds, pantry goods, soaps, repair supplies and unlocked dog food. Requests onions |
| Daw Khin | Vegetable Market · ဟင်းသီးဟင်းရွက်ဈေး | Buys vegetables and sells selected produce. Takes vegetable orders. The district entrance uses ရွာဈေး |
| Ma Nwe | Rice and Curry Restaurant · ထမင်းဆိုင် | Steamed rice, two vegetable curries and stir-fry. Buys rice, vegetables, eggs and oil |
| Ma Cho | Myanmar Snack Shop · မုန့်ဆိုင် | Steamed beans, chickpea fritters, rice pancakes and Mont Lin Mayar. Buys flours, oil, eggs and chickpeas |
| Ko Phone | Carpenter Workshop · လက်သမားဆိုင် | Existing equipment and livestock catalogs, payment, prerequisites and delivery. Rice Mill, Bean and Oil Machine, Rice Flour Grinder and Noodle Press remain available under their current rules |
| Ko Naing | Construction worker | Opens the existing Upgrade Center |
| U Myint | Field Trade | Unlock-aware seeds, field products and crop orders |
| U Bo Aung | Fisherman’s Trade | Buys individual saved fish at their recorded value. Takes freshwater fish orders after the rod is acquired |
| U Hla | Boatman at the dock | Existing dialogue and fishing directions |

Existing NPC dialogue, tea effects, Uncle Ben’s inventory, farm livestock and fishing remain. Before this phase, the tea counter sold tea and beans, the carpenter sold equipment, and the vegetable market displayed an information panel. Residential and farm-gate orders had no existing implementation. The other seven Phase 5.6.6 villagers retain their original dialogue.

## Trading and orders

Village shops open in Morning, Afternoon and Evening. Their limited purchase stock replenishes once at dawn. The household shares stock and reward limits across both characters. Buy and Sell quote stock, owned quantity, unit price and total. The save transaction stages inventory, wallet, stock and receipt together. A quote identifies both the day and the current counter revision, so a repeated or stale submission cannot spend a second time. A purchase also returns the panel to item selection before the next confirmation.

A morning visitor waits beside the existing farm gate. The request can be accepted, declined, or fulfilled after acceptance. A resident at the farm is temporarily absent from their usual village position and counter. Unfinished offers expire at the next dawn. Completed offers remain in that day’s interface and the last 30 completions survive across days. Reloads preserve the current day’s remaining stock and order status. Older v28 saves get deterministic daily defaults without dropping existing wallet, jobs, fish, purchased equipment or animal care.

| Requesting business | Items and total reward in coins |
| --- | --- |
| Mohinga | 2 rice → 18 · 1 fish and 1 rice → 35 · 2 rice noodles → 74 |
| Tea | 3 mung beans → 38 |
| Vegetable market | 2 tomatoes and 1 carrot → 48 |
| Grocery | 3 onions → 38 |
| Rice restaurant | 3 potatoes → 36 · 2 eggs → 58 · 1 sesame oil and 1 carrot → 64 |
| Snack shop | 2 chickpea flour → 35 · 2 rice flour → 72 · 1 peanut oil → 51 |
| Farmer | 3 cabbages → 35 · 3 paddy → 36 |
| Fisherman | 1 freshwater fish → 25 |

The date rotates eligible requests across distinct sellers. Rice, flour and basic cooking oil already have retail sources. Fish requests require the rod, egg requests require an installed hen, and paddy, pressed oils, rice flour and noodles require their respective machines. Fish orders use the least valuable eligible fish in the active bag and Main Storage and show the selected specimen. The regular fish counter remains available for individually priced catches.

The finance panel tracks the **50,000-coin** household milestone and remembers when it was reached. Funds remain in the original wallet and available for spending. The city stays closed.

## Pricing and estimated profit

All amounts are coins. Crop profit is the proceeds from one full harvest less one seed. Machine profit uses the existing cash seed cost prorated to the input amount or the specified opportunity cost. Estimates exclude travel, water, energy, machine depreciation and time. Stock quantities are per shop per in-game day.

| Crop | Input seed | Active growth | Yield | Lowest produce buy price | Produce sell per unit | Estimated harvest profit |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Tomato | 10 | 45s | 5 | 20 | 15 | 65 |
| Potato | 5 | 30s | 3 | 14 | 10 | 25 |
| Carrot | 5 | 35s | 3 | 16 | 12 | 31 |
| Cucumber | 8 | 50s | 4 | 16 | 12 | 40 |
| Cabbage | 5 | 30s | 3 | — | 10 | 25 |
| Mung bean | 9 | 40s | 4 | — | 11 | 35 |
| Onion | 8 | 40s | 4 | — | 11 | 36 |
| Chili | 8 | 35s | 6 | 11 | 8 | 40 |
| Peanut | 12 | 50s | 5 | — | 12 | 48 |
| Chickpea | 12 | 45s | 5 | — | 12 | 48 |
| Sesame | 14 | 50s | 6 | — | 11 | 52 |
| Paddy | 12 | 60s | 6 | — | 10 | 48 |

| Product batch | Acquisition and input cost | Active time | Shop buy per unit | Regular sale | Order reward | Estimated profit |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 2 rice + 1 broken rice | Mill 3 paddy, 6 in seed cost | 40s | Rice 10, broken rice — | 25 per batch | 18 for 2 rice | 19 |
| 1 rice flour | Grind 2 rice, 20 retail | 30s | — | 32 | 72 for 2 | 12 |
| 2 rice noodles | Press 1 rice flour, 32 forgone sale | 30s | — | 64 per batch | 74 for 2 | 32 |
| 1 chickpea flour | Grind 2 chickpeas, 4.80 in seed cost | 35s | 18 | 16 | 35 for 2 | 11.20 |
| 1 peanut oil + 1 cake | Press 3 peanuts, 7.20 in seed cost | 45s | — | 51 per batch | 51 for oil | 43.80 |
| 1 sesame oil | Press 3 sesame, 7 in seed cost | 45s | — | 45 | 64 with 1 carrot | 38 |
| 1 egg | Feed a hen 2 broken rice, 18 forgone sale | 60s | — | 25 | 58 for 2 | 7 |
| 1 freshwater fish | Existing fishing action, rod and energy | Variable | Common fish 28 from the cart | 9–225 by species and weight | 25 alone or 35 with rice | 9–225 before energy and travel |

Selling 3 paddy directly earns 30 gross, while milling it earns 25 at regular prices. Milling unlocks ingredients, flour, noodles and egg production. Two chickpeas sell for 24, while their flour sells for 16 and serves cooking and orders. Both trade-offs come from existing prices, which this phase preserves. When bought and immediately resold, listed produce returns fewer coins than its retail price. No order pays more than the cheapest direct purchase of its full ingredient list when every ingredient is available at retail. For example, buying the market basket costs 56 for a 48 reward, and buying two flour costs 36 for a 35 reward. Processing retail rice into flour adds value only through a paid machine, finite retail stock and a timed, single-collection batch.

| Additional retail stock | Unit price and daily units |
| --- | --- |
| Grocery supplies | 5 each of rice 10, chickpea flour 18, cooking oil 15, seasoning 5, laundry soap 10, dish soap 10, wood 10, nails 2, stone 8, and unlocked dog food 10 |
| Seeds | Grocery 8 per available crop. Field Trade 6 each for cabbage, mung bean, onion, paddy, peanut, chickpea and sesame. Existing seed prices and unlocks apply |
| Vegetable Market | 5 each of tomato 20, potato 14, carrot 16, cucumber 16 and chili 11 |
| Mohinga | 5 Mohinga at 70 |
| Tea | 10 milk tea at 8 and 10 steamed beans at 6 |
| Rice restaurant | 5 steamed rice at 12. Four each of potato curry at 23, tomato curry at 28 and stir-fry at 28 |
| Snack shop | 6 steamed beans at 6, 4 chickpea fritters at 24, 3 rice pancakes at 38, 3 Mont Lin Mayar at 42 |

Existing home recipes make two portions per batch. The table values use the known retail price or regular sale value of each ingredient and describe the cost of making food for the household.

| Prepared food | Batch input | Home time | Village price per portion |
| --- | --- | ---: | ---: |
| Mohinga | 1 fish, 1 chickpea flour, 1 rice noodles · 78 using the cart fish price | 60s | 70 |
| Steamed rice | 1 rice and 1 water · 10 plus water | 30s | 12 |
| Potato curry | 2 potatoes and 1 cooking oil · 43 | 20s | 23 |
| Tomato curry | 2 tomatoes and 1 cooking oil · 55 | 20s | 28 |
| Vegetable stir-fry | 1 carrot, 1 tomato and 1 cooking oil · 51 | 20s | 28 |
| Chickpea fritter | 1 chickpea flour and 1 cooking oil · 33 | 20s | 24 |
| Rice pancake | 1 rice flour, 1 chickpea and 1 cooking oil · 59 | 25s | 38 |
| Mont Lin Mayar | 1 rice flour, 1 egg and 1 cooking oil · 72 | 25s | 42 |

Village meals and snacks are for existing food and tea activities. Their retail purchase creates no resale offer for the same prepared item. The cart’s legacy two-portion rates remain 40 for tomato soup, 50 for potato stew, 45 for grilled fish, 65 for spicy fish, 45 for salad and 10 for rice and tea. Its market meat (30), market meal (20), hammer (30) and other goods retain their prices. The workshop retains 10,000 for Rice Mill and Bean and Oil Machine, 4,500 for Rice Flour Grinder, 6,500 for Noodle Press, 5,000 for Chicken Coop and 1,000 per chicken. Paid receipts retain their historical price. The only new raw resale quote is 6 for peanut cake, which had no previous buyer. Existing recipes and their timings remain documented in [Production](PRODUCTION_SYSTEM.md).

## Validation and performance

The baseline passed **198/198** and the complete suite passed **203/203**. Desktop Chrome verified the eight requested screenshots, grocery and market trades, a rejected save with unchanged wallet and stock, rapid repeat prevention, tea pricing, equipment payment and delivery persistence, accepted orders, and Dawn Day 2 restocking. Chrome iPad emulation verified a v28 load, drag and pinch isolation, and a deliberate touch purchase. In a separate playable run, Thihan harvested 6 paddy into his bag, deposited it, milled 3 paddy for the real 40-second duration and collected exactly one batch despite a repeated collection input. Selling the 2 rice to Ma Myat credited 16 coins, and a reload kept the sale and inventory state. Prices, stock, purchase gates, order templates and the savings target are configured in `src/systems/economy.js`.

Headless Chrome at 1,440 × 900, with 99 frame samples per framing. Texture figures are estimated retained canvas bytes.

| Metric | 5.6.7 normal | 5.6.8 normal | 5.6.7 overview | 5.6.8 overview |
| --- | ---: | ---: | ---: | ---: |
| Median frame interval | 16.7 ms | 16.7 ms | 16.7 ms | 16.7 ms |
| 95th-percentile frame interval | 17.3 ms | 17.0 ms | 17.5 ms | 17.0 ms |
| Median scene draw | 0.8 ms | 1.1 ms | 1.0 ms | 1.5 ms |
| Village NPC and animal textures | 1.48 MiB | 1.48 MiB | 1.80 MiB | 1.80 MiB |

House startup made zero village NPC or animal asset requests. Stock and request generation run at dawn and save load. Transaction quotes refresh when the player changes the selection or completes an action.

The untreated building sprites still have their baked Mohinga and market signs. A separate rendering shows a possible plaque with approved Myanmar Unicode. The walkthrough does not replace the art or change village geometry. Physical iPad and Safari are outside this verification run. City access and Phase 5.6.9 await approval.

## Changed files

- Economy and gameplay: `src/systems/economy.js`, `src/systems/save.js`, `src/systems/scenes.js`, `src/systems/village-layout.js`, `src/systems/village-npcs.js`, `src/main.js`
- Presentation: `src/ui/market.js`, `src/ui/household.js`, `src/scenes/world-art.js`, `market.css`, `index.html`
- Tests and documentation: `tests/day1.cjs`, `GAME_DESIGN.md`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `TEST_REPORT.md`, and this report

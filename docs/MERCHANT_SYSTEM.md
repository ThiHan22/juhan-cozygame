# Roadside merchant

> V2 supersedes earlier story, schedule and rent rules on this page. See [V2 story progression](STORY_PROGRESSION.md), [time management](TIME_MANAGEMENT.md) and [daily routines](DAILY_ROUTINE_SYSTEM.md).

Uncle Ben trades at the farmyard pullout during Afternoon starting on Day 1. **Sell All** quotes the eligible quantity from the selected container. Confirming updates the household wallet, stock and optional equipment savings goal together. Uncle Ben’s Buy catalog includes seeds, groceries, fish and market meat. U Htun’s workshop takes orders for machinery, the coop and chickens. Orders are delivered the next morning. Machines and coops remain ready for installation until placed through Edit Farm.

Legacy elapsed-time saves use the original 11 AM–5 PM schedule. They draw arrival and departure on the farm route. Current phase-based play shows the cart during Afternoon and keeps the arrival and departure notices.

Arrival, leaving soon, and departure notices fire once per in-game day at 11 AM, 4:30 PM and 5 PM. They wait while Juju and Thihan gather and eat, or while a blocking panel is open. The day’s fired and pending events are saved together with the merchant state. Each character can also receive a nearby greeting once per day.

Walk from the porch to the pullout just beyond the farm gate. Village Road contains neighboring scenery and the signed village approach. Click or tap Ben or his cart, or press **E** nearby. After the one-time introduction, his menu has **Buy**, **Sell**, **Talk** and **Leave**. Shop and dialogue panels pause the shared clock. The Sell tab shows quantities by storage location and a meal warning when appropriate.

The world uses separate character and cart draw objects. The route lives in `src/systems/scenes.js`, dialogue and position in `src/systems/merchant.js`, trade validation in `src/systems/economy.js` and illustrations in `src/scenes/merchant-art.js`. The slot writes a merchant checkpoint and reconstructs his visit from the saved clock.

See [Uncle Ben’s artwork](MERCHANT_CHARACTER.md), [shop controls](SHOP_UI.md), [stock and prices](SHOP_INVENTORY.md) and [household economy](GAME_ECONOMY.md).

## Verification

Browser checks exercised the 11 AM arrival, introduction, Buy, Sell, Talk, Leave, checkout and smaller layouts. The 4:30 PM and 5 PM notices displayed as the clock crossed their thresholds. A reload after 5 PM kept the shop closed and the departure notice stayed dismissed. Automated tests verify distinct positions, town-route travel, stable merchant hours, stock and transactions.

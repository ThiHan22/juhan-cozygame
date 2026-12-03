# Reusable plates and dishwashing

A new household has four clean plates in the cupboard under the sink. **Open plate cupboard** lists Plate 01 through Plate 04, their current condition and their location. Their persistent IDs are `plate-01` through `plate-04`. Meals, dawn and reloads reuse those records for the life of the save. Purchasing additional plates is future work.

## From meal to cupboard

1. A shared meal needs two clean plates in the cupboard. While Juju and Thihan eat, those plates sit at the table. When both finish, the same plates become dirty.
2. Select **Collect used plates** at the dining table. The active character carries them to the sink. At the sink, choose **Wash Dishes**.
3. Apply soap, drag the sponge over each mark, rinse under the tap and place the plate on the drying rack. Keyboard players can focus the sponge and press Space. Racking costs two energy per plate, and the rack displays the plates currently on it.
4. Return to the kitchen. Select **Collect clean plates** at the rack and **Put clean plates away** at the cupboard. The same character carries them between those locations. A plate can be served again once it is back in the cupboard.

The sink works with the same saved per-mark scrub values, sound cues and pointer handling. The other character can continue resting while the sink slows the shared clock. Interrupting the rinse animation leaves the plate scrubbed until the tap is used again.

## Bedtime and overnight

Daily Routine lists dirty plates at the table, sink or with either character. It also lists clean plates on the rack or with either character. Once the two unfinished days are used, the manual bedtime checklist requires washing and putting away the remaining plates. A later meal can dirty the same plates again.

Midnight still advances automatically. Dirty, partly washed, racked and carried plates retain their locations and stages. If a setting is interrupted before food is eaten, its still-clean plates return to the cupboard and the prepared portions carry forward.

## Saved games

Version 11 consolidates older dishes into four plate records. Migration keeps the selected sink plate and unfinished wash stages first, then fills remaining slots with distinct dirty plates or clean cupboard stock. Legacy clean items were already counted as finished, so they contribute to historical wash totals. The exact old records remain in the original slot backup. Use **Load Game → Export original** to download that copy.

Automated regression tests cover sixteen meals over eight days, repeated stock moves, mid-meal reload, saving at dawn with dirty and racked plates, manual bedtime and migration. Browser checks verified a scheduled meal, mouse scrubbing, the rack across a reload, carrying clean plates to the cupboard, Day 4 manual sleep, and the original-save export control.

# Save system

Sweet Home uses three local save slots and the version 31 snapshot schema. Each slot has its own world snapshot and last-saved timestamp. The same browser and exact launch address share the slot list. Preferences are written under a separate key.

## Entry and backup

Play selects an empty slot or asks to replace an occupied one. Continue picks the latest valid save. Load Game shows day, phase time, money and the local save date. A corrupt slot shows as unreadable, and it can be removed or replaced after confirmation.

Load Game can download a plain JSON backup and import a selected local file. Imports are validated against supported snapshot versions, and replacing a slot requires confirmation. The currently played slot is protected from deletion and import while paused. An imported file is parsed as data and never executed. The active session can still save or load using the normal menu.

## Snapshot contents and checkpoints

- Household day, phase, phase time, elapsed activity time, dawn transition state and opening completion.
- Per-character scene, position, facing, energy, ongoing house work or terrain clearance, sleeping flag, remaining rest timer and equipment. The active character and held items are saved.
- Cleaning, rubbish disposition, carried and stored items, dish states and scrub progress, crops and remaining moisture, harvests, seeds, money, repair materials, outdoor discoveries and the current fishing cast.
- Per-character quick housekeeping assignments, reserved item IDs, remaining real seconds, paused state and timed laundry follow-up. Daily cleaning state includes per-surface change dates, skipped days and the reminder latch.
- Stable farm tile IDs, cleared cover, prepared and harvested soil, crop identity, moisture and growth. The remaining watering uses and any active pond refill age are saved.
- Per-plant resource phase, last harvest and expiration days, along with personal bags and shared storage quantities for gathered resources.
- Shared relationship points and the most recent 60 confirmed gift receipts, including the recipient and household day.
- Tutorial completion and the skipped flag.
- Scheduled events, queued notices, individual meal attendance, cooking timers and ingredient reservations, ready or carried batches, household stock and refrigerator portions.
- Wardrobe palettes, unique outfit IDs, wash and drying progress, skip counters and meal-generated dishes on the table, in a character’s hands, or at the sink.
- Shared hammer ownership, free starter kit, wood and nail inventory, completed repairs, reserved materials and the remaining real seconds for each repair.
- Market event flags, pending notices, stock and last restock day, daily income and expenses, recent transactions, merchant introduction progress and the rent reminder. Trading hours and crop yields are read from current game configuration on load. The existing story field records completed rent.
- Equipment order records with original payment, order day, due morning, installation day and delivery notice. The optional savings goal is part of the household economy.
- Completed upgrade levels, paid upgrade receipts and active job timers for the two Upgrade Center slots.
- Confirmed farm positions by object ID and paid equipment waiting for placement.
- The farm merchant’s clock-derived activity and position, introduction and nearby greetings. Earlier completed four-line introductions remain completed.
- Lucky’s first 1,000-coin achievement, due morning, saved rescue line and completion, adoption, position, activity and follow target. Friendship, care cooldowns, bowls, feeding history and timed care progress are saved.
- Chapter event states, dialogue position, earned objective checkmarks, landlord visit and payment day, once-daily couple dialogue, timed shared activities, cumulative harvest and recipe counts, income and the saved final report.
- The game-speed preference is shared across slots and the snapshot records the last played speed.

The active slot auto-saves after about 30 seconds without another checkpoint during gameplay. Work completion, farming changes, cast results, new days, manual Save Game, and Save and Exit also checkpoint. Page hide attempts a final write. Each committed save replaces the whole slot snapshot in one write. Market trades, equipment orders and upgrade transactions check the saved revision and update the wallet, ledger, inventory, equipment and story as applicable in one snapshot. The open shop and unfinished quantity selection are transient. Rest, fishing and work resume from saved time. The clock stays still while the page is closed. Transient walking paths, the open display state of dialogs and rinse animations are transient. Pending chapter dialogues resume on the saved line.

## Migration

Version 11 stores four plate records with stable IDs, locations, wash stages and scrub marks. It retains an unchanged copy of the original slot in the same successful write as the upgraded snapshot. If that write fails, the old slot remains available. Load Game offers **Export original** after a successful migration. See [reusable plates](DISHWASHING_SYSTEM.md).

An existing single save is copied into Slot 1 on first use of the slot menu. The old key remains available as a fallback copy and a deleted slot does not resurrect. Earlier clock seconds convert at the old two-minutes-per-second scale to preserve the displayed time. Version 1 garden positions, old crop and moisture units, stable dish IDs, recovery and fishing data continue to migrate. Continuing such a save skips the opening and tutorial. Version 5 and earlier create the household routine and clothes for the current day on first load. Historical reminders are suppressed. The dish migration preserves the selected wash and maps the old dish states into four reusable plates. Versions 1–6 keep their wallet, including a balance of zero. The merchant ledger and current day’s stock initialize on load. The 500-kyat starter balance applies to new games. Version 7 and earlier migrate merchant event flags to the new timetable without replaying past notices. Already repaired facilities keep their status and previously spent wood and stone. Existing harvested quantities are retained. Versions 1–9 retain paid rent and adoption. Past chapter introductions remain closed, and the current day’s card and eligible ending can start. The report labels income, harvested vegetables and meals as lower bounds when the old schema lacked lifetime counters.

Version 15 keeps dirt and the last processed morning, wardrobe outfit locations, and cooked batch identity. Older staged recipes become timed jobs with their existing reservations or previous payment. Leftover cooked portions are preserved, including any prepared breakfast from an older save. Invalid plates held by Thihan move to the sink or rack with their existing IDs, condition and wash progress.

Version 16 persists the shared basket’s carrier, ground location or stowed state, carried supplies, grounded fish, donated ingredients and requested meals. Older harvest items saved on the garden shelf or in the chest migrate to Main storage. Loose items and individual fish retain their identities.

Version 17 records elapsed clock time, late-night household time, dinner completion, after-dinner toothbrush returns, requested bed occupancy, companion queues and partial progress, shared relaxation, and Lucky’s stay and feeding history. Loading a legacy midnight hold keeps the same day playable. Shared sleep writes the new 6:00 AM state with the completed transition ID during the night sequence. Plate stages and locations, laundry progress, reserved cooking ingredients and prepared meal portions carry forward.

Version 18 initializes older saves with fresh plant resources on the current household day. A gathering checkpoint writes the resource phase, harvest date, shared basket and goods in the same slot revision. Walking and the short gathering animation are transient. Shared sleep advances the resource cycle and saves it with the new morning.

Version 19 initializes relationship points and gift history for older saves and retains both characters’ existing happiness and inventory. Each confirmed gift commits its inventory change, happiness, points and daily receipt under one slot revision. Gift selection and the short handoff animation are transient.

Version 20 preserves the active household day and maps older time to the corresponding phase. A save still holding the previous household day after midnight maps to Night. It preserves money, crops, repairs, pet adoption, household states and existing settings. It keeps previously cultivated expansion plots and starts uncultivated legacy plots at the eight-plot baseline. An old pending meal waits for a diner to opt in. The first successful version 20 write preserves a downloadable **Export V1 backup** in the same slot.

Version 21 preserves each cultivated fixed plot from versions 1–20 by moving its restored crop, soil, moisture and growth to the nearest distinct viable dynamic cell. The old plot positions determine the assignment. Clearing required by migration earns no materials or energy charge. Unused fixed slots become ordinary meadow. Existing active crops still count toward their crop cap. Migration does not remove an above-cap legacy crop. A new planting can use that crop again when the count drops below eight.

The first successful write after field migration keeps the original slot as **Export farm backup** in Load Game. The migrated slot and the backup share one revision-checked write. Terrain clearance saves its material reward and energy spend with the changed tile. A pending valid clearance can resume from the saved remaining time. Build Mode and the camera reset on entry.

Version 22 adds quick housekeeping. Earlier slots retain their existing dish, wardrobe, cleaning and companion records and start with an empty Quick Housekeeping panel. Current quick jobs save their assignee and task, the IDs at the station once work starts, elapsed work through remaining seconds, and any pause or laundry follow-up. Loading revalidates each assignment against the existing inventory and routes the assignee back to the work position. Completion commits inventory, dirt, assignment and energy together. Bedtime temporarily suspends quick work while both characters reach bed.

Version 23 preserves each saved crop’s fraction of maturity when converting the older growth durations. Ripe crops stay ripe, unwatered seeds remain dormant and watering cans keep their saved use count. The new capacity is ten. Active Quick Housekeeping jobs keep their fraction of work remaining under the shorter durations, including paused jobs. Current saves store their exact remaining work. A pond refill resumes from its saved time at the shore and writes the full can only when the refill completes.

Version 24 adds the equipment ledger and optional savings goal. Older saves keep the current balance, stock, crop and household progress. Existing paid orders keep their paid prices and due dates. A due order installs once at dawn, or on load if the saved day already reached its due morning. Installations and delivery notices are checkpointed so reloading cannot duplicate an order or charge it again. Lucky’s earned balance milestone stays recorded.

Version 25 preserves a pending rescue, an active legacy care or naming scene, and an existing adoption. A previously paid serving standing in the food bowl still belongs to Lucky. Earlier saves keep their pet position and needs and begin friendship at zero unless the save already records points. New care timers save their duration, remaining seconds and assignee. Starting a timed feed writes the selected serving deduction and timer together. Existing in-progress doghouse repairs retain their original duration.

Version 28 retains legacy installed equipment and moves farm scenery to the revised defaults. Confirmed positions are checked against the current map and use stable object IDs. Invalid overrides revert to the default location. Paid equipment can remain pending until the player confirms a valid installation. Older slots keep crop IDs, repair status, upgrade levels and equipment receipts. See [Farm Edit Mode](FARM_EDIT_MODE.md). The expanded village retains the road scene ID and its original gate coordinates. Existing character coordinates remain valid, with collision-aware recovery for occupied scenery.

Version 27 starts earlier saves at Level 1 and retains their existing stocks, wallets, birds and orders. Active upgrades resume from saved seconds with their original costs. Current cooking and production snapshots keep independent batch IDs, timers and reserved ingredients or output. Water remains at its saved amount under the current can capacity. A pending refill and rest retain the originally chosen water and energy targets. See [the Upgrade Center](UPGRADE_SYSTEM.md).

Version 26 persists active production recipes, original charged inputs through the existing stock checkpoint, stored output quantities, remaining real-time seconds, paid chicken identities and pending deliveries. Current prices apply to new orders and unpurchased goals. Existing owners and pending orders retain their original receipt and charge. The older cooking IDs, Lucky state, inventory and daily progression carry forward.

## Farming and fish migration

Version 12 stores elapsed crop seconds and whether the first watering happened. Earlier games resume at the same proportion of completion. It reconciles mirrored harvest counts, saves physical produce in hand, and assigns IDs and fixed weights to legacy fish stacks. New catches retain their individual weights, locations and catch times. A pending cast retains its timer, bite and reel progress. V2.4 casts also preserve the rod probability in effect at the start. Character IDs retain the same roles when a slot loads.

## Bathroom and dinner plate tags

Version 14 stores personal needs, digestion and drinking timestamps, separate bathroom visits, evening care times, toothbrush phases and brush progress. The privacy door opens on reload and the visit can be resumed. The reusable plates carry meal provenance until cupboard return. Legacy saves with a completed dinner treat outstanding unlabelled plates as dinner plates. A legacy meal already underway uses its saved meal ID for the active place settings.

Version 29 consolidates pantry and refrigerator balances, migrates basket inventory into personal shoulder bags, and preserves individual fish, unfinished production, paid upgrades and starter supplies. The first migrated write keeps the previous save for export. Over-capacity stacks remain intact, and reloading a migrated slot does not carry items forward a second time. Waiting fish and cooking escrow are saved with their source and owner.

Version 30 normalizes old bag and fridge locations during save decoding. Equipped basket values become Hands, obsolete world objects are discarded, and the next save writes only the shoulder-bag model. The original basket owner receives its stock when available. An unassigned basket uses the saved active character. Migration preserves excess quantities, individual fish, pending recipe reservations, and all paid equipment.

Version 31 rescales elapsed growth on saves with the former Chili, Peanut, Chickpea and Sesame durations. Active machine batches retain their saved remaining time and output quantities, including secondary products from older sesame batches.

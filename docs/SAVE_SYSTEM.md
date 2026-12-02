# Save system

Sweet Home uses three local save slots and the version 9 snapshot schema. Each slot has its own world snapshot and last-saved timestamp. The same browser and exact launch address share the slot list. Preferences are written under a separate key.

## Entry and backup

Play selects an empty slot or asks to replace an occupied one. Continue picks the latest valid save. Load Game shows chapter, day, in-game time, money and the local save date. A corrupt slot shows as unreadable, and it can be removed or replaced after confirmation.

Load Game can download a plain JSON backup and import a selected local file. Imports are validated against supported snapshot versions, and replacing a slot requires confirmation. The currently played slot is protected from deletion and import while paused. An imported file is parsed as data and never executed. The active session can still save or load using the normal menu.

## Snapshot contents and checkpoints

- Chapter, absolute game minutes, lighting period, the last processed day transition, last morning intro, opening completion and rent payment status.
- Per-character scene, position, facing, energy, ongoing house work, sleeping flag, remaining rest timer and equipment. The active character and held items are saved.
- Cleaning, rubbish disposition, carried and stored items, dish states and scrub progress, crops and remaining moisture, harvests, seeds, money, repair materials, outdoor discoveries and the current fishing cast.
- Tutorial completion and the skipped flag.
- Scheduled events, queued notices, meal status, grace, the recipe with its reserved ingredients and helper, household stock and refrigerator portions.
- Wardrobe palettes, unique outfit IDs, wash and drying progress, skip counters and meal-generated dishes on the table, in a character’s hands, or at the sink.
- Shared hammer ownership, free starter kit, wood and nail inventory, completed repairs, reserved materials and the remaining real seconds for each repair.
- Market event flags, pending notices, stock and last restock day, daily income and expenses, recent transactions, merchant introduction progress and the rent reminder. Trading hours and crop yields are read from current game configuration on load. The existing story field records completed rent.
- The merchant’s clock-derived activity and position, introduction and nearby greetings. Earlier completed four-line introductions remain completed.
- Lucky’s rescue state and dialogue line, adoption, position, following choice, activity, hunger, happiness, both bowls and feeding reminders. Earlier saves can trigger the rescue after Day 4.
- The game-speed preference is shared across slots and the snapshot records the last played speed.

The active slot auto-saves after about 30 seconds without another checkpoint during gameplay. Work completion, farming changes, cast results, new days, manual Save Game, and Save and Exit also checkpoint. Page hide attempts a final write. Each committed save replaces the whole slot snapshot in one write. Market purchases, sales and rent check the saved revision and update the wallet, ledger, inventory and story as one snapshot. The open shop and unfinished quantity selection are transient. Rest, fishing and work resume from saved time. The clock stays still while the page is closed. Transient walking paths, open dialogs and rinse animations are not saved.

## Migration

An existing single save is copied into Slot 1 on first use of the slot menu. The old key remains available as a fallback copy and a deleted slot does not resurrect. Earlier clock seconds convert at the old two-minutes-per-second scale to preserve the displayed time. Version 1 garden positions, old crop and moisture units, stable dish IDs, recovery and fishing data continue to migrate. Continuing such a save skips the opening and tutorial. Version 5 and earlier create the household routine and clothes for the current day on first load. Historical reminders are suppressed. The original six dish IDs retain their progress. Versions 1–6 keep their wallet, including a balance of zero. The merchant ledger and current day’s stock initialize on load. The 500-kyat starter balance applies to new games. Version 7 and earlier migrate merchant event flags to the new timetable without replaying past notices. Already repaired facilities keep their status and previously spent wood and stone. Existing harvested quantities are retained.

Overnight writes the new morning with the completed transition ID before showing the morning card. Loading the save during that card resumes the new morning without applying the transition twice.

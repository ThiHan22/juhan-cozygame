# V2 time management

| Phase | Clock | Control |
| --- | --- | --- |
| Morning | 6:00 AM | Start Afternoon |
| Afternoon | 12:00 PM | Start Evening |
| Evening | 5:00 PM | Finish Evening |
| Night | 9:00 PM | Sleep until Morning |

The phase is shared between scenes and characters. Ordinary movement, travel, work, dialog and waiting leave the world clock unchanged. The afternoon cart asks for confirmation before closing. Sleep routes both characters to their real bed positions, then commits one dawn, including renewable plants, outfit changes, dirt, pet events and merchant stock. Neither chores nor meals gate Night sleep. Pending rescue progress carries forward.

Rest, watering-driven crop growth, fishing, cooking, repairs and laundry drying advance through active time. The separate elapsed activity time is used for timestamp ordering and personal needs. It never triggers a world phase. Explicit pause and closing the browser stop work. Opening or leaving a scene causes no change of phase. Dawn lights, sunny afternoon, sunset and night use the existing ambient palettes.

Version 20 records phase, day ID and activity elapsed time. Legacy time is grouped using the phase start times. A legacy save after midnight that still belongs to the previous household day maps to that day’s Night. See [save rules](SAVE_SYSTEM.md).

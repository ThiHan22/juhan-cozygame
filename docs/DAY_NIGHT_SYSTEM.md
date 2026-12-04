# Day and night

> V2 supersedes earlier story, schedule and rent rules on this page. See [V2 story progression](STORY_PROGRESSION.md), [time management](TIME_MANAGEMENT.md) and [daily routines](DAILY_ROUTINE_SYSTEM.md).

The clock configuration lives in `src/systems/time.js`. A full day is 600, 1200, or 1800 active seconds in Fast, Normal, or Relaxed. Normal is the default. One game hour in Normal takes 50 active seconds during ordinary play. A new save starts at 8:00 AM. New mornings start at 6:00 AM.

| Period | In-game time |
| --- | --- |
| Sunrise | 5:00–7:00 AM |
| Daytime | 7:00 AM–5:00 PM |
| Sunset | 5:00–7:00 PM |
| Night | 7:00 PM–5:00 AM |

The top-left readout shows the day, AM/PM and a matching outline icon. The world tint blends over the last hour before changing periods. The evening wash becomes blue-purple at night. Cottage windows follow the outdoor lighting. Indoor lamps switch on at 6 PM and off at 6 AM in all four rooms, using the same game clock. The world tint sits below HUD elements and interaction markers.

The same clock travels with both characters. It runs during manual dishwashing, while a character sleeps or rests. It slows to 25% during focused manual work. Explicit pause, inventory, settings, storage, the routine panel, shared eating, hidden tabs and overnight stop world time. When the running clock reaches midnight, displayed time wraps to 12 AM and the household day continues. Only shared sleep starts the next morning. Ambient motion and sound settings are independent of the clock.

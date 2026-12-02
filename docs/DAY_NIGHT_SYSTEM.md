# Day and night

The clock configuration lives in `src/systems/time.js`. A full day is 600 active real seconds, or 2.4 in-game minutes per second. One in-game hour takes 25 active seconds. A new save starts at 8:00 AM. New mornings start at 6:00 AM.

| Period | In-game time |
| --- | --- |
| Sunrise | 5:00–7:00 AM |
| Daytime | 7:00 AM–5:00 PM |
| Sunset | 5:00–7:00 PM |
| Night | 7:00 PM–5:00 AM |

The top-left readout shows the day, AM/PM and a matching outline icon. The world tint blends over the last hour before changing periods. The evening wash becomes blue-purple at night. Cottage windows glow, and the bedroom lamp adds a warm pool of light. The world tint sits below HUD elements and interaction markers.

The same clock travels with both characters. It runs during manual dishwashing, while a character sleeps or rests, and while inventory or tasks are open. Explicit pause, paused settings, a blocked story screen, hidden browser tabs and overnight stop simulation time. Ambient motion and sound settings are independent of the clock.

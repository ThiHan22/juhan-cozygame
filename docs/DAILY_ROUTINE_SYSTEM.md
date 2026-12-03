# Daily routine

Sweet Home uses one shared absolute game clock and one saved schedule per day. The balance update takes precedence over the earlier household brief for the conflicting preparation windows and speeds. Normal is the 20-minute default with lunch preparation at 9 AM and dinner preparation at 7 PM. Fast and Relaxed run full 24-hour cycles in 10 and 30 real minutes, respectively.

| Time | Event |
| --- | --- |
| 6 AM | Wake and change clothes |
| 7 AM | Optional breakfast |
| 8 AM | Free activities and Lucky’s feeding reminder when needed |
| 9 AM | Start lunch preparation |
| 10 AM | Mr. Oliver visits from Day 7 while rent is due |
| 11 AM | Lunch is required and Uncle Ben opens the cart from Day 2 |
| 12 PM | Free afternoon |
| 3 PM | Lucky’s one-time rescue on Day 4 |
| 4:30 PM | Merchant closing reminder |
| 5 PM | Trading closes and the cart starts to leave |
| 6 PM | Laundry reminder |
| 7 PM | Start dinner preparation. Lucky heads home for the night. The chapter celebration can begin after rent is paid. |
| 8 PM | Mr. Oliver leaves until tomorrow |
| 9 PM | Dinner is required |
| 10 PM | Personal time and dishes reminder |
| Midnight | Automatic overnight |

Day 1 starts at 8 AM with two dirty outfits and the old morning events already crossed. A later legacy save initializes its routine at its recorded time. Past reminders stay silent. Pending meal requirements and starter stock make the household playable from that point.

The scheduler crosses thresholds in order and records them once. Focused manual work slows the world clock to one quarter. Blocking panels, shopping, household finances and eating pause the clock. Shop time shares the same schedule as required lunch, the laundry reminder and dinner. The Daily Routine panel opens from the top-left HUD. It displays meal progress, merchant availability, skip counts and required chores. Reminders wait for safe interaction points and stay silent for clean or postponed chores. Merchant notices are saved at 11 AM, 4:30 PM and 5 PM from Day 2. The arrival notice waits until the couple finishes lunch if they are gathering or eating. Lucky’s rescue likewise waits for manual work or shared meals to end. Pet sleep and daily care run alongside the household schedule.

After two consecutive unfinished days, manual bedtime requires the accumulated outfits washed and hung or all used plates washed and returned to the cupboard, respectively. Daily Routine shows dirty plates and clean plates still on the rack or being carried. The clock reaches midnight even with work outstanding. Unfinished chores and prepared meals carry over. Market stock and daily finances refresh at dawn. See [daily progression](DAILY_PROGRESSION.md). Chapter cards and the ending use the same clock and wait for manual activities and shared meals to clear. They do not change any clock rate or chore counter. See [story events](STORY_EVENT_SYSTEM.md).

## Verification

Automated tests cover all speed conversions, one-quarter manual time, real-time recovery, event crossings, two-day counters, reservation and transfer validation, repeated meals using the same plate IDs, suspended fishing, older saves, and exactly-once overnight processing. Browser checks covered the 6 PM schedule, washing by drag, hanging and collecting outfits, wardrobe storage, the former third-day midnight hold, fridge transfers, manual cooking, partner help, lunch and dinner, a recurring dish, and the roadside cart. An empty-pantry test completed both required meals and reached 6 AM with the expected dish backlog and unchanged money. In a separate browser check Thihan recovered from 22 to 100 while Juju’s laundry scene stayed open and the Normal world clock advanced nine minutes. The handwashing entry was also verified at 568 by 320.

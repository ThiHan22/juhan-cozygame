# Sweet Home bug report

## Phase 01 · Day 3 bedtime and midnight progression

**Status** Fixed and verified.

**Reproduction** Reach the third day with a dishwashing requirement. Finish every dish already at the sink while a used bowl or cup remains on the table or in the other character’s hands. Try to sleep or wait until midnight.

**Root cause** The sink declared its local batch clean while bedtime counted dishes in four locations. The sink could still offer its wash panel with an empty batch. The daily task list also relied on a first-time dish completion flag, which could stay set while new meal dishes were dirty. At midnight, the old grace state stopped the clock and reused the manual bedtime gate, so any unseen dish, required meal, or open mini-game could block dawn.

**Fix** Count each persistent dish ID once and show the number at the sink, on the table, and with each character. Manual bedtime checks meals, dirty outfits and dirty dishes at the point of use. It opens the remaining requirements and routes to the relevant dish locations. The last required action unlocks sleep immediately. Midnight uses the overnight sequence independently of that check. It closes open activities, fades to black, and writes one 6:00 AM checkpoint with both characters awake and restored. Interrupted work keeps its saved progress and location. Old saves held at 12:00 AM advance through the same sequence.

**Verification** The browser reproduced the split dish count, washed the last three dishes from all three occupied locations, and reached Day 4 by manual sleep. A Normal-speed browser save crossed midnight while the sink was open, then reopened and reloaded the same plate at 48% scrub progress. An isolated accelerated browser run started from an old Day 3 midnight hold and saved Days 4–10 in order. Every checkpoint recorded 6:00 AM, 100% energy for both characters, and the unchanged 583-kyat wallet. The automated suite passed 57 tests, including checks for stable dish IDs, precise requirements, skipped chores, retained laundry and cooking progress, and repeat transitions.

**Remaining verification** The live midnight interruption was tested at the sink. Laundry and cooking carryover were checked in automated tests.

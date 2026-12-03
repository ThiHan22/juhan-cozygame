# Living Together test report

Phases 17–20 cover companion assignments, Lucky, shared bedtime and the integration of Phases 11–16. The browser checks used isolated seeded slots on the local static server. The extended run used the production clock, meal, plate, bathroom, pet and save modules in Node.js.

## Results

| Check | Result | Evidence |
| --- | --- | --- |
| Recurring housekeeping and object reuse | Pass | The seven-morning regression checks rotating dirt, carryover and cleanup. The 30-night run leaves chores unfinished for four days, then clears them and checks the same wardrobe and four plate IDs. |
| Lunch, dinner and real ingredients | Pass | Automated repeated lunch and dinner flows cover reserved ingredients, interruption, Food Ready, delivery and normal eating. In the browser, Juju finished an assigned dish at the stove, then a separate Day 3 save served both characters after midnight using Bring. |
| Character permissions | Pass | Automated checks cover Juju’s plate stages and legacy plate recovery from Thihan’s hands, both characters eating, farm and fishing roles, and real item transfers. |
| Physical items and shared storage | Pass | Automated checks cover harvesting and catching, ground placement and retrieval, ingredient gifting, paid cooking, an occupied refrigerator, single-item take and deposit, and unchanged fish IDs and weights. |
| Equipment and basket | Pass | Automated checks cover switching tools, stowing, walking between scenes, dropping and retrieving one basket with its original contents, and contextual auto-equip. |
| Companion work and control transfer | Pass | Thihan tilled a plot while Juju swept and washed. The browser showed four plates in the cupboard afterward. On a fresh seeded slot, taking control of Juju while her sweeping assignment was active restored manual control. Switching back left Auto Clean available without a running command. Automated checks cover partial scrub, timers, reserved ingredients and saved queues. |
| Lucky’s arrival and care | Pass | The browser completed the Day 4 rescue and naming sequence, then exercised petting, feeding a selected weighed fish, Follow Me, Stay Here, Play and Go Home. Automated checks cover persistent roaming, movement around obstacles, feeding exactly once and safe observation of a live fishing line without changing its guarantee. |
| Late-night clock and active work | Pass | Browser play stayed on Day 3 through midnight and allowed dinner and brushing. Automated checks crossed midnight with farming, cooking and fishing active, reloaded the current day and verified a later market opening. |
| Shared bedtime and a single dawn | Pass | Automated checks cover the 10 PM cutoff, incomplete or early brushing, missing dinner, one occupant and repeated Sleep requests. The browser completed both toothbrush returns after the late dinner, slept together and woke at Day 4, 6 AM, with chores still visible. |
| Living-room sofa and recovery | Pass | The browser showed both characters relaxing and the sofa conversation action. Automated checks cover distinct reachable seats, bounded energy and happiness recovery, and saving an active session. |
| Extended simulation | Pass | 30 consecutive nights ended on Day 31. The test adopts Lucky on Day 4, alternates pre- and post-midnight dinners, reloads with one occupied bed position, checks one transition per night, and verifies money, produce, basket state, the four plates, the wardrobe and pet food are conserved. |
| Continuous seven-day Normal-speed browser run | Not Verified | The browser exercised targeted scenarios. The consecutive day run was automated. |
| Physical phone or tablet | Not Verified | The viewport suite checks browser-scale input and compact layouts. Physical touch devices were outside this run. |

`node --test tests/*.cjs` passed **88 of 88** tests. See `tests/day1.cjs` for the release scenarios. The updated game title screen also loaded at the local play address with no console errors in that check.

## Root causes and files

- `src/main.js`, `src/systems/time.js`, `src/systems/routine.js`, `src/systems/bedtime.js`, `src/systems/kitchen.js`, and `src/systems/bathroom.js` replace forced midnight rollover and out-of-date chore gates with shared bed routing and current-day meal and brush records.
- `src/systems/economy.js` and `src/systems/merchant.js` keep supplies accessible during the next daylight hours when the household is still on the previous gameplay day.
- `src/systems/companion.js`, `src/main.js`, `index.html` and `routine.css` add assigned household actions using existing tools, routes and checkpoints. Cancelling leaves actual unfinished work on its existing object.
- `src/systems/lucky.js`, `src/ui/lucky.js` and `src/scenes/lucky-art.js` extend the original dog’s commands, feeding, movement and reactions. `src/systems/world.js` provides the two sofa and bed approach points.
- `src/systems/save.js` and `src/ui/bathroom.js` support resumed late-night play, shared bedtime and version 17 persistence. Current design rules are recorded in `GAME_DESIGN.md`, `AGENTS.md`, `BUG_REPORT.md`, `CHANGELOG.md` and the corresponding gameplay documentation.

## Myanmar countryside redesign

| Check | Result | Evidence |
| --- | --- | --- |
| Imported eight-plot save | Pass | An automated version 17 fixture preserved crop IDs, growth and watering, then added two empty beds. |
| Expanded landscape navigation | Pass | Automated routes reached all ten beds, pond, both farmyard exits and open land. The main pond footprint remained blocked. The browser displayed both rows and Thihan tilled Plot 10. |
| World and camera | Pass | Browser travel reached the farmyard, house and merchant lane through existing portals. Zoom changed the scene scale by 1.25× and reset restored the overview. |
| Rooms and cleaning | Pass | Desktop browser opened all four room views. Juju swept the living-room dust and its contextual marker cleared. |
| Fishing and saved catch | Pass | Thihan discovered the free rod, approached the pond, cast and reeled in a 0.55 kg catfish. The same fish appeared in his hands in the inventory after reloading. |
| Responsive HUD | Pass | Browser viewports at 390 × 844 and 844 × 390 filled the available area and kept pause, tools and basket controls in bounds. |
| Physical touch devices and production deployment | Not Verified | Checks ran against the local build. |

The full suite passed **89 of 89** tests for this update. The tested browser paths produced no console errors.

## Roof and stylized vegetation

- Compared the main roof in the browser across six zoom levels from 0.8× to 2.3× and five pan positions. Both sunset and night were compared against daylight for each view. All 40,432 visible roof sample checks passed, with visible window pixels lighting separately.
- Loaded the night farmyard through the game, inspected the close zoom, reset the camera and checked Plot 10 and the branch and stone markers. The browser reported no console errors during this check.
- The replacement atlas is 1024 × 512 and about 267 KB. Its sprites share the existing world tint and use the original planting anchors and collision footprints.
- The GLB source files were absent from the supplied attachments and workspace. The verified build uses original meshes based on the supplied vegetation reference.

## Daily plant resources

- All 22 producing plants have reachable fresh interactions and valid fallen pickup points. The navigation regression checks both farmyard and merchant road.
- Seven consecutive household mornings verify that harvests return the next morning and missed resources fall, expire and return on schedule. Crossing midnight leaves the household-day cycle intact. Version 17 slot migration and version 18 reloads preserve the expected plant and stock states.
- Every species yields the configured items. The bamboo batch fits exactly in three free basket slots and remains untouched with only two free. Tests also check duplicate collection, single-item retrieval and transfer to the refrigerator.
- In the browser, Day 1 collection yielded three mangoes, removed the marker and retained the basket count after reload. Day 2 showed collectible fallen artwork and supported pickup directly on the ground. With eight basket slots occupied, the three-mango pickup was rejected and the pile remained available. Day 3 showed no mango collection action and Day 4 showed fresh mangoes again.
- `node --test tests/*.cjs` passed **92 of 92** tests.

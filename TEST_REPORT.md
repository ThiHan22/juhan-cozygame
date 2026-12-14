# Living Together test report

## Phase 5.7.0E.3 · Ko Phone Play Draft pilot

- Full regression suite passed **274/274**, including both World Studio browser tests.
- Studio imported and hash-verified all 24 original 384 × 512 RGBA PNGs. Actual Play Draft exercised all six cels in each heading, foreground-bench occlusion, and the return to the original idle anchor. The other 17 residents stayed stationary.
- No publication occurred. The [pilot report](docs/PHASE_5_7_0E_3_KO_PHONE_PILOT.md) records direction, scale, ground-contact, and gait issues for review.

## World Studio Git publishing

- Full suite passed **274/274** with both browser regressions enabled.
- A disposable Git checkout verified that saving a draft and canceling publication leave the tracked file unchanged. Confirmed publication produced a one-file Git diff, preserved the previous bytes in a backup, and kept the local draft and publication unchanged.
- The repository game loaded the new map with separate preview save slots. A static deployment-shaped server loaded the map and returned HTTP 404 for editor files, Studio endpoints and the private store.

## Phase 5.7.0E.2 · Living NPC foundation

- Full regression suite passed **269/269** with both World Studio browser tests enabled. Zero failures or skips.
- The seven new tests cover stationary fallback, four-direction frames, route and clock behavior, dynamic depth, transparency and frame ordering, and draft persistence.
- Isolated Chrome verification exercised Ko Phone’s Inspector, preview overlays, an incomplete import, undo and redo, draft reload and Play Draft. The approved still and existing published map were preserved.

## Phase 5.7.0E.1 · NPC asset and animation audit

- Full regression suite passed **262/262**, including both isolated World Studio Chrome tests. Zero failures, skips or timeouts.
- The approved Village Road map passed 23 validation checks with zero warnings. All 18 resident stands were valid and their dialogue targets were reachable from the Farmyard arrival. See the [NPC audit](docs/PHASE_5_7_0E_1_NPC_AUDIT.md).

## Phase 5.7.0D · Player movement and animation

- All 261 automated tests passed across the final runs. The combined run passed 260 and timed out on the cache-bypassing Studio startup test. That test passed when rerun by itself against the same release. Coverage includes isometric facing, rear art fallback under reduced motion, braking, dawn animation reset, area and character presets, and Play Draft persistence.
- Playable Chrome verification completed the four headings for both actors indoors and outdoors, eight bridge crossings, scene portals, a mid-route destination change, and four overnight transitions through Day 5. Landscape iPad emulation covered touch locomotion and camera isolation.
- Matched Village Road samples held a 16.7 ms median frame interval before and after in desktop and tablet profiles. See the [movement and artwork report](docs/PHASE_5_7_0D_PLAYER_MOVEMENT.md).

### Focused bridge visual verification

- All 262 automated tests passed across the core and browser runs. The combined browser run timed out on startup. The startup regression passed by itself, and draft persistence and Play Draft passed.
- Recorded 16 approach-to-exit crossings with both characters at 1× and 1.95×. Across 2,107 sampled mid-deck frames, the recorded feet used the calibrated deck anchor and the foreground rail drew after the actor.
- Verified both characters’ four-direction indoor gait and outdoor jog/fallback. An actual click on the raised lower deck reached the unchanged walkable midpoint.

## Phase 5.7.0C · Living water and bridges

- Full suite **255/255** with the browser regressions enabled. Chrome Play Draft verified eight bridge trips, dock fishing, water collision and saved water overrides. Touch checks used landscape iPad emulation. See the [water and bridge report](docs/PHASE_5_7_0C_LIVING_WATER.md).

## Phase 5.7.0B.1 · Studio initialization hotfix

- Full suite **246/246** including the 241-test baseline, three release tests and two browser tests.
- The installed macOS launcher restarted the permanent Studio. Chrome bypassed cache, rendered all eight workspaces and verified thumbnails, inspector, scaling, undo and redo, visual controls and Play Draft. The browser save and load check used a disposable store. See the [hotfix report](docs/PHASE_5_7_0B_1_STARTUP_HOTFIX.md).

## Phase 5.7.0B.1 · Global World Studio

- The full suite passed **241/241**, including the 234-test baseline and seven additional area tests.
- Desktop Chrome verified matched camera screenshots, separate drafts, interior and Farmyard editing, restart persistence and every Area menu entry in Play Draft. See the [global Studio report](docs/PHASE_5_7_0B_1_GLOBAL_STUDIO.md).

## Phase 5.7.0B · Village rendering prototype

- Baseline **229/229** and final **234/234** automated tests passed.
- Desktop Chrome checked three matched lighting comparisons, foreground opacity, settings history, restart persistence and the actual Play Draft renderer. Landscape iPad Chrome emulation checked the Studio touch controls. See the [rendering report](docs/PHASE_5_7_0B_RENDERING.md).

## Phase 5.7.0A · Sweet Home World Studio

- The baseline passed **213/213** and the final suite passed **222/222**. Added schema, anchor and footprint transforms, four-direction expansion, negative navigation rows, bridge validation, save relocation, and save-isolation coverage.
- Desktop Chrome verified editor operations, draft reload, JSON import and export, actual gameplay preview, local publication and restoration. A blocked Village 1 portal was rejected. The corrected test map passed **23** route and crossing checks.
- Median Studio frame interval was **16.7 ms** for the approved and expanded overviews. See the [World Studio report](docs/PHASE_5_7_0A_WORLD_STUDIO.md) for measurements, controls and limitations.

## Phase 5.6.9A · Night lighting revision

- The baseline passed **209/209** and the revision passed **213/213**. Added coverage for 23 residence and field-house descriptors, night activation, shared camera coordinates, scene isolation and clipped reflections.
- Desktop Chrome passed normal gameplay, Night save reload, portal travel, overview and 3× zoom. Chrome iPad emulation passed pan, pinch, stable world-space light positions and HUD isolation. Physical iPad and Safari were outside the test run.
- Revised desktop median frame interval was **16.7 ms** at normal zoom and overview. See the [night lighting report](docs/PHASE_5_6_9A_NIGHT_LIGHTING.md) for renderer cost, art limitations and verification details.

## Phase 5.6.9 · Dynamic lighting and atmosphere

- The baseline passed **203/203** and the final suite passed **209/209**. New tests cover clock interpolation, midnight, save-backed times, viewport culling, water clipping, reduced motion and HUD isolation.
- Playable Chrome verified the phase controls, Night reload, Village Road–Farmyard–My Home travel, and 3× zoom. Chrome iPad emulation verified pan, pinch, unchanged world light coordinates and the fixed HUD. Physical iPad and Safari were outside the test run.
- Desktop median frame intervals were **16.6–16.7 ms**. No quarantined lighting or river assets were requested. See the [lighting report](docs/PHASE_5_6_9_LIGHTING.md) for the phase and memory breakdown.

## Phase 5.6.8 · Village economy

- The baseline passed **198/198** and the final suite passed **203/203**. New cases cover catalog validity and retail resale checks, insufficient funds or stock, bag capacity, quote replay, shared wallet, day rollover, accepted and completed requests, timed production sales, fish sales, the 50,000-coin milestone and v28 saves. Existing pet, livestock, fishing, navigation and camera tests passed.
- Playable Chrome verified purchases and sales, rollback on rejected storage, daily gate and shop orders, paid equipment and delivery persistence, and real overnight restocking. A separate playable run harvested and stored paddy, waited for the 40-second mill job, collected one batch, sold two rice for 16 coins and reloaded the resulting wallet and stock.
- Chrome iPad emulation loaded a v28 fixture, distinguished pan and pinch from a deliberate shop tap, and completed a purchase. See the [village economy report](docs/PHASE_5_6_8_VILLAGE_ECONOMY.md) for the service matrix, prices and frame measurements.

## Phase 5.6.7 · Animals, wildlife and living village

- The baseline passed **196/196** and the final suite passed **198/198**. Coverage includes asset identity, habitat placements, reachable pet targets, fixed ground animals, water bounds, per-day care and version-28 loading.
- Desktop Chrome verified pet approach, bag consumption, both characters sharing the daily limit, friendship persistence and next-day feeding. Chrome iPad emulation verified that drag and pinch leave the panel closed and a deliberate tap opens it.
- House startup requested zero village animal textures. See the [wildlife report](docs/PHASE_5_6_7_VILLAGE_ANIMALS.md) for the artwork inventory and performance comparison.

## Phase 5.6.6 · Village NPC integration

- The baseline passed **194/194** and the final suite passed **196/196**. Verified source assets and approach positions for all 18 residents, including the corrected Ma Myat and Gyi Gyi Moe mappings.
- Chrome verified dialogue, an 8-coin tea purchase and reload, a 10,000-coin mill order, and the existing market panel. Chrome iPad emulation verified that dragging and pinching leave dialogue closed and a deliberate zoomed tap opens it.
- See the [NPC report](docs/PHASE_5_6_6_VILLAGE_NPCS.md) for texture and performance comparisons.

## Phase 5.6.5 · Navigation, camera and player movement

- The baseline passed **188/188** and the final suite passed **194/194**. The flood reached **2,867.81 tile²** and found no disconnected sample. Route tests cover field-house approaches, wet targets, both deck directions, invalid saves, and alternating route searches.
- Desktop Chrome crossed both bridges in both directions, verified both characters’ four directional six-frame walks and idle transitions, and passed destination replacement, water rejection, portal travel and dock cast reload. Chrome iPad emulation passed pan, pinch, and a tap crossing. Native Safari automation was disabled.
- See the [movement report](docs/PHASE_5_6_5_VILLAGE_MOVEMENT.md) for camera and route measurements, comparison against Phase 5.6.4, and device coverage.

## Phase 5.6.4 · Village decoration

- The baseline passed **186/186** and the final suite passed **188/188**. Decoration checks cover all house entrances, reserved gathering spaces, dry footprints, and passable ground planting.
- Desktop Chrome passed both playable bridge crossings, the three existing shop panels, portal travel, and a dock fishing save and reload. Chrome iPad emulation passed pan, pinch and tap-to-walk across the upper bridge. Physical iPad and Safari were unavailable.
- Village Road retained **2,864 tile²** of connected standing ground. See the [decoration report](docs/PHASE_5_6_4_VILLAGE_DECORATION.md) for Phase 5.6.3 comparisons and texture measurements.

## Phase 5.6.3 · Master village reconstruction

- The baseline passed **184/184** and the reconstruction passed **186/186**. Coverage includes connected area, water and building collision, both bridges, dock and stairs, portal arrivals, the live village's camera bounds, resident route recovery, and legacy and current save round trips on Days 1, 2 and 5.
- Playable desktop Chrome passed both bridge crossings, the Village 1 portal, Village Road–Farmyard and Farmyard–House travel, and a river cast save and reload. Chrome iPad emulation passed pan, pinch, fixed HUD and an upper-bridge tap crossing. Physical iPad and Safari were unavailable.
- The gallery and playable market displayed the registered vegetable market image. There were no missing texture paths or unexpected browser errors. The [reconstruction report](docs/PHASE_5_6_3_VILLAGE_RECONSTRUCTION.md) records layout, texture and performance measurements.

## Phase 5.6.2A · Asset Repair V3

- Complete suite passed **183/183** before repairs and **184/184** afterward. The registry check preserves previous source hashes, validates stable replacement IDs, and excludes the two held V3 cuts and all 11 lighting cuts.
- Chrome decoded 188 distinct image paths and rendered all 17 comparisons against three backdrops. The playable smoke test passed travel, inventory and version-28 reload with zero staging requests or missing image paths. See the [repair validation report](docs/PHASE_5_6_2A_ASSET_VALIDATION.md).

## Phase 5.6.2 final village assets

- The initially missing environment files blocked the baseline. Restoring their tracked versions produced a passing **181/181** baseline. After adding asset validation coverage, **183/183** tests passed.
- Local Chrome decoded all 153 reviewed image paths. It passed preview category, quarantine, background and anchor controls. The playable smoke test passed House, Farmyard and Village Road travel, inventory and a version-28 save reload. The game requested zero staged textures and reported zero unexpected errors or missing paths.
- [Asset validation report](docs/PHASE_5_6_2_ASSET_VALIDATION.md) documents the nine packs, quarantined images and placement checks for the next phase.

## Phase 5.5.3 chicken and livestock

- A playable desktop Chrome run bought the 5,000-coin coop, received it the next morning, installed it through Edit Farm, bought three 1,000-coin chickens in the workshop’s Livestock tab, and blocked a fourth order. The paid flock arrived at the installed coop.
- Two hens took two Broken Rice each and ran the 60-second batch. The third Feed button disabled with one Broken Rice left. Reloading active feeding and Juju’s cleaning deducted neither feed nor energy again. Both eggs collected into Main Storage. The normal overnight flow reached Day 5, preserving the flock, the collected eggs and daily cleanliness. An independent overnight test also carried an active egg timer and a waiting egg through Days 4 and 5.
- A separate desktop run started with full Main Storage. The egg stayed ready during a live coop drag and after the move was confirmed. Freeing one storage space let it collect once. Thihan completed the 15-second sweep and restored full cleanliness.
- Chrome emulation at iPad landscape and phone portrait sizes passed tapping Feed, disabling a second feed when resources ran out, showing production progress, and pinching without opening the coop. Physical iPad, phones and Safari were unavailable.
- The automated suite passed all 168 tests. It includes installed-equipment requirements, paid capacity, legacy feed batches, old flocks, storage-only inputs and outputs, saved cleaning and bounded hen movement.

### Files changed in this pass

- Gameplay and rendering — `src/main.js`, `src/systems/economy.js`, `src/systems/production.js`, `src/systems/upgrades.js`, `src/scenes/production-art.js`
- UI — `index.html`, `market.css`, `src/ui/market.js`, `src/ui/production.js`
- Coverage and design — `tests/day1.cjs`, `TEST_REPORT.md`, `ROADMAP.md`, `TASKS.md`, `GAME_DESIGN.md` and the animation, placement, production, inventory and trading guides in `docs/`

## Phase 5.5.1–5.5.2 farming and production

- Playable desktop Chrome cleared and tilled a new field tile, planted and watered all nine illustrated crops, and waited until all were ready. Cabbage, chili and mung bean were harvested and transferred to Main Storage. A separate full-bag test kept a ripe tomato intact, then freed space and collected its five tomatoes once. The pond refilled the can to ten uses.
- The playable workshop showed all four machines and their prices, locked the grinder and press until their prerequisites, saved a savings goal, and charged 10,000 coins for the Rice Mill. The delivery arrived the next morning and was installed through Edit Farm. The ordinary sleep sequence reached Day 5.
- All six recipes ran with their configured clocks in Chrome. Drag and tap preparation started the Rice Mill, which resumed after reload with the paddy already deducted. Rice milling and peanut pressing granted both outputs together. A full Main Storage kept both completed mill products in the machine. Moving it in Edit Farm preserved the batch, and freeing space let both products be collected once.
- An active mill job and growing paddy survived the village round trip, entering the house, switching characters and the normal overnight transition. iPad-emulated Chrome passed touch ingredient selection and started Mohinga with a selected freshwater fish, rice noodles and chickpea flour. Stocked Fish Curry was available with onion and peanut oil.
- Chrome touchscreen emulation passed pan, tap, anchored pinch, gesture handoff, 3× zoom and reset. Desktop mouse and wheel controls passed. Physical iPad and Safari coverage was unavailable.
- All 166 automated tests passed. Recipe defaults are checked against the supplied pack config. The suite also checks harvest timing, prerequisites, capacity, reloads and continued legacy sesame outputs.

### Files changed in this pass

- Entry and styling — `index.html`, `market.css`
- Systems and gameplay — `src/main.js`, `src/systems/economy.js`, `src/systems/farm-terrain.js`, `src/systems/farm.js`, `src/systems/kitchen.js`, `src/systems/production.js`, `src/systems/save.js`, `src/systems/scenes.js`, `src/systems/upgrades.js`
- Rendering and UI — `src/scenes/crop-art.js`, `src/scenes/outdoor-art.js`, `src/scenes/production-art.js`, `src/scenes/world-art.js`, `src/ui/inventory.js`, `src/ui/market.js`, `src/ui/production.js`, `src/ui/progress.js`
- Tests and design notes — `tests/day1.cjs`, `TEST_REPORT.md`, `GAME_DESIGN.md`, `ROADMAP.md`, `TASKS.md`, and the crop, farming, economy, village, merchant, production, save, shop, town and upgrade guides in `docs/`.

## Phase 5.4.3–5.4.5 Myanmar home and daily life

- Playable desktop Chrome verified both bathing routes and covered scoop poses, the circular timer, one draw per bath, and hygiene at 100 for each bather. A reload resumed Juju’s bath without spending another unit of water. Juju mopped the bathroom, swept, made the bed, collected dirty outfits and finished automatic handwashing.
- Desktop Chrome verified individual seat recovery, two distinct settee seats, radio toggle, insufficient tea stock, individual and shared tea, optional snack deduction and a reload during tea with no duplicate deduction. Ma Thida’s tea and snack purchases added items to Thihan’s bag and charged the shared balance.
- Adopted Lucky accepted an indoor invitation from the farmyard. His existing pet, play, sit and sleeping poses rendered in the living room. Pet and play awarded friendship on completion. Both characters rendered their own sleeping sprite at the correct pillow. The normal overnight sequence reached Days 2 through 5 and both returned to idle at each wake.
- The existing stove and dining checks passed for ingredient shortages, desktop ingredient drag, cooking save and reload, single serving, and shared dining. Steamed Rice used the actual 30-second timer and Mohinga the actual 60-second timer. The stove remained accessible on Days 3–5.
- Chrome emulation at iPad landscape, Android phone portrait and iPhone portrait sizes passed one-finger diagonal pan, tap on release, anchored pinch, gesture handoff, 3× zoom and reset. Desktop mouse drag, wheel pan and Ctrl-wheel zoom passed. Physical touchscreen and Safari coverage was unavailable.
- The automated suite passed all 164 tests. The new tests cover saved bath progress, bathroom dirt, exact tea and snack deduction, and indoor Lucky state.

### Files changed in this pass

- Runtime and art — `src/main.js`, `src/entities/character-pack-poses.js`, `src/entities/character-visuals.js`, `src/entities/characters.js`, `src/scenes/production-art.js`, `src/scenes/world-art.js`
- Systems and UI — `src/systems/audio.js`, `src/systems/bag-inventory.js`, `src/systems/bathroom.js`, `src/systems/chapter.js`, `src/systems/housekeeping.js`, `src/systems/kitchen.js`, `src/systems/lucky.js`, `src/systems/quick-housekeeping.js`, `src/ui/lucky.js`, `src/ui/world-targets.js`
- Tests and documentation — `tests/day1.cjs`, `ROADMAP.md`, `TASKS.md`, `TEST_REPORT.md`, `docs/ANIMATION_ARTWORK_GAPS.md`, `docs/DAILY_ROUTINE_SYSTEM.md`, `docs/HOUSEKEEPING_SYSTEM.md`

## Phase 5.4 Myanmar kitchen and dining

- Day 1 in playable desktop Chrome reproduced disabled Cook actions for missing ingredients and locked Fish Curry. A real ingredient drag and tap enabled Steamed Rice. Starting deducted one rice and water from Main Storage. Juju transitioned from walking to preparation and stirring. The 30-second batch resumed after reloading, went into storage once, and produced a single individually eaten portion while another stayed in storage.
- Day 2 used an isolated shared-stock fixture with noodles, chickpea flour and one identifiable freshwater fish. The 60-second Mohinga batch withdrew the ingredients once, consumed the reserved fish, and showed the selected dish at both floor seats. Both diners completed the meal. A separate stored-Mohinga run verified Gentle Smile during eating. Days 3, 4 and 5 were reached through the normal overnight flow and reopened the stove successfully.
- Chrome iPad emulation verified ingredient taps, a touch drag, camera zoom controls and a two-finger pinch. A physical iPad and iPadOS Safari were unavailable for the test.
- All 161 automated tests passed. The kitchen checks cover locked recipes, old cooking durations, water and ingredient cancellation, individual and shared portions, meal reloading, and the shared happiness bonus.

## Final Juju and Thihan Gentle Smile and running

- The local playable Chrome game exercised both characters on Days 1, 2, 3 and 5 after ordinary night transitions. Each checkpoint tested indoor walking and standing, exit and entry, a walk-to-run-to-idle transition on the farmyard, and all eight authored frames. The Village Road tests on Days 1 and 5 exercised the mirrored and rear-view directions and returned through the farmyard. The final Day 5 reload retained Thihan and indoor idle. Open-ground probes used isolated files with valid character positions.
- Juju’s live sweep rendered the Gentle Smile overlay over the original broom cel. Playable screenshots verify the approved idle faces, south-east run poses, shoulder bags and ground alignment. Alternate wardrobe colors rendered on Days 2, 3 and 5.
- iPad landscape and Pixel 7 portrait Chrome emulation completed runs for both characters in the farmyard and village. Separate iPad and iPhone geometry emulation verified that drags and pinches moved the camera while Thihan stayed still and browser zoom remained at 1. This run used browser emulation. Physical touchscreens and iPadOS Safari were unavailable.
- All 159 automated tests passed. They cover both eight-frame clips, their original facings, shared anchors, clothing-mask registrations, emotion assets, and gesture cancellation.

## Juju Gentle Smile and running

- Desktop Chrome showed the walk-to-run-to-idle transition and all eight running frames in the farmyard and village. South-east used the supplied cels, south-west mirrored them, and north-west used the rear-view rig. The playthrough used normal sleep to reach Days 2 and 3. Both later days rendered the full run cycle with the saved alternate outfit.
- Chrome touch emulation passed outdoor running in both scenes with an iPad landscape viewport and a Pixel 7 portrait viewport. A separate tablet test verified the indoor walking limit and that panning and pinching did not start a route. The outdoor double tap kept browser zoom at 1. Physical touchscreen devices and iPadOS Safari were unavailable.
- The automated suite passed 158 tests, including fixed-scale running cels, wardrobe masks, direction and gesture cancellation.

## Mobile camera gesture follow-up

- Chrome emulation verified several move events in a single one-finger drag, tap on release, a pinch immediately after a two-finger pan, and one-to-two-to-one contact handoff. Tests covered the house, farmyard and village in landscape iPad emulation, and the house in iPhone and Android portrait emulation.
- The tablet run verified both zoom limits, camera reset, selected doghouse dragging, pinch cancellation, empty-ground panning in Edit Farm and working touch controls after sleep. The Android run scrolled a populated inventory independently of the camera. Desktop Chrome verified mouse drag, ordinary wheel pan and Ctrl-wheel zoom. Native trackpad gesture handling was exercised in automated tests. Physical touchscreen devices and mobile Safari were unavailable.
- All 156 automated tests passed.

## Character rendering and mobile camera

- Local Chrome played through nine normal shared bedtimes and reloaded Day 10 at 6:00 AM. Juju and Thihan each rendered all six walking frames in all four facings on Days 1, 2, 3, 5 and 10. Day 1 also exercised both characters in the farmyard and village, with the normal portal and loading flow in both directions. Direction probes used open navigation positions in isolated test slots.
- Each direction returned to neutral idle in the same facing with the same head artwork and body geometry. The indoor and outdoor gameplay recordings show the separate outdoor bag and the bag-free house gait. Juju's in-game broom sweep used the authored frames and its success expression returned to neutral. On isolated saves from each tested day, Juju swept and Thihan rendered the front-facing watering sequence and spent exactly one watering charge. Lucky rendered his idle and sit poses on those saves. Day 10 also rendered Lucky’s restored petting, playing, eating and nighttime sleep poses.
- Chrome touch emulation passed one-finger diagonal pan, tap on release, anchored pinch, the two-to-one-finger handoff and camera reset. Landscape tablet emulation ran across the house, farmyard and village with the 0.75× and 3× zoom limits, and verified zoom again after reaching Day 2. Phone-sized portrait emulations passed in the house. An Android-sized touch emulation scrolled a populated inventory without moving the camera.
- A selected doghouse drag showed a preview in Edit Farm. A pinch discarded that preview and empty-ground dragging panned the farm. Desktop Chrome passed mouse drag, ordinary wheel pan and Ctrl-wheel zoom. The viewport tests also exercised WebKit-style native gesture events and their overlap with Ctrl-wheel. Physical Android or iOS devices and Safari were unavailable for this run.
- All 155 automated tests passed. The character tests cover temporary emotion expiry without restarting gait, common proportions and indexed ground contacts. The viewport tests cover world-aligned camera transformations, pinch cancellation, click suppression and separate HUD input.

## Phase 5.3 live character animation

- All 149 automated tests passed. The character tests cover four-direction selection, fixed walk scale, per-frame ground contact, the eight-fps distance cadence, bag-free indoor idle, fitted farm actions and the work-to-idle transition.
- In local Chrome at 1440 × 900, Thihan walked in all four directions on the farm and Juju walked in all four directions on Village Road. In each direction, six distinct frames appeared in 600–617 ms between the first and sixth frames. Releasing movement returned the character to idle.
- At home, Juju swept with the illustrated broom while Thihan used the approved bag-free idle. Pausing froze the pose and progress meter. Saving and loading resumed the same job and cleared the original dust. The eight-second sweep and the 20-second housekeeping cap remained in place.
- The live farm tests used one watering charge, harvested five tomatoes, and caught one fish using the live line and reel. The three-second pond refill resumed after switching characters and reloading. The pet interaction updated friendship once. Shared sleep drew both characters at their pillows and advanced the day once.
- Warmed Chrome render samples of 69 frame intervals per scene showed a 16.7 ms median and 95th percentile in the house, farmyard and village on the test machine. The playtests found no page errors or failed sprite requests.

## Master visual integration, Phases 5.1 and 5.2

- The importer reproduced the same catalog across runs. The character tests check all 506 unique image paths, PNG dimensions, visible bounds, animation pivots and shared files. The complete suite passed 147 tests.
- Chrome play tests used isolated saves. Juju swept with the supplied frames, walked from the house through the farm to Village Road, and retained the existing camera controls. Thihan harvested five tomatoes into his bag and caught one fish using the normal rod and reel actions. The live line followed the illustrated rod tip.
- Lucky’s new sprite rendered in the world and pet profile. The timed Pet action awarded friendship once. Juju and Thihan both rendered in the existing bed and advanced the day once. The character preview rendered the supplied and clipped poses without page errors or failed pack requests.
- The existing Chrome camera regression passed for desktop scrolling, drag and zoom, fixed HUD, scene transitions, world-anchored scenery, and pinch and translation on emulated phones and tablets.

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

## Gifts and relationships

- Thihan harvested three padauk flowers in the browser, chose one from the basket, and confirmed it for Juju. Juju’s happy portrait and the reward appeared, and the basket showed two flowers afterward.
- An isolated version 18 save verified both gifting directions. Backing out of confirmation preserved all three flowers. Juju received the padauk gift for 10 relationship points, and Thihan received a mango for another 5. Reopening the gift picker on the same day blocked a second gift to the same recipient. Reloading preserved the 15 points and the daily limit.
- The illustrated picker fit a 390 × 844 browser viewport, and confirmation worked at 844 × 390. The browser logged no errors during gifting.
- The automated suite covers all five rewards, the happiness ceiling, physical item ownership, inaccessible storage, the household day after midnight, next-morning eligibility, older saves and rejected slot writes. `node --test tests/*.cjs` passed **95 of 95** tests.

## V2 Phase 1

### Repository audit

The existing Canvas game already provided three connected scenes, farming and real-time crop growth, the pond and fishing rod, two independent characters, manual household activities, physical inventory, relationship gifts, merchant trading and Lucky. The town square and shops did not exist. The merchant road ended at a chapter barrier.

The live V1 progression was coupled to continuous clock crossings, a rent ledger and landlord visit, seven authored chapter days, a dinner and toothbrushing sleep gate and a Day 4 rescue. Phase 1 removes those live gates and retains the prior art, legacy save data and reusable character interactions. Existing ten-bed saves keep previously cultivated expansion plots. New games start with eight.

### Playable browser checks

- Completed the owned-home opening and saw 500 coins on Day 1. Walked from the house through the farmyard to the merchant road at 6:00 AM. Eight plot markers were visible. The signed town approach was visible from the lane.
- Advanced through noon, 5:00 PM and 9:00 PM. The afternoon cart opened, and cancelling its closing confirmation kept Afternoon. Sleeping from the road routed both characters home and advanced to one 6:00 AM dawn with unfinished tasks. Reload retained the day.
- Loaded a version 19 Day 7 save with 428 coins, separate energy levels and a dirty plate. Opened the manual sink, applied soap, then reached Day 8 without chores or dinner. The dish remained available and Load Game showed the V1 backup.
- Tilled, planted and watered a carrot with separate actions. Switched characters to rest and returned to harvest three carrots. Juju reached 100 energy while the clock still showed 6:00 AM.
- Served optional breakfast and selected only Juju to eat. Her energy increased from 44 to 64, Thihan stayed at 57, and the second portion remained available.
- Exercised the phase control in an 844 × 390 landscape browser viewport and checked the 820 × 1180 tablet layout. Physical touch devices were not used.

### Automated checks and remaining work

`node --test tests/*.cjs` passed **99 of 99** tests. The V2 additions cover explicit transitions, repeat dawn prevention, legacy Night mapping, productive plot retention, export of the original slot, the saved Lucky trigger and individual plate and energy changes. Existing fishing, storage, gifts and navigation regressions also passed.

The full town, equipment shops, Quick Mode for either character, saving goals, machines, animals and wholesale are scheduled for later phases. A practical Phase 2 task is to add one assignable Quick Wash action using the existing plate IDs and energy rules, then reuse that flow for sweeping and laundry.

## Sweet Home V2 expanded farm

`node --test tests/*.cjs` passed **103 of 103** tests. The four terrain regressions cover viable grid coordinates, routing into all three fields, protected paths and fixtures, all five clearance types, tool and energy checks, failed deposits, duplicate prevention, 40 simultaneous plantings, exact crop yields and capacity release. A version 20 fixture keeps the ninth and tenth plots, watering and growth, and restores money, pantry contents, fishing, repairs, Juju’s energy and Lucky. The version 21 write retains an exportable original.

| Local Chromium check | Result |
| --- | --- |
| Fresh Day 1 | Juju swept the living room, walked through the house portal and discovered eight seeds at the existing weed patch. |
| Complete crop loop | Juju cleared a branch, received one wood for two energy, tilled, chose and watered chilli, then harvested six while Thihan fished. The seed chooser showed crop art, stock and planted capacity. |
| Save and removal | Reload preserved harvested soil. The original farm backup appeared in Load Game. Removing the empty plot required confirmation and returned the tile to grass without resetting its cleared status. |
| Concurrent actions and next day | Thihan completed a timed clearance after switching to Juju indoors. Shared bedtime advanced to Day 2 with the same tile cleared and exactly one wood awarded. |
| Camera and touch | Desktop wheel pan and keyboard zoom passed. Emulated 390 × 844 phone portrait and 1024 × 600 tablet landscape passed tap-to-clear, tap-to-till, portrait switching and pinch without triggering a crop action. |
| Rendered views | Captured fresh Day 1 before and after at 1440 × 900, plus a cultivated sample and its Build Mode view. The cultivated sample used an isolated preview save. |

Physical phone and tablet hardware were outside this run. Future buildings, machinery, livestock and upgraded clearing tools remain scheduled for later milestones.

## Sweet Home V2 Quick Housekeeping

`node --test tests/*.cjs` passed **106 of 106** tests. The housekeeping regressions cover all seven configured durations, job and station exclusivity, pause and save restoration, normal energy charges, the original plate and outfit IDs, and one reminder after two skipped days.

| Local Chromium check | Result |
| --- | --- |
| Background work and persistence | Juju and Thihan mopped and swept independently, kept working after switching characters and changing phase, froze during Pause, and finished after reloading. Both spent their existing five-energy cost. |
| Quick dishes and laundry | Thihan washed two dirty reusable plates into the rack. Juju collected and handwashed two outfits. Thihan fetched and hung the original damp outfits on the garden line. |
| Optional manual mini-games | Completed soap, scrub, rinse and rack, and completed basin filling, soaking, soaping, scrubbing, rinsing and squeezing. The manual sink kept its live plate state when a separate quick job completed. |
| Reminder and shared bedtime | A Day 3 slot with two skipped days showed one reminder and partner dialogue. Later dismissed it. Shared bedtime reached Day 4 with the exact saved laundry timer, unfinished basin load and drying-rack plate intact. |
| Compact controls | Assignee selection, task assignment and portrait progress worked in emulated 390 × 844 phone portrait and 1024 × 600 tablet landscape. |

No physical phone or tablet was used in this run.

## Sweet Home V2 activity timing and progress

`node --test tests/*.cjs` passed **108 of 108** tests. The suite checks the seven revised quick-task durations, all five crop timers and yields, ten usable water charges, rejection of invalid watering and early or repeated harvests, and migration of version 22 water, crop and chore progress.

| Local Chromium check | Result |
| --- | --- |
| Housekeeping indicators | An eight-second sweep showed the broom ring, countdown and portrait bar. The ring moved with camera zoom. The task advanced after switching characters, froze during Pause, then showed and dismissed the completion check. |
| Water and reload | The can showed an empty warning at 0/10. One tap on the pond started the three-second refill. Switching indoors and reloading preserved the remaining work. Completion set 10/10 and disabled another refill. |
| Independent crops | Two green crop bars advanced at different rates. The selected potato exposed a 30-second timer and no early harvest control. One watering cost one use. The ready crop showed the harvest action and awarded exactly three potatoes once. |
| Travel and trading | Juju finished a 20-second handwashing batch while Thihan travelled through the farm gate and browsed the roadside shop. Crop growth also continued during trading. The displayed Afternoon phase stayed at noon. |
| Responsive UI | Chrome touch emulation passed at 390 × 844 and 1024 × 600. The activity ring stayed visible, and tapping the tool meter refilled the can. |

Browser testing covered the playable merchant road. The town map remains a separate planned milestone. Phone and tablet checks used emulation.

## Sweet Home V2.1 economy and equipment

`node --test tests/*.cjs` passed **111 of 111** tests. Economy coverage checks all seven configurable prices, the balance required to place an order, rejected future-equipment purchases, single deductions and deliveries, all five existing crop margins, and version 23 migration with a previously paid 1,200-coin order. The migration test retains inventory, energy, Lucky’s rescue day and the original paid amount.

| Local Chromium check | Result |
| --- | --- |
| Fresh Day 1 | Started at 500 coins, previewed unavailable equipment, set a free Rice Mill goal and walked to the Machine Shop. Ordering was disabled with insufficient funds. |
| Bulk trading | From an isolated afternoon save, sold eight tomatoes for 120 coins with Sell All and bought two seeds for 20 coins. The inventory, wallet and goal updated immediately. |
| Order and reload | Opening confirmation left the balance unchanged. Confirming charged 5,000 coins once, recorded the expense and retained Lucky’s milestone. Reload kept the pending Day 2 delivery and offered no repeat purchase. |
| Delivery and inspection | Shared sleep advanced to Day 2. The delivery notice appeared once. Reload kept the installed machine and the player could open inspection from the mill’s workyard marker. |
| Responsive controls | Setting, inspecting and removing a savings goal worked with touch emulation at 390 × 844 and 1024 × 600. |

Six-plot simulations used the live farm, inventory and transaction rules. Mixed crops reached 5,000 coins in approximately 85 minutes, tomatoes in 72 minutes and potatoes with carrots in 108 minutes under the stated batch cadences. These are modeled sessions. The browser checks exercised the transaction and delivery flow using isolated saves. See [earnings assumptions](docs/GAME_ECONOMY.md).

## Sweet Home V2.1 Lucky rescue and friendship

`node --test tests/*.cjs` passed **113 of 113** tests. The suite covers balance latching, rescue checkpoints and legacy adoption stages, exact fish identity and timed feeding, friendship caps, cooldowns across character switches, dry-ground following and fishing companionship, and rest inside the repaired doghouse. Exercise and skipped care leave Lucky safe.

| Local Chromium check | Result |
| --- | --- |
| Eligibility and rescue | A cart sale raised the wallet from 970 to 1,015 coins. Spending down to 975 preserved eligibility, and normal shared sleep triggered the rescue on Day 2. The animation changed frame to frame. A reload resumed the saved line and adoption completed once. |
| Skip and phone touch | Skipped the rescue on a 390 × 844 emulated phone. Reload retained the adoption and left the story closed. |
| Timed care and friendship | Juju started a 3-second pet while control switched to Thihan. A 5-second feed consumed one serving, paused with the game and resumed from a saved timer. A 10-second play filled the first friendship heart. Follow and Stay saved correctly. |
| Shelter | The unrepaired house left the porch available. The doghouse displayed its circular timer during the 15-second repair and a completed model afterward. At Night, Lucky entered the sleeping state at the repaired shelter. |

The playtest used isolated browser saves for the afternoon market, bed positions and repair supplies. Phone testing used touch emulation.

## Sweet Home V2.1 Lucky asset integration

Verified the three archived PNGs match the supplied files byte for byte. The four RGBA atlases contain 31 non-empty frames, including the derived drinking pose. Every frame has a transparent border inside its cell. Composited the atlases on a colored backing to inspect retained fur, cropped edges, foot alignment and clean separation between cells.

| Local Chromium check | Result |
| --- | --- |
| Desktop art and rescue | Loaded all four atlases. Saw Lucky and the larger brown dog animate in the Day 2 story. Reload resumed the protected scene, and adoption completed once after the wallet dropped below 1,000 coins. |
| Pet interactions | Pet, Feed and Play ran for their configured durations. Switching and a paused reload preserved the active feed and its single food deduction. The first heart filled, and Follow and Stay saved. |
| Farmyard repair | One tap as Thihan started the eligible 15-second job at the doghouse. The circular indicator appeared, the repaired sprite replaced the damaged one, and Lucky rested in the repaired doorway at night. |
| Phone and tablet | At 390 × 844 and 1024 × 600, the profile fit the viewport and showed the supplied portrait, breed, mood, current activity and three hearts in the fixture. Tapping Pet worked in both sizes. Skipping the rescue on the phone saved adoption. |

All 113 automated tests passed. Touch devices were tested with browser emulation.

## Sweet Home V2.2 and V2.3 production and shop

`node --test tests/*.cjs` passed **119 of 119** tests. Milestone checks covered paddy and the real crop workflow, rice batches, poultry prerequisites and capacity, one paid feed serving per egg, both oil press outputs, paid flour and noodle upgrades, Mohinga reservations, cooked rice and legacy receipts. All five installed stations have reachable interaction positions. The four archived source sheets match the attachments byte for byte. All 65 packed sprites have transparent and opaque pixels.

| Chromium workflow | Result |
| --- | --- |
| Day 1 shop and pricing | Viewed seven illustrated catalog entries, set a free locked goal, verified the coop prerequisite, and placed a 10,000-coin order at Uncle Ben’s cart. The Rice Mill installed after normal shared sleep. |
| Milling and background activities | Dragged and tapped shared Paddy ingredients, verified that preparation retained stock, then started the batch and paid three Paddy. Pause held time still. Processing resumed after switching to the other character indoors. Reload preserved the batch, and one click collected Rice and Broken Rice. |
| Poultry and oil pressing | Ordered two chickens in separate transactions and advanced to morning. Fed an individual chicken, checked the 60-second job and collected its egg. The Bean and Oil Machine displayed three recipes and deposited both peanut press products once. |
| Myanmar kitchen | Opened Mohinga in the home kitchen and reserved noodles, an identified fish and chickpea flour from three containers. Cancelling returned the inputs. Automated checks completed Mohinga and prepared Fried Rice with stored cooked rice and pressed oil. |
| Touch and layouts | Verified the illustrated shop and recipe cards on Chromium desktop, an emulated 390 × 844 phone and 1024 × 600 tablet. Mouse drag, emulated touch drag and tap-to-add advanced preparation. |

The browser tests used isolated saves with purchased equipment, reserved positions and ingredients. Some production jobs were reloaded near completion to verify live completion and collection. Simulations of six-plot strategies project 150–228 minutes to the revised Rice Mill price. A full-length human session is a separate pacing check.

## Sweet Home V2.4 · Upgrade Center

| Check | Result | Evidence |
| --- | --- | --- |
| Wallet, levels and availability | Pass | Tests cover 500 starting coins, insufficient balance, locked equipment, the two-job limit, duplicate starts, sequential levels and one receipt per purchase. |
| Active timers and save/load | Pass | In Chrome, a paid Watering Can upgrade and Juju energy upgrade continued after switching to Thihan on the village road. Saves taken while paused recorded the same remaining time. Both jobs resumed after reload and ran to completion without further charges. |
| Character and tool performance | Pass | Juju’s displayed capacity reached 120 while Thihan stayed at 100. The upgraded can retained its ten uses until refill. Tests cover new rest durations, farming and housekeeping modifiers, clearing speed, storage capacity and all four fishing odds. |
| Production and kitchen | Pass | In Chrome, two Rice Mill batches processed six Paddy and each output was collected once. Two upgraded kitchen batches reserved their own ingredients, survived reload and became independent ready dishes. The automated suite checks three cooking slots, fish reservation and cancellation, chicken ownership and feed, and frozen timers on earlier work. |
| Responsive layouts | Pass | Chrome covered desktop, tablet and phone layouts, including short landscape and touch emulation. Recorded screenshots show original portraits, active bars, readable cards and a scrollable panel. |
| Physical phone and tablet hardware | Unverified | Responsive and input checks use browser emulation. |

`node --test tests/*.cjs` passed **126 of 126** tests. Browser scenarios used isolated save slots with seeded equipment, positions and ingredients. The two paid upgrade timers ran normally. The machine and recipe end-state checks loaded saved timers close to completion.

## Sweet Home V2.5 · Farm layout and editing

| Check | Result | Evidence |
| --- | --- | --- |
| Farm access and Village Road | Pass | The farm pathfinder reached the house, shed, storage, pond, doghouse, clothesline, gate and merchant pullout. Chrome completed the gate round-trip. The two neighboring house IDs now belong to Village Road. |
| Single merchant and deliveries | Pass | Chrome placed a paid Rice Mill order at the farm, verified that Village Road had no trading target, slept through delivery, canceled the installation preview, then installed the same mill once. |
| Placement and conservation | Pass | Chrome verified fixed-house selection, blocked paths, previews, mouse drag, free relocation, undo and reloading a saved layout. An upgraded Rice Mill kept its running batch and level after moving. Module tests cover planted soil, ground items, tree harvest state, ownership and save migration. |
| Phone, tablet and short landscape | Pass | Touch emulation at 390 × 844, 820 × 1180 and 844 × 390 selected the doghouse and placed it by tapping. The landscape controls leave the central placement area clear. |
| Physical devices | Unverified | Touch input was tested with Chrome emulation. |

`node --test tests/*.cjs` passed **130 of 130** tests. Browser playtests used isolated slots. The ordinary house exit, Village Road gate, merchant order, and placement controls were exercised directly. Saved positions, time and supplies shortened setup for targeted scenarios.

## Sweet Home V2.5 · Living village

| Check | Result | Evidence |
| --- | --- | --- |
| Size and navigation | Pass | The 44 × 30 map doubles the old playable area. The pathfinder reaches all twelve residential doors, the workshop, tea shop, market, eastern road and farm gate. |
| Village life and phase lighting | Pass | Seeded tests exercised resident routes, carpenter work, chick following, nocturnal cats and fireflies, and verified that ground actors stay on navigable tiles. Chrome showed the village by day and at Night with readable paths and markers. |
| Merchant and gameplay separation | Pass | The browser visited the workshop, tea shop and market, verified the workshop samples grant no equipment, and confirmed that Village Road has no merchant target even during Afternoon. |
| Camera and responsive controls | Pass | Chrome exercised desktop drag, wheel zoom and character focus. Touch emulation exercised drag, pinch, camera focus and the farm gate at 390 × 844, 820 × 1180, and 844 × 390. The narrow portrait HUD keeps the routine buttons clear of the character picker. |
| Save compatibility | Pass | A remote village position survives reload with independent character locations, household funds, phase, farm layout, a running machine batch and its upgrade levels. Save version 28 is retained. |
| Frame pacing | Pass | Short local Chrome samples measured frame intervals near 16.7 ms in the tested viewports. These samples reflect desktop Chrome and its touch emulation. |

`node --test tests/*.cjs` passed **133 of 133** tests. The browser exercised normal world controls in an isolated slot. Physical phone and tablet hardware were outside these measurements.

## Sweet Home V2.5 shoulder bags and camera

- All 139 Node tests passed. New regression cases cover v28 migration with overflow and individual fish weights, partial deposits, food filtering, source ownership, ingredient escrow, full bags, and independent upgrade payment and completion.
- Local Chrome playtests used a 1,440 × 900 desktop viewport and touch emulation at 390 × 844, 844 × 390 and 820 × 1,180. Two-finger drag panned at constant zoom, pinch changed zoom, and the scenic layer stayed fixed without moving the character. The Inventory dialog fit all four viewports.
- Desktop playtests loaded v28 stock above capacity, kept a ripe crop on its plot, completed a bag upgrade, collected the full crop yield, partially deposited at the outdoor box, and reloaded the retained quantities. The upgraded artwork appeared in Inventory.
- A second desktop run placed and picked up a crop, switched bag owners, verified the refrigerator filter, cancelled cooking and recovered its ingredients, and completed a machine batch sourced from both inventories. A full bag kept the output at the station until the player deposited items.

## Sweet Home V2.6.1 world scenery and shoulder bags

- All 140 automated tests passed. The suite covers camera transforms, old inventory migration, per-character stock, cooking, production, tool permissions and saved household activity.
- Local Chrome checks confirmed that the scenery and farm terrain use identical transforms during horizontal and vertical panning and zooming. The HUD stayed fixed. At minimum zoom, the panorama blended into the green terrain without the earlier rectangular edge.
- Village Road rendered its green terrain without the panorama. Returning through the farm gate restored the panorama at its original world coordinates. Emulated touch dragging kept the scale, and pinching changed the scale without moving the character.
- A v28 fixture with an equipped harvest basket, obsolete world object, seeds, goods and an individual fish loaded without restoring the basket. Harvesting added the full yield to Thihan’s own bag. Depositing, switching to Juju and reloading preserved the shared stock, independent bags and fish identity.
- The character preview rendered Juju and Thihan with one shoulder bag in all eight walking facings, plus watering, harvesting, fishing and pickup. Sleeping hid the bag.

## Sweet Home V2.6.2 Village scenery and camera gestures

- All 145 automated tests passed. New assertions cover plain wheel panning in both axes, line and page delta modes, duplicate trackpad pinch events in either order, UI input isolation and cancelled touch gestures.
- Desktop Chrome verified vertical and horizontal scrolling, Ctrl+wheel zoom and mouse drag on Village Road. The Home Farm and Village scenery matched their terrain transforms. The HUD stayed fixed. Both scenery assets loaded at first visit, and repeated trips reused the correct painting for each scene.
- Viewed the Village at overview, zoomed in, and at both opposite pan limits at minimum zoom. Continuous world-space grass covered the camera margins and removed the earlier rectangular blend edge.
- Inventory, Upgrade Center, Merchant, Equipment and Settings accepted native scrolling without changing the camera. Walking to a plot and to the merchant worked, and harvesting collected the crop into the active character’s bag.
- Chrome touch emulation verified two-finger pan, pinch and suppression of accidental walks at phone and tablet sizes. Trackpad input paths were checked with browser events, including the native-gesture and Ctrl+wheel overlap in the automated suite.

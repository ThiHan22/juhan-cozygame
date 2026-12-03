# Development tasks

## Implemented in Chapter 1

- [x] Connect the house, farmyard and merchant road with character-specific travel.
- [x] Keep the existing house and preserve six legacy crop slots while expanding to eight plots.
- [x] Add the cottage, pond, seed shed, cart bay, town sign, cleared debris and repairs.
- [x] Persist outdoor state, carryable items and independent character locations.
- [x] Connect the existing clock to world lighting and document the outdoor assets and story.

## Implemented · Independent recovery

- [x] Charge configurable energy costs for existing work.
- [x] Add daybed, stool and nap recovery with separate timers and portrait meters.
- [x] Save and reload in-progress recovery with no offline progress.
- [x] Test simultaneous recovery, background work, scene changes, pause and exhaustion.

## Implemented · Day 1 activities

- [x] Persist object-level housekeeping states and per-character rubbish.
- [x] Add the six-dish sink, pointer scrubbing, per-dish energy and completion.
- [x] Add the approved crops, seed discovery, growth durations and yields.
- [x] Add rod discovery, fishing outcomes and fish inventory.
- [x] Make pond actions visible with any tool, guide players to the free rod and show casting progress.
- [x] Verify Day 1 fishing in the browser and rod discovery on an existing save with its progress intact.
- [x] Preserve older saves, recovery and travel across the new activities.

## Implemented · Mobile controls and camera

- [x] Remove the virtual joystick and its listeners and reserve the full viewport for the world and HUD.
- [x] Route touch taps to walkable destinations, objects, doors, and gates. Show contextual actions and support avatar or portrait switching.
- [x] Check phone portrait, short landscape, and tablet layouts with the hotbar and collapsible panels.
- [x] Cover world hit testing, obstacle routing, camera gestures and HUD input isolation with regression tests.
- [x] Support scroll and drag panning, pinch zoom and return to overview.
- [x] Fit the sink controls and dish states on a short landscape screen.

## Implemented · Sweet Home beta

- [x] Add title art, the opening cutscene, optional onboarding, settings and pause menu.
- [x] Save three slots, migrate older versions, and handle backups and confirmed replacements.
- [x] Advance time with configurable 10-, 20- and 30-minute days, period icons and lighting.
- [x] Support independent sleep, automatic midnight, dawn cards and exactly-once overnight processing.

## Household routine milestone

- [x] A. Shared clock modes, daily thresholds, clothing changes, and skip counters.
- [x] B. Handwash and carry outfits, hang and dry them, then store them in the wardrobe.
- [x] C. Transfer household stock between general storage, basket and refrigerator.
- [x] D. Reserve recipes once and support manual, automatic and assisted preparation.
- [x] E. Resolve required shared meals through the existing world routes.
- [x] F. Preserve the dirty and clean plate backlog across the meal, sink, rack and cupboard.
- [x] G. Verify saves, bedtime holds, routine rollover and the existing world controls.

## Implemented · House views and shared dining

- [x] Open up the interiors and give the four rooms selectable views.
- [x] Add an icon legend and turn on room lighting at 6 PM.
- [x] Move clothes drying entirely to the farmyard and keep the indoor washing stations.
- [x] Give both characters separate dining chairs and a shared-meal request. Keep dishes collectible afterward.
- [x] Check room routing, relocated save positions, and meal request persistence.

## Implemented · Character artwork

- [x] Archive the three supplied PNGs and prepare transparent identity, expression and portrait assets.
- [x] Draw the playable poses from a common anchor and preserve each actor’s activity and outfit.
- [x] Add 12 emotion portraits per character and a local-only preview.
- [ ] Obtain illustrated, character-only movement, chore, furniture and couple keyframes.

## Implemented · Merchant and household economy

- [x] Animate Uncle Ben’s cart on the road and trade from 11 AM to 5 PM starting Day 2.
- [x] Connect buying and selling to the existing household balances and persist each trade and day’s stock.
- [x] Show the finance ledger and handle a single Day 7 or late rent payment.
- [x] Verify trading, price totals, reloads, the cart schedule and compact layouts in the browser.

## Implemented · Harvest and farmyard repairs

- [x] Update all five yields and keep already-harvested balances through migration.
- [x] Warn before shorting a scheduled meal and retain partial transfers and sales.
- [x] Show three daily market notices with saved flags and defer them during shared meals.
- [x] Add the hammer kit, shop supplies, independent repair timers, and damaged and repaired artwork.
- [x] Verify Day 4 readiness and the first-week balance scenario.

## Implemented · Uncle Ben and Lucky

- [x] Add Uncle Ben’s original artwork, town route, interaction menu and shop counter.
- [x] Verify the existing repair system and doghouse readiness.
- [x] Add the Day 4 rescue, interactive care and one-time adoption.
- [x] Add Lucky’s daily care, following, pathfinding, naps and persistent states.

## Chapter 1 story milestone

- [x] A. Audit the current story, gameplay, saves and economy.
- [x] B. Define dated story events, dialogue and tracked objectives.
- [x] C. Connect the move-in story, planting, Uncle Ben and first business goals.
- [x] D. Connect Lucky’s existing rescue, harvest goals and the Day 6 rent reminder.
- [x] E. Add Mr. Oliver, one-time rent collection, celebration and a saved chapter report.
- [x] F. Add contextual couple interactions, coordinated poses and shared-seat recovery.
- [x] G. Verify the accelerated seven-day chapter, old-save migration, Day 7 deduction and late-payment recovery.
- [ ] Finish a continuous Normal-speed browser playthrough and verify controls on physical touch devices.

## Planned

- [ ] Playtest the narrow first-week spending buffer across different play styles.
- [ ] Move remaining object actions into a generalized contextual registry.
- [ ] Add hand-illustrated merchant and Lucky animation frames.
- [ ] Add fuller seed shed storage and illustrated player animation.
- [ ] Design and open the town in Chapter 2.

Reference [world design](docs/WORLD_DESIGN.md), [art direction](docs/ART_DIRECTION.md), [game mechanics](docs/GAME_MECHANICS.md), [asset register](docs/ASSET_REGISTER.md) and [Chapter 1 story](docs/STORY_CHAPTER_01.md).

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
- [x] Advance time at 2.4 game minutes per second and display period icons and lighting.
- [x] Support independent sleep, automatic midnight, dawn cards and exactly-once overnight processing.

## Household routine milestone

- [x] A. Shared clock modes, daily thresholds, clothing changes, and skip counters.
- [x] B. Handwash and carry outfits, hang and dry them, then store them in the wardrobe.
- [x] C. Transfer household stock between general storage, basket and refrigerator.
- [x] D. Reserve recipes once and support manual, automatic and assisted preparation.
- [x] E. Resolve required shared meals through the existing world routes.
- [x] F. Add meal dishes to the original wash stages and preserve the backlog.
- [x] G. Verify saves, bedtime holds, routine rollover and the existing world controls.

## Planned

- [ ] Add rent payment and the Chapter 1 ending when commerce is ready.
- [ ] Move remaining object actions into a generalized contextual registry.
- [ ] Draw and schedule the evening merchant cart, then add trade.
- [ ] Introduce Lucky and implement adoption and routines.
- [ ] Add fuller seed shed storage and illustrated player animation.
- [ ] Design and open the town in Chapter 2.

Reference [world design](docs/WORLD_DESIGN.md), [art direction](docs/ART_DIRECTION.md), [game mechanics](docs/GAME_MECHANICS.md), [asset register](docs/ASSET_REGISTER.md) and [Chapter 1 story](docs/STORY_CHAPTER_01.md).

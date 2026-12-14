# Development tasks

## Master visual integration

- [x] Phase 5.1. Import and validate the four supplied artwork packs and generate the shared catalog.
- [x] Phase 5.2. Connect Juju, Thihan and Lucky artwork to the existing renderer, activity states and world anchors.
- [x] Phase 5.3. Tune the live gait and action timing, integrate bag-free idle, and review animation coverage in the house, farmyard and village.
- [x] Phase 5.4. Integrate the Myanmar kitchen, shared ingredients, stored portions, and low-table dining.
- [x] Phase 5.4.3–5.4.5. Integrate traditional bathing, bathroom cleaning, tea and settee activities, indoor Lucky, and sleep presentation.
- [x] Phase 5.5.1–5.5.2. Integrate crop sprites, workshop orders and Main Storage production batches.
- [x] Phase 5.5.3. Integrate workshop livestock, penned chicken activities, feeding, egg storage and coop cleaning.
- [ ] Later passes. Place furniture and environment artwork, integrate production and farm sprites, and implement the remaining approved gameplay roadmap.

## V2 Phase 1

- [x] Migrate the story to an owned home and open-ended play.
- [x] Add explicit world phases, afternoon-only trading and optional bedtime.
- [x] Restore optional breakfast, lunch and dinner with individual or shared eating.
- [x] Open the existing road and prepare the town approach.
- [x] Retain legacy cultivation, household progress and adopted Lucky.
## V2 Phase 2 · Quick Housekeeping

- [x] Add configurable timed assignments for either character, with progress, switching and resume.
- [x] Keep interactive dishwashing and handwashing available through Manual Clean.
- [x] Persist real plate, outfit and cleaning state, and show one reminder after two skipped days.
- [x] Keep cooking, travel, trading and Night sleep available with chores still waiting.

The sections below record historical development. V2 requirements and current status are defined in the roadmap.


## Implemented · V2.5 living village

- [x] Expand Village Road while preserving the gate and old save coordinates.
- [x] Pack supplied architecture, scenery, residents, wildlife and horizon artwork.
- [x] Add landmarks, stable residents, lightweight animal routines and phase lighting.
- [x] Verify village navigation, camera gestures, responsive layouts and save compatibility.

## Implemented · V2.5 farm layout and editing

- [x] Audit property access and move the two village residences across the gate.
- [x] Consolidate trading at the farm and rename Village Road.
- [x] Add temporary placement, collision and route validation, pending delivery installation and save migration.
- [x] Verify free movement, mouse and touch controls, and independent production state.

## Implemented · V2.4 upgrades

- [x] A. Add the global Upgrade Center, saved progress, transactional costs and two active slots.
- [x] B. Apply character energy and efficiency, tool capacity and clearing, and storage upgrades.
- [x] C. Connect fishing odds, machine batches, coop and egg upgrades, and parallel cooking.

## Implemented · V2.2 and V2.3 production and catalog

- [x] A. Paddy cultivation, Rice Mill and reusable machine batches.
- [x] B. Purchased coop and chickens, paid feed and persistent eggs.
- [x] C. Peanut, chickpea and sesame crops with the Bean and Oil Machine.
- [x] D. Paid Rice Flour Grinder and Noodle Press, connected fish and storage.
- [x] E. Illustrated Myanmar kitchen, Quick Start, drag or tap preparation and Mohinga.
- [x] F. Economy simulation, legacy ownership regression and browser checks.
- [x] Uncle Ben’s visual catalog, new prices and prerequisite-aware goals.
- [ ] Real-session economy playtesting and later wholesale or restaurant designs.

## Implemented · V2.1 Lucky art integration

- [x] Archive the three supplied PNG sheets and pack transparent, anchored pet and prop sprites.
- [x] Use the pet atlases in the farmyard, rescue, accessories and responsive profile.
- [x] Use a single contextual action to start an eligible doghouse repair.

## Implemented · V2.1 Lucky rescue and friendship

- [x] Start the one-time rescue the morning after the saved balance milestone.
- [x] Add animated and skippable rescue, care and adoption scenes.
- [x] Add timed care, five hearts, pose rewards and saved cooldowns.
- [x] Show the doghouse repair timer and Lucky sleeping inside the completed shelter.

## Implemented · V2.1 economy and equipment

- [x] Configure the seven equipment prices and keep the live crop economy.
- [x] Add optional savings goals, bulk merchant sales and a Day 1 Machine Shop catalog.
- [x] Save paid Rice Mill orders and install a single mill the following morning.
- [x] Preserve current wallets, older orders, and Lucky’s 1,000-coin rescue milestone.
- [ ] Playtest the first Rice Mill over complete sessions. Implement paddy and processing in a later milestone.

## Implemented · Gameplay timing and progress

- [x] Apply the revised quick chore and crop durations with compatible save migration.
- [x] Show in-world activity and crop progress, completion checks and remaining time.
- [x] Add a ten-use can, a low-water meter and a timed pond refill.

## Implemented · Expanded farm and dynamic terrain

- [x] Expand the farmyard to 46 × 38 with three buildable fields, curved paths and future construction reserves.
- [x] Clear five ground-cover types with persistent tool, energy and material rules.
- [x] Create and remove empty plots in Build Mode. Keep the till, plant, water, grow and harvest sequence.
- [x] Show seed stock and the independent eight-slot capacity for each initial crop.
- [x] Migrate cultivated fixed plots into version 21 and retain the original save for export.

## Implemented · Gifts and relationships

- [x] Add the proximity interaction, gift picker and explicit confirmation.
- [x] Persist a single daily reward per recipient and verify inventory, happiness, and relationship points across reload.

## Implemented · Daily plant gathering

- [x] Register all existing resource-producing plants and reachable fallen pickup points.
- [x] Save daily resource stages and gather a complete yield into the shared basket.
- [x] Show attached, fallen and expired visuals, contextual collection and illustrated inventory slots.
- [x] Test seven mornings, compatible saves, capacity, navigation and repeat pickup.

## Implemented in Chapter 1

- [x] Connect the house, farmyard and merchant road with character-specific travel.
- [x] Keep the existing house and migrate cultivated legacy plots into dynamic farmland.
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
- [x] Support independent naps, shared sleep, dawn cards and exactly-once overnight processing.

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

## Update 03 · Contextual actions

- [x] Replace generic activity markers with tools and activity icons driven by the current object state.
- [x] Share action checks, navigation and tool selection across markers, artwork and E.
- [x] Add an optional Tools tray and contextual seed selection.
- [x] Verify the indoor and outdoor flows against the sleep, plate and save regressions.

## Updates 04 and 05 · Farm and pond

- [x] Enforce shared and character-specific abilities in contextual actions and domain logic.
- [x] Grow crops in active seconds with one watering, and persist harvested goods through storage and cooking.
- [x] Verify repeatable casts, reeling, physical catches, exact fish sales and old saves.

## Bathroom, bedtime and physical harvest

- [x] Test reachable private bathroom activities and independent needs.
- [x] Test shared toothbrushing, dinner attendance, manual sleep and uninterrupted late-night play.
- [x] Test harvesting into hands, basket travel, storage transfers and exact cooking quantities.

## Planned

- [ ] Playtest the narrow first-week spending buffer across different play styles.
- [ ] Add hand-illustrated merchant animation frames.
- [ ] Add fuller seed shed storage and illustrated player animation.
- [ ] Design and open the town in Chapter 2.

Reference [world design](docs/WORLD_DESIGN.md), [art direction](docs/ART_DIRECTION.md), [game mechanics](docs/GAME_MECHANICS.md), [asset register](docs/ASSET_REGISTER.md) and [Chapter 1 story](docs/STORY_CHAPTER_01.md).

## Phases 11–13 · Housekeeping, meals and plate roles

- [x] Generate four default morning chores on existing objects. Preserve dirt, unfinished work and a fixed wardrobe across rollover.
- [x] Cook a timed, persistent batch and bring it to the table for shared lunch or dinner.
- [x] Enforce Juju’s plate permissions and recover plates from Thihan’s hands on older saves.
- [x] Test seven mornings, fourteen shared meals and the four reusable plates across save/load.

## Phases 14–16 · Physical items, equipment and storage

- [x] Place and retrieve fish, produce, portable supplies and the shared basket using valid world positions.
- [x] Give items to an available partner and use the exact gifted ingredient in an autonomous recipe.
- [x] Separate basket ownership and contents from equipped tools and the carry pose.
- [x] Use illustrated Main storage and refrigerator slots with physical retrieval and deposits.
- [x] Test capacity, item conservation, overnight saves, legacy migration and the browser workflows.

## Myanmar countryside art

- [x] Expand the farmhouse yard and village lane, preserve their entrances, and route around new buildings and trees.
- [x] Add ten accessible farm beds while keeping prior crops at their saved IDs.
- [x] Implement the raised house, pond, vegetation atlas, four room treatments and matching HUD palette.

## Phases 17–20 · Living Together

- [x] Authorize companion housekeeping, cooking and dishwashing with persistent progress.
- [x] Expand Lucky’s autonomous garden behavior, care menu and feeding choices.
- [x] Replace automatic midnight rollover with shared bedtime, late dinner and living-room relaxation.
- [x] Exercise the three new systems in the browser and run a 30-night household regression. See [TEST_REPORT.md](TEST_REPORT.md).

## V2.5 · Camera and inventory

- [x] Separate two-finger pan and pinch while keeping distant scenery fixed.
- [x] Route collections into independent shoulder bags and link existing storage access points.
- [x] Integrate capacity upgrades, food filtering, legacy migration and connected recipe inputs.

## V2.6.1 · Farm scenery and shoulder bags

- [x] Draw the panorama in the farm’s world canvas and keep Village Road on green terrain.
- [x] Preserve inventory through legacy migration and retire harvest basket equipment, actions and visuals.
- [x] Add a directional shoulder-bag overlay for both characters.

## V2.6.2 · Village world scenery and camera gestures

- [x] Integrate the supplied Village panorama into the shared camera transform.
- [x] Use ordinary scrolling for pan and explicit gestures for zoom.
- [x] Preserve touch taps, camera limits and native panel scrolling.

## Phase 5.6.1A · Engine foundation

- [x] Validate large-grid routes, dense depth ordering and conservative viewport culling.
- [x] Preserve essential gait under reduced motion and bound resident route retries.
- [x] Exercise the existing village, camera gestures, day transitions and save compatibility.

## Phase 5.6.1B · Village expansion

- [x] Connect three districts in one Village Road scene while preserving older coordinates and the Farmyard gate.
- [x] Validate connected ground, landmark routes, pond collision and the expanded camera bounds.

## Phase 5.6.2 · Final village asset validation

- [x] Audit all nine approved packs and publish the per-file validation inventory.
- [x] Stage validated sprites through the existing asset registry and provide a developer preview.
- [x] Keep the existing village playable and verify texture paths and save compatibility.

## Phase 5.6.2A · Asset Repair V3

- [x] Inspect all 17 repair candidates and register only the validated replacements.
- [x] Publish side-by-side comparisons and preserve the approved layout reference.
- [x] Review the [repair validation report](docs/PHASE_5_6_2A_ASSET_VALIDATION.md) and approve Phase 5.6.3.


## Phase 5.6.3 · Master village reconstruction

- [x] Rebuild the broad village around the school, market, pond, My Home, residential lanes, monastery and river.
- [x] Connect both bridges, dock and stairs to the existing navigation and align paths with the world camera.
- [x] Validate portal destinations, legacy saves, registered texture loading and the vegetable market preview.
- [x] Review the playable layout and approve Phase 5.6.4.


## Phase 5.6.4 · Detailed environment and village decoration

- [x] Dress all three residential clusters, market, school, monastery, My Home, fields and riverbank with approved assets.
- [x] Verify solid footprints, house doors, gathering areas, bridge crossings, and fishing access.
- [x] Capture the district views and compare scene size, texture memory, and frame timing with Phase 5.6.3.
- [x] Review the decorated village and approve Phase 5.6.5.


## Phase 5.6.5 · Navigation, camera and player movement

- [x] Audit the continuous navigation surface, entrances, crossings, fishing and saved positions.
- [x] Refine ground taps, route movement, camera gestures, overview and prop occlusion.
- [x] Compare playable Chrome timing, route performance and texture retention.
- [x] Review movement and camera changes and approve NPC integration.


## Phase 5.6.6 · Village NPC integration

- [x] Place all 18 NPC_V2 residents with approved sprites, ground anchors and reachable dialogue.
- [x] Connect the workshop, tea shop and market interactions and verify saved transactions.
- [x] Capture the roster and district views and measure normal and overview texture usage.
- [x] Proceed with Phase 5.6.7 as requested.

## Phase 5.6.7 · Animals, wildlife and living village

- [x] Audit the approved animal pack and place all 20 sprites across the existing habitats.
- [x] Add reachable village pet panels, daily rewards and atomic feeding with saved friendship.
- [x] Verify habitat safety, save compatibility, texture loading and desktop and emulated touch input.
- [x] Proceed with Phase 5.6.8 as requested.

## Phase 5.6.8 · Village economy, shops, trading and orders

- [x] Audit existing prices, catalog items, production, delivery, inventory and the shared wallet.
- [x] Connect village shops to atomic buying, selling and restocking.
- [x] Add saved daily requests, a rotating morning visitor and the city savings milestone.
- [x] Document the trade balance and approved-art signage preview.
- [x] Proceed with Phase 5.6.9 as requested.

## Phase 5.6.9 · Dynamic lighting, atmosphere and environmental life

- [x] Audit clock, references, emitters, canvas layers and quarantined art.
- [x] Add interpolated world lighting, clipped water accents, room lamp pools and contact shadows.
- [x] Capture the playable scenes, measure desktop timing, and verify iPad emulation.
- [x] Add a save-independent developer preview and full-day recording.
- [x] Proceed with the requested Phase 5.6.9A revision.

## Phase 5.6.9A · Night lighting and warm village atmosphere

- [x] Audit residential openings and lanterns. Add localized warm light, cool directional moonlight and clipped water reflections.
- [x] Add previous, soft and cinematic modes to the developer preview.
- [x] Capture playable views and a gameplay recording. Verify desktop and emulated iPad input.
- [ ] Review the revised lighting before final visual polish.

## Phase 5.7.0A · World Studio

- [x] Reuse approved map data, the actual world renderer, camera and navigation.
- [x] Add object, character placement, terrain, lighting and collision controls.
- [x] Add draft storage, isolated gameplay preview, local publishing and version restore.
- [x] Validate old saves and critical routes and document how to run the editor.
- [ ] Review World Studio and approve the next phase.

## Phase 5.7.0B · Village rendering prototype

- [x] Integrate scoped contact shadows, wind, terrain detail and foreground softening through the shared renderer.
- [x] Add World Studio visual settings with undo, draft storage and playable preview.
- [x] Verify the prototype at matched camera positions, review rendering cost and run regressions.
- [ ] Review the isolated prototype and approve enabling Enhanced for normal gameplay.

## Phase 5.7.0B.1 · Global World Studio

- [x] Enable Enhanced for compatible outdoor scenes and retain Original and Lightweight.
- [x] Add area-specific editing, validation, backups, drafts and playable previews for existing areas.
- [x] Replace oversized Village Road panorama framing and integrate the background manager.
- [x] Verify the Padauk source and preserve its gameplay states.
- [ ] Review the changes and approve any further phase.

## Phase 5.7.0C · Living water and bridges

- [x] Audit and verify the existing water and navigation pipeline.
- [x] Add curved currents, calm ponds, water lighting controls and bridge railing layers.
- [x] Validate actual crossings, fishing, isolated draft settings and tablet emulation.
- [ ] Approve the visual pass before Phase 5.7.0D.

## Phase 5.7.0D · Player movement and animation

- [x] Tune indoor walking and outdoor jogging with a six-pose rear walking fallback.
- [x] Add shared and per-character presets to World Studio and Play Draft.
- [ ] Review the movement pass and rear-angle artwork requirements.

## Phase 5.7.0E.1 · Living NPC audit

- [x] Audit 18 registered resident cutouts, animation sources and current runtime.
- [x] Deliver contact sheet, reference ZIP, animation counts and schedule/editor plans.
- [x] Run the existing 262-test suite with both browser regressions enabled.
- [ ] Review the audit and supply approved artwork before the implementation phase.

## Phase 5.7.0E.2 · Living NPC foundation

- [x] Implement shared resident movement and scheduled routing behind complete artwork validation.
- [x] Add the World Studio NPC Inspector panel, PNG workflow and Play Draft.
- [x] Verify the stationary Ko Phone draft in an isolated profile and document the 24-cel order.
- [x] Review and approve the Ko Phone pilot.

## Phase 5.7.0E · Living NPC System closure

- [x] Verify the 13 approved animation sets and routines in the Village Road draft.
- [x] Preserve all 18 standing assets and resident interactions, and archive the five rejected sets.
- [x] Validate the draft against the repository map and stage approved PNGs in World Studio.
- [ ] Owner review and manual publication through World Studio.

Deferred animation sets remain open for future artwork work. They are Daw Khin, Daw Than, Ko Naing, Phoe Pyae, and U Hla. Phase 5.7.0F · Living Animal System is next.

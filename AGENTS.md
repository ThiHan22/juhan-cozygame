# Working on Sweet Home

- Run the project through a local static server and test the normal controls in a browser. The build uses classic deferred scripts and local assets so a direct file launch can still play offline.
- Keep world collision and pathfinding in `src/systems/world.js`. Use the same navigation routines in all three scenes. Keep map footprints, projection, portals and arrivals in `src/systems/scenes.js`.
- Keep crop rules in `src/systems/farm.js`, outdoor progress and lighting in `src/systems/outdoors.js`, and save validation in `src/systems/save.js`. Extended saves should continue to load the current format or migrate it.
- Keep input and scene coordination in `src/main.js`. Keep the shared daily checklist in `src/ui/daily.js`, detailed sink flow in `src/scenes/dishes.js`, and crop descriptions in `src/systems/farm.js`.
- On mobile and tablet, tap ground to walk, tap object artwork or markers to interact, and tap avatars or portraits to switch. Keep art hit tests in `src/ui/world-targets.js` and camera gesture detection in `src/ui/viewport.js`. Preserve keyboard controls, keep touch HUD and overlay events separate from canvas input, and check portrait and landscape. The touch layout has no virtual joystick.
- Keep the house and shared canvas helpers in `src/scenes/world-art.js`. Keep outdoor-specific artwork in `src/scenes/outdoor-art.js`. Set collision footprints in the map data, and use `src/scenes/depth.js` for draw order. Keep long decorative fence sections separate in the renderer so actors can pass in front of one section and behind another. Keep character emotion state independent of movement.
- Preserve the supplied character sheet in `references/`. Put derived runtime artwork in `assets/`.
- When changing a chore or farm action, verify its tool requirements, daily checklist, visual state, and reload behavior. For interaction changes, check keyboard and pointer paths, including routes around furniture, scene exits, and switching with characters in different areas. Test version 1 saves when changing familiar locations or crop slots.

See [world design](docs/WORLD_DESIGN.md), [art direction](docs/ART_DIRECTION.md), [game mechanics](docs/GAME_MECHANICS.md), [asset register](docs/ASSET_REGISTER.md) and [Chapter 1 story](docs/STORY_CHAPTER_01.md). Update [ROADMAP.md](ROADMAP.md) and [TASKS.md](TASKS.md) when implementation status changes.

Keep energy costs and recovery math in `src/systems/energy.js` and the portrait meters in `src/ui/character-hud.js`. Test independent rest, pause, and in-progress recovery saves when changing activity timing. See [the time and energy rules](docs/TIME_AND_ENERGY.md), [save rules](docs/SAVE_SYSTEM.md), and [changelog](CHANGELOG.md).

Keep the Day 1 work catalog and rubbish tracking in `src/systems/housekeeping.js`, pond outcomes in `src/systems/fishing.js`, and crop illustration in `src/scenes/crop-art.js`. Test the rack and fishing resolution as single-save state changes. Read [housekeeping](docs/HOUSEKEEPING_SYSTEM.md), [mini-games](docs/MINIGAMES.md) and [farming](docs/FARMING_SYSTEM.md) before changing them.

- Keep the official Sweet Home identity, title entry and reusable settings in `src/ui/entry.js` and `sweet-home.css`. Keep temporary cover art in `src/scenes/cover.js`, preferences in `src/systems/options.js`, and tutorial rules in `src/systems/onboarding.js`. Preserve original character art and stable save IDs.
- Use the one speed-configurable shared clock in `src/systems/time.js`. Keep 30-second recovery and nighttime sleeping separate. Commit the overnight timestamp only once with the resulting crop, character and task state. Keep clock units separate from real-time activity timers.
- Reuse the versioned slot repository in `src/systems/save.js`. Test migration, backups and replacement confirmation when changing storage. See [entry flow](docs/MAIN_MENU.md), [settings](docs/SETTINGS_SYSTEM.md), [daily progression](docs/DAILY_PROGRESSION.md) and [save behavior](docs/SAVE_SYSTEM.md).

- Keep schedule crossings and obligations in `routine.js`, clothing and drying in `laundry.js`, and transfers and recipe reservations in `kitchen.js`. Use the existing pathfinder for daily activity routes. Block overnight through the routine gate and never advance the clock by applying an action cost.
- Test the previous save formats with ongoing work. Test the dish rack, household ledger, meals, clothing generation and overnight mutations as single-save transactions. Document household requirements in [daily routines](docs/DAILY_ROUTINE_SYSTEM.md).

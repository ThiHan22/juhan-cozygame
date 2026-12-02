# Save system

The game uses localStorage under the existing `juju-thithi-home-garden-v1` key. Saves belong to the browser and exact launch address. Version 4 keeps earlier progress and adds persistent housekeeping, six dishes, five crops and fishing.

## Persisted data

- The clock, checklist day, money, crops, seeds, harvests, water, outdoor resources and repairs.
- The active character and each character's position, scene, facing, energy, tool selections, carried items and timed house chore.
- Each character's rest station ID and remaining recovery seconds, including a completed rest if the character is still seated or lying down.
- Completed chores, each rubbish item’s owner or disposed state, stable dish IDs and scrub progress, active dish, crop progress and inventory placement.
- Fishing rod discovery, fish counts, and the current cast owner, phase, timer and pending result.

Rest uses the energy and time remaining in the save. Saved rest never advances based on how long the game was closed. Timed house work also restores its remaining time. A walking route, open overlay and transient notices are recreated through normal play.

Version 1 saves keep their first six crop slots and migrate old garden positions to a walkable location. Version 2 saves retain the existing positions and environment data. Version 3 rest and chore timers remain readable. Older crop growth and moisture are scaled into the new units. The original three dish slots migrate by ID, and completed legacy sinks remain complete. An older ongoing sit or nap starts the new recovery duration with the saved energy. Invalid energy is bounded or uses the default, and invalid or conflicting rest reservations are cleared. Missing or unreadable saves fall back to a fresh game.

Autosave runs during play and after meaningful state changes. Leaving the page saves again when browser storage is available. Pause shows if the save was written successfully.

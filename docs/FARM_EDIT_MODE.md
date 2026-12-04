# V2.5 Farm Edit Mode

Choose **Edit Farm** on the farmyard HUD. The placement grid and outlines appear only while editing. Pick an outlined object or use the object list to select one hidden behind scenery. Drag it with a mouse or use tap-to-select and tap-to-place. Pan from empty ground and zoom with the usual camera controls. On desktop, hold Alt while dragging from an object to pan. A locked selection identifies fixed property such as the house, pond, storage and gate.

A translucent preview snaps to half-tile increments. Green indicates a valid footprint. Red explains what needs to clear. Confirm saves the position, Cancel discards the preview, and Undo tries to restore the last moved position during the session. Leaving the farm or switching scenes closes the editor. Relocation is free.

## Movable property and validation

Move existing trees, shrubs, porch pots, Lucky’s doghouse, and installed production and livestock equipment. Fixed-sprite art keeps its drawn orientation. The house, indoor objects, pond, storage, gates, trading area, roads and cultivated soil have fixed positions. Open meadow remains available for decorations. Unused machine pads and an adjacent future barn site are reserved.

Placement checks the full footprint, including the Chicken Coop yard, against boundaries, protected routes, entrances, water, objects, cultivated or uncleared tiles, characters, and dropped items. The route check uses the same isometric pathfinder as normal movement. It checks access from the porch to the important farm interactions and animal entrances. Repositioning updates the same collision and depth records. Foreground scenery fades while it obstructs the active character at gameplay depth.

## Paid deliveries

Order equipment from Uncle Ben during his afternoon visit to the farm pullout. Paid machines and coops arrive the following morning. Choose a delivery in Edit Farm, inspect its suggested workyard or stock meadow position, then choose a valid spot and select **Install**. A paid delivery remains available until the player places it. Chickens arrive individually at an already installed coop.

Save version 28 persists coordinates under the existing object IDs, along with pending deliveries. Object classifications come from the map catalog. Moving a building never creates another receipt or changes its batches, timers, products or upgrade levels. Tree resource phases and Lucky’s pet state remain tied to their existing IDs. Legacy saves keep installed buildings and use the new farm defaults for unchanged objects. Invalid saved overrides fall back to the canonical position.

See [the farm layout](FARM_LAYOUT.md), [world navigation](WORLD_DESIGN.md) and [the save system](SAVE_SYSTEM.md).

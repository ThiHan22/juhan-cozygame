# Dynamic farming

New games start with wild ground. Choose **Build farmland**, then select a highlighted clear tile to till it. An obstructed tile offers its clearing action first. Select the prepared soil, open the seed chooser, plant an offered seed and use the watering action. Growth begins after watering. The green bar tracks that tile’s progress and selecting it shows its remaining seconds. Return when the crop shows its harvest action and pick it with free hands. The can holds ten uses and a pond refill takes three active seconds.

Both Juju and Thihan can till, plant, water and harvest. The seed chooser shows the crop, seed quantity and active planting count. Potato, carrot, tomato, cucumber and chilli each have eight active slots. Every planted crop occupies its slot until harvested, including one awaiting water and one ready to pick. The five crops can occupy 40 tiles at once. Capacity limits are configured in `src/systems/farm-terrain.js`.

Harvested soil stays prepared for reuse. Select an empty prepared tile while building and confirm **Remove plot** to return it to grass. A crop with any amount of growth keeps its tile. The grid closes when leaving the scene and ordinary farming uses plot markers. See [terrain](TERRAIN_SYSTEM.md), [farming](FARMING_SYSTEM.md) and [save format](SAVE_SYSTEM.md).

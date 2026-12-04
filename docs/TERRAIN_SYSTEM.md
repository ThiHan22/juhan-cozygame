# Farm terrain

The field mask in `src/systems/scenes.js` defines farmable regions. `FarmTerrain` generates 1.5 × 1.5 world-unit cells with the stable ID `field-column-row`. It excludes existing fixtures and a safety margin around paths before assigning terrain. The mask yields 90 viable cells. Deterministic ground cover gives 34 cells an initial clearing action.

| State | Source | Appearance |
| --- | --- | --- |
| Wild | No saved changes and no obstruction | Meadow grass |
| Obstructed | Ground cover assigned and uncleared | Weeds, tall grass, branch, stone or stump |
| Cleared | Clearance persisted, no soil record | Short grass with bare scuffs |
| Prepared or harvested | Tilled record with an empty crop field | Furrows, with root marks after harvest |
| Planted, watered or growing | Crop and saved moisture/growth | Seeds or crop art with dry or darkened soil |
| Ready | Crop reached its configured duration | Ripe crop art and a harvest marker |

Collision uses the same object footprint as the clearance marker and opens after a successful clear. Build Mode shades eligible ground, existing plots and obstructions. A mouse hover over protected ground shows an invalid outline. Tap or click on protected ground gives feedback.

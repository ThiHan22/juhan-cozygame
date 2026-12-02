# Interactive object register

| Location | Objects | Action and persisted state |
| --- | --- | --- |
| House rooms | Dust, stains, paper, bottle, wrappers, table, bed, pillows, books | Complete the matching chore. Each object has a stable ID and saved state. |
| Kitchen | Trash bin | Dispose of rubbish carried by the active character. Each item remains disposed. |
| Kitchen and laundry | Sink, stove, wash tub, folding table | Wash dishes, cook, wash clothing and fold it. Six dish IDs, scrub progress and the laundry basket persist. |
| Living room, kitchen and bedroom | Daybed, dining stool, bed | Rest, sit or nap. The save records furniture, remaining time and character energy. The bed also has a make-bed chore. |
| House and farmyard | Laundry chest and harvest basket | Store or take carried items. Item placement and ownership persist. |
| House, farmyard, merchant road | Porch, house door and property gates | Change the active character's scene. Each character's location persists separately. |
| Farmyard | Eight plots | Tend five vegetables. Soil, watering, growth and harvest persist. |
| Farmyard | Pond, saved visit ID `refill` | Click the water or marker, or press E from shore. The two actions are Collect Water and Go Fishing. The shore stays walkable and the pond stays solid. Catches and active casts persist. |
| Farmyard | Storage shed at the seed-shed marker | Thihan can take the free old fishing rod on Day 1. The rod persists in the outdoor hotbar and basket. The shed also restocks discovered seeds. |
| Farmyard | Weed patches, branches, loose stones, fence and doghouse | Clear, collect or repair. Debris, materials, repairs and story gates persist. |
| Merchant road | Cart bay and town sign | Inspect the merchant stop or Chapter 2 gate. Visits persist. |

See [the asset register](ASSET_REGISTER.md) for artwork and visual states, and [interaction dispatch](INTERACTION_SYSTEM.md) for system ownership.

| Object | Household action |
| --- | --- |
| Wash tub | Open the fullscreen handwashing basin. Take the damp batch from the washed basket. |
| Farmyard clothesline | Hang damp outfits and collect dry ones. |
| Wardrobe | Store dry outfits. |
| Refrigerator | Transfer ingredients and prepared portions. |
| House chest and storage shed | Open shared general supplies. |
| Stove | Start a recipe, take over an existing plan, or help the cook. |
| Dining table | Start optional breakfast or pick up used dishes. |
| Roadside cart | Available from 5 PM until 8 PM. |

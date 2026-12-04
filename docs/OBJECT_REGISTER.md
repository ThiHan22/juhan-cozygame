# Interactive object register

| Location | Objects | Action and persisted state |
| --- | --- | --- |
| House rooms | Dust, stains, paper, bottle, wrappers, table, bed, pillows, books | Complete the matching chore. Each object has a stable ID and saved state. |
| Kitchen | Trash bin | Dispose of rubbish carried by the active character. Each item remains disposed. |
| Kitchen and laundry | Sink, stove, wash tub, folding table | Wash dishes, cook, wash clothing and fold it. Four plate IDs, their wash stages and locations, and the laundry basket persist. |
| Living room, kitchen and bedroom | Daybed, dining chair, bed | Rest, sit or nap. The save records furniture, remaining time and character energy. The bed also has a make-bed chore. |
| House and farmyard | Main storage chest, garden shelf and shared harvest basket | Store and take individual items. The basket, loose produce and fish can be placed on the ground and picked up. |
| House, farmyard, merchant road | Porch, house door and property gates | Change the active character's scene. Each character's location persists separately. |
| Farmyard and merchant road | 22 mango, banana, coconut, padauk, bamboo and hibiscus plants | Collect the visible yield or pick up the following morning’s fallen pile. Each plant retains its map ID, resource state and harvest and expiration days. |
| Farmyard | Eight starter plots with expansion space | Tend five vegetables. Soil, watering, growth and harvest persist. |
| Farmyard | Pond, saved visit ID `refill` | Click the water or marker, or press E from shore. The two actions are Collect Water and Go Fishing. The shore and deck approach stay walkable. The pond surface stays solid. Catches and active casts persist. |
| Farmyard | Storage shed at the seed-shed marker | Thihan can take the free old fishing rod on Day 1. The rod persists in the outdoor Tools picker and basket. The shed also restocks discovered seeds. |
| Farmyard | Weed patches, branches and loose stones | Clear weeds or collect wood and stone. Debris and resources persist. |
| Farmyard | Damaged fence, storage shed and doghouse | Inspect requirements and start timed repairs with a shared hammer. The doghouse can be repaired once its yard prerequisites are cleared. |
| Farmyard | Lucky and his food and water bowls | Rescue and adopt after the 1,000-coin balance schedules Lucky for the next morning. Afterward, open care or follow commands from Lucky’s marker. His safe resting spot moves from the porch to the repaired doghouse. |
| Merchant road | Cart bay and town sign | Talk to Uncle Ben or use the cart to buy or sell. The town sign marks the road approach. Visits persist. |

See [the asset register](ASSET_REGISTER.md) for artwork and visual states, and [interaction dispatch](INTERACTION_SYSTEM.md) for system ownership.

| Object | Household action |
| --- | --- |
| Wash tub | Open the fullscreen handwashing basin. Take the damp batch from the washed basket. |
| Farmyard clothesline | Hang damp outfits and collect dry ones. |
| Wardrobe | Store dry outfits. |
| Refrigerator | Store an item held by either character, or take one stored ingredient, fish or portion. |
| House chest and storage shed | Open shared general supplies. |
| Stove | Start a recipe, take over an existing plan, or help the cook. |
| Dining table | Serve meals on two clean plates or collect used plates. |
| Drying rack and plate cupboard | Collect washed plates from the rack and carry them to storage under the sink. |
| Roadside cart | Trades during Afternoon from Day 1. |

# Game design

## Play loop

Juju's starting route leads through chores in the house. Thihan's tools suit the garden. Both characters use the same movement and can help in either space. Each remembers their current scene, position, energy, carried basket and equipment for each area. Switching stops the previous walk, lets an action already underway finish, and updates the active portrait and ground ring. When the characters are in different areas, the scene fades briefly. The porch connects the house and farmyard. The farmyard gate connects to the merchant road.

Today’s tasks combines house chores and garden milestones. A row equips the appropriate tool and routes the active character to the work, including through the gate. Selecting a world marker uses the currently equipped tool.

## House

Living room, bedroom, kitchen and laundry area share an isometric floor plan. Furniture and other characters block movement. Interaction markers move the character to a reachable spot with a clear line to the target. Routes account for furniture and the other standing character. Draw order uses the objects’ footprints, with individual fence panels sorted independently and resting characters drawn on their furniture.

The Day 1 house tracks individual rubbish, dust, stains and misplaced objects. Carry rubbish by hand and empty it at the kitchen bin. Use the broom for dust, mop for stains and cloth for the table. Fixed objects change their art as work completes. The task drawer shows room and category progress. The daybed, kitchen stool and bed support independent 30-second recovery.

### Sink task view

Either character can approach the sink and open the fullscreen wash scene. Three plates, two bowls and one cup each have saved stains and washing stages. Soap, scrub, rinse and rack each dish. Racking costs two energy. Continue returns to the kitchen after all six are clean. Recovery and ongoing chores continue for the other character while the sink is open.

## Farmyard

The eight beds grow tomato, potato, carrot, cucumber and chilli. Thihan finds eight starter seeds in the weeds. Till, plant, water, then harvest the full yield after two or three watered game days. The seed shed can replenish discovered seeds. Older eggplant stock remains available.

The pond always offers **Collect Water** and **Go Fishing**. A hint points Thihan to the free rod in the storage shed on Day 1. He walks to shore before casting, and the outdoor HUD shows the wait and manual reel prompt. A cast uses five energy, rolls its outcome once and holds a bite while the player controls the other character. Caught fish go into the household basket. Older saves can collect the rod and keep their progress. See [pond fishing](docs/FISHING_SYSTEM.md).

The farmyard also has the cottage exterior, gate, removable weeds, collectible branches and stones, and repairable fencing. Clearing both weed patches and repairing the fence unlock the doghouse repair.

## Merchant road

The gate leads to a dirt road with a reserved merchant cart bay and marked town barrier. Merchant trading, Lucky adoption and town access are planned.

## Time and storage

The clock starts at 8 AM. The clock and recovery timers stop when the game is paused. Crop progress uses the unpaused simulation clock. A new day refreshes the farming checklist while Day 1 house cleaning and dishes stay complete. It preserves plots, crops, inventory and money. The clock also changes the world lighting and warms the cottage windows in the evening. Saves store outdoor cleanup, repairs, shed progress, character locations, energy, remaining recovery time, the active character, per-character equipment, chores, dish steps and scrub progress, crops, inventory, an in-progress fishing cast and time. Older saves with shared equipment are loaded into both characters’ tool sets. Saved data stays in the browser.

## Chapter 1 reference

See [world design](docs/WORLD_DESIGN.md), [art direction](docs/ART_DIRECTION.md), [game mechanics](docs/GAME_MECHANICS.md), [asset register](docs/ASSET_REGISTER.md) and [Chapter 1 story](docs/STORY_CHAPTER_01.md). Track progress in [ROADMAP.md](ROADMAP.md) and [TASKS.md](TASKS.md).

See [character activities](docs/CHARACTER_SYSTEM.md), [interaction dispatch](docs/INTERACTION_SYSTEM.md), [time and energy](docs/TIME_AND_ENERGY.md), [objects](docs/OBJECT_REGISTER.md) and [save behavior](docs/SAVE_SYSTEM.md).

See [housekeeping](docs/HOUSEKEEPING_SYSTEM.md), [mini-games](docs/MINIGAMES.md), [farming](docs/FARMING_SYSTEM.md), [inventory](docs/INVENTORY_SYSTEM.md) and [economy](docs/GAME_ECONOMY.md).

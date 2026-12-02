# Sweet Home game design

**Build a life together.** Chapter 1 — A New Beginning · Beta v0.1.0

## Entry

The animated title cover uses the couple and cottage. Play chooses a save slot and opens the four-scene story. Continue and Load enter the saved world. Settings and the pause menu share preferences. Day 1 guidance responds to actual actions. The Day 7 rent objective starts with a shared wallet of 0 kyat. Rent payment is reserved for the future story milestone.

## Play loop

Juju's starting route leads through chores in the house. Thihan's tools suit the garden. Both characters use the same movement and can help in either space. Each remembers their current scene, position, energy, carried basket and equipment for each area. Switching stops the previous walk, lets an action already underway finish, and updates the active portrait and ground ring. When the characters are in different areas, the scene fades briefly. The porch connects the house and farmyard. The farmyard gate connects to the merchant road.

Today’s tasks combines house chores and garden milestones. A row equips the appropriate tool and routes the active character to the work, including through the gate. Selecting a world marker uses the currently equipped tool.

## Touch controls

Phones and tablets use taps directly on the full-screen world in either orientation. Open ground routes the active character around obstacles and briefly shows the destination. Tappable props and entrances use the same navigation and action checks as their markers. Shared props can show a short action chooser. Tap a character or portrait to switch control. The camera supports drag and pinch, and the hotbar, day and time, and compact energy meters stay visible within safe areas. Tasks and the basket open on demand. Mini-game drags stay inside their close-ups. Desktop keyboard shortcuts still work. The touch HUD has no virtual joystick.

## House

Living room, bedroom, kitchen and laundry area share an isometric floor plan. Furniture and other characters block movement. Interaction markers move the character to a reachable spot with a clear line to the target. Routes account for furniture and the other standing character. Draw order uses the objects’ footprints, with individual fence panels sorted independently and resting characters drawn on their furniture.

The Day 1 house tracks individual rubbish, dust, stains and misplaced objects. Recurring outfits and meal dishes accumulate afterward. The wash tub, outdoor clothesline, wardrobe, refrigerator and dining table form a shared household loop. Carry rubbish by hand and empty it at the kitchen bin. Use the broom for dust, mop for stains and cloth for the table. Fixed objects change their art as work completes. The task drawer shows room and category progress. The daybed, kitchen stool and bed support independent 30-second recovery.

### Sink task view

Either character can approach the sink and open the fullscreen wash scene. Three plates, two bowls and one cup each have saved stains and washing stages. Soap, scrub, rinse and rack each dish. Racking costs two energy. Continue returns to the kitchen after all six are clean. Recovery and ongoing chores continue for the other character while the sink is open.

## Farmyard

The eight beds grow tomato, potato, carrot, cucumber and chilli. Thihan finds eight starter seeds in the weeds. Till, plant, water, then harvest the full yield after two or three watered game days. The seed shed can replenish discovered seeds. Older eggplant stock remains available.

The pond always offers **Collect Water** and **Go Fishing**. A hint points Thihan to the free rod in the storage shed on Day 1. He walks to shore before casting, and the outdoor HUD shows the wait and manual reel prompt. A cast uses five energy, rolls its outcome once and holds a bite while the player controls the other character. Caught fish go into the household basket. Older saves can collect the rod and keep their progress. See [pond fishing](docs/FISHING_SYSTEM.md).

The farmyard also has the cottage exterior, gate, removable weeds, collectible branches and stones, and repairable fencing. Clearing both weed patches and repairing the fence unlock the doghouse repair.

## Merchant road

The gate leads to a dirt road with a reserved merchant cart bay and marked town barrier. Merchant trading, Lucky adoption and town access are planned.

## Time and storage

The shared clock has Fast, Normal and Relaxed settings at 10, 20 and 30 real minutes per full day. Normal is the default. Focused manual work uses one-quarter speed and blocking interfaces pause both the clock and routine work. Day 1 starts at 8 AM. Other mornings start at 6 AM. A sun, sunrise, sunset or night icon follows the time, and the world lighting changes underneath the HUD. Either character can sleep independently. Required meals and accumulated chores can hold the clock at midnight. Once the household is ready, overnight restores energy, advances damp crops and hanging clothes, changes outfits, and refreshes the daily schedule and garden checklist. Mid-task state and completed housework carry over.

Three local slots store the full household state, including chores, crops, dishes, fishing, sleep, real-time rest, story and tutorial progress. Older saves migrate into Slot 1. Each slot supports validated local JSON backups. See [time and energy](docs/TIME_AND_ENERGY.md), [daily progression](docs/DAILY_PROGRESSION.md) and [save behavior](docs/SAVE_SYSTEM.md).

## Chapter 1 reference

See [world design](docs/WORLD_DESIGN.md), [art direction](docs/ART_DIRECTION.md), [game mechanics](docs/GAME_MECHANICS.md), [asset register](docs/ASSET_REGISTER.md) and [Chapter 1 story](docs/STORY_CHAPTER_01.md). Track progress in [ROADMAP.md](ROADMAP.md) and [TASKS.md](TASKS.md).

See [character activities](docs/CHARACTER_SYSTEM.md), [interaction dispatch](docs/INTERACTION_SYSTEM.md), [time and energy](docs/TIME_AND_ENERGY.md), [objects](docs/OBJECT_REGISTER.md) and [save behavior](docs/SAVE_SYSTEM.md).

See [housekeeping](docs/HOUSEKEEPING_SYSTEM.md), [mini-games](docs/MINIGAMES.md), [farming](docs/FARMING_SYSTEM.md), [inventory](docs/INVENTORY_SYSTEM.md) and [economy](docs/GAME_ECONOMY.md).

See [daily routine](docs/DAILY_ROUTINE_SYSTEM.md), [laundry](docs/LAUNDRY_SYSTEM.md), [cooking](docs/COOKING_SYSTEM.md), [meals](docs/MEAL_SYSTEM.md) and [food storage](docs/FOOD_STORAGE_SYSTEM.md).

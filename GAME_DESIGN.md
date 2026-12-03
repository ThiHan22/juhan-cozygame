# Sweet Home game design

**Build a life together.** Chapter 1 — A New Beginning · Beta v0.1.0

## Entry

The animated title cover uses the couple and cottage. Play chooses a save slot and opens the four-scene story. Continue and Load enter the saved world. Settings and the pause menu share preferences. Day 1 guidance responds to actual actions. A new household starts with 500 kyat in a shared wallet. The first rent payment costs 700 kyat and becomes available on Day 7.

## Play loop

Juju's starting route leads through chores in the house. Thihan's tools suit the garden. Both characters use the same movement and can help in either space. Each remembers their current scene, position, energy, carried basket and equipment for each area. Switching stops the previous walk, lets an action already underway finish, and updates the active portrait and ground ring. When the characters are in different areas, the scene fades briefly. The porch connects the house and farmyard. The farmyard gate connects to the merchant road.

Today’s tasks combines house chores and garden milestones. A row equips the appropriate tool and routes the active character to the work, including through the gate. Selecting a world marker uses the currently equipped tool.

## Touch controls

Phones and tablets use taps directly on the full-screen world in either orientation. Open ground routes the active character around obstacles and briefly shows the destination. Tappable props and entrances use the same navigation and action checks as their markers. Shared props can show a short action chooser. Tap a portrait to switch control. Select the other character in the world for their interaction menu and Play as shortcut. The camera supports drag and pinch, and the hotbar, day and time, and compact energy meters stay visible within safe areas. Tasks and the basket open on demand. Mini-game drags stay inside their close-ups. Desktop keyboard shortcuts still work. The touch HUD has no virtual joystick.

## House

The living room, bedroom, kitchen and restroom/laundry area share a 16 × 14 isometric floor plan. Materials and low dividers distinguish the spaces while leaving the central passages open. Rooms & icons offers a camera view for each space and a whole-house overview. A selected room shows its own interaction markers. Furniture and other characters block movement. Interaction markers move the character to a reachable spot with a clear line to the target. Routes account for furniture and the other standing character. Draw order uses the objects’ footprints, with individual fence panels sorted independently and resting characters drawn on their furniture.

The Day 1 house tracks individual rubbish, dust, stains and misplaced objects. Outfits accumulate over time and meals reuse the household’s four plates. The wash tub, outdoor clothesline, wardrobe, refrigerator and dining table form a shared household loop. Carry rubbish by hand and empty it at the kitchen bin. Use the broom for dust, mop for stains and cloth for the table. Fixed objects change their art as work completes. The task drawer shows room and category progress. The daybed, dining chair and bed support independent 30-second recovery.

### Sink task view

Either character can approach the sink and open the fullscreen wash scene. Four reusable plates move between the cupboard, table, hands, sink and rack. Soap, scrub, rinse and rack each dirty plate for two energy. Collect the clean plates and physically put them back in the cupboard before serving them again. Recovery and ongoing chores continue for the other character while the sink is open.

### Interior design brief

Keep the hand-drawn teak, plaster, fabric, and tiled-floor palette. Use yellow sparkles for activities, existing chest colors for storage, orange bins for trash, sky-blue markers for rest, and a pink heart for shared meals. The side guide explains each shape and color. Light the four indoor zones at 6 PM through 6 AM while the outdoor tint follows its own cycle. Keep the clothesline in the farmyard and the washing and folding stations inside. The dining table has two facing chairs and two place settings. The heart requests a meal through the household schedule and brings both characters to those chairs when two portions are available.

## Farmyard

The eight beds grow tomato, potato, carrot, cucumber and chilli. Thihan finds eight starter seeds in the weeds. Till, plant, water, then harvest the full yield after two or three watered game days. One seed produces five tomatoes, three potatoes, three carrots, four cucumbers or six chillies. A floating illustrated gain shows the result. The seed shed can replenish discovered seeds. Older eggplant stock remains available.

The pond always offers **Collect Water** and **Go Fishing**. A hint points Thihan to the free rod in the storage shed on Day 1. He walks to shore before casting, and the outdoor HUD shows the wait and manual reel prompt. A cast uses five energy, rolls its outcome once and holds a bite while the player controls the other character. Caught fish go into the household basket. Older saves can collect the rod and keep their progress. See [pond fishing](docs/FISHING_SYSTEM.md).

The farmyard has three timed repairs for the fence, storage shed and doghouse. Either character can use the shared hammer. Materials in the basket or general storage are reserved when work starts. Work continues through character switches, and the repaired state and in-progress work persist. The Day 4 doghouse objective requires both weed patches cleared and the fence repaired. On Day 4 at 3 PM the rescue waits for a safe moment, then introduces Lucky. Feeding, water and comfort build trust. Lucky can be adopted before his doghouse is ready and uses a porch spot until it is repaired. After adoption he can wander, follow either character, eat, drink, play and sleep. See [pet care](docs/PET_SYSTEM.md). See [farmyard repairs](docs/REPAIR_SYSTEM.md).

## Merchant road

The farmyard gate leads to Uncle Ben’s roadside cart. Uncle Ben and the cart travel into the bay from Day 2 and trade from 11 AM to 5 PM. The arrival, 4:30 PM reminder and departure use saved clock events. Lunch takes priority over the arrival notice. Either character can approach Uncle Ben, talk, buy seeds, groceries and supplies, or sell from shared stock. The illustrated counter displays checkout and prices. See [the shop](docs/SHOP_UI.md). Harvest and catch actions provide goods for sale. The shop pauses time. Select the wallet for the ledger and rent balance. Mr. Oliver collects the payment by the farmyard porch. After Day 7, play continues while the household saves for any outstanding rent. See [the merchant](docs/MERCHANT_SYSTEM.md), [stock and prices](docs/SHOP_INVENTORY.md) and [rent](docs/RENT_SYSTEM.md).

## Time and storage

The shared clock has Fast, Normal and Relaxed settings at 10, 20 and 30 real minutes per full day. Normal is the default. Focused manual work uses one-quarter speed and blocking interfaces pause both the clock and routine work. Day 1 starts at 8 AM. Other mornings start at 6 AM. A sun, sunrise, sunset or night icon follows the time, and the world lighting changes underneath the HUD. Either character can sleep independently. Required meals and accumulated chores gate manual sleep. Midnight starts overnight automatically. Overnight restores energy, advances damp crops and hanging clothes, changes outfits, and refreshes the daily schedule and garden checklist. Mid-task state and completed housework carry over.

Three local slots store the full household state, including chores, crops, dishes, fishing, sleep, real-time rest, story, tutorial progress, daily cart stock and the finance ledger. Older saves migrate into Slot 1. Each slot supports validated local JSON backups. See [time and energy](docs/TIME_AND_ENERGY.md), [daily progression](docs/DAILY_PROGRESSION.md) and [save behavior](docs/SAVE_SYSTEM.md).

## Chapter progression

A New Beginning connects seven daily story cards and cumulative objectives to the existing world actions. **Chapter** opens the journal. Mr. Oliver visits from Day 7, 10 AM to 8 PM. After the one-time 700-kyat payment, the 7 PM cottage celebration leads to the saved chapter report and free play. See [story events](docs/STORY_EVENT_SYSTEM.md), [chapter progression](docs/CHAPTER_PROGRESSION.md) and [rent recovery](docs/RENT_SYSTEM.md).

Select the other character or press **C** to talk, hug, hold hands and start optional shared activities. Characters approach on foot. Relaxing at the dining chairs uses individual recovery timers. See [relationship interactions](docs/RELATIONSHIP_INTERACTIONS.md).

## Chapter 1 reference

See [world design](docs/WORLD_DESIGN.md), [art direction](docs/ART_DIRECTION.md), [game mechanics](docs/GAME_MECHANICS.md), [asset register](docs/ASSET_REGISTER.md) and [Chapter 1 story](docs/STORY_CHAPTER_01.md). Track progress in [ROADMAP.md](ROADMAP.md) and [TASKS.md](TASKS.md).

See [character activities](docs/CHARACTER_SYSTEM.md), [interaction dispatch](docs/INTERACTION_SYSTEM.md), [time and energy](docs/TIME_AND_ENERGY.md), [objects](docs/OBJECT_REGISTER.md) and [save behavior](docs/SAVE_SYSTEM.md).

See [housekeeping](docs/HOUSEKEEPING_SYSTEM.md), [mini-games](docs/MINIGAMES.md), [farming](docs/FARMING_SYSTEM.md), [inventory](docs/INVENTORY_SYSTEM.md) and [economy](docs/GAME_ECONOMY.md).

See [daily routine](docs/DAILY_ROUTINE_SYSTEM.md), [laundry](docs/LAUNDRY_SYSTEM.md), [cooking](docs/COOKING_SYSTEM.md), [meals](docs/MEAL_SYSTEM.md) and [food storage](docs/FOOD_STORAGE_SYSTEM.md).

## Character artwork

The world renderer uses the original faces, hairstyles and Myanmar longyi with shared, recolorable clothing geometry. Front and rear art, procedural movement and chair or bed anchors keep the characters consistent during activities. The speech portrait shows each character’s own reaction while their activity continues. See [character design](docs/CHARACTER_DESIGN.md) and [emotion system](docs/CHARACTER_EMOTION_SYSTEM.md).

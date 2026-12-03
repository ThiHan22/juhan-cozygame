# Sweet Home game design

**Build a life together.** Chapter 1 — A New Beginning · Beta v0.1.0

## Entry

The animated title cover uses the couple and cottage. Play chooses a save slot and opens the four-scene story. Continue and Load enter the saved world. Settings and the pause menu share preferences. Day 1 guidance responds to actual actions. A new household starts with 500 kyat in a shared wallet. The first rent payment costs 700 kyat and becomes available on Day 7.

## Play loop

Juju's starting route leads through chores in the house. Thihan's tools suit the garden. Both characters use the same movement and can help in either space. Each remembers their current scene, position, energy, carried basket and equipment for each area. Switching stops the previous walk, lets an action already underway finish, and updates the active portrait and ground ring. When the characters are in different areas, the scene fades briefly. The porch connects the house and farmyard. The farmyard gate connects to the merchant road.

Today’s tasks combines house chores and garden milestones. A row can route the active character through doors and gates. Clicking or tapping a world marker requests its action and routes the character to a clear approach point. E uses the same action on a nearby target. The character equips the owned tool on arrival. Manual movement cancels the approach. Juju handles cleaning, dishes, laundry, making the bed, organizing and cooking. Thihan tills, plants, harvests, clears debris, repairs structures and fishes. Both can water crops, carry items and access household storage, meals, rest and shops. Thihan can help Juju carry ingredients or set the table. If a character or tool is required, the marker explains what the player needs. **Tools** opens an optional picker.

## Companion commands

While Thihan is active, unfinished housework can prompt one reminder each household day. **Auto Clean** sends Juju to reachable chores using the tools she owns. She can collect used plates, wash them using the same plate stages, and return clean plates to storage. **Companion** also offers **Cook a Meal**, **Wash Dishes**, **Come to Dinner**, **Come to Bed** and **Stop Current Task**. Taking control of Juju pauses the assignment and keeps saved progress. Thihan can farm, fish and travel during her work. See [character autonomy](docs/CHARACTER_AUTONOMY.md).

## Touch controls

Phones and tablets use taps directly on the full-screen world in either orientation. Open ground routes the active character around obstacles and briefly shows the destination. Tappable props and entrances use the same navigation and action checks as their markers. Shared props can show a short action chooser. Tap a portrait to switch control. Select the other character in the world for their interaction menu and Play as shortcut. The camera supports drag and pinch, and day and time, compact energy meters, Tools and Basket stay within safe areas. The tool picker, Tasks and the basket open on demand. Mini-game drags stay inside their close-ups. Desktop keyboard shortcuts still work. The touch HUD has no virtual joystick.

## House

The living room, bedroom, kitchen and restroom/laundry area share a 16 × 14 isometric floor plan. Teak planks, bamboo walls, woven mats, concrete and low dividers distinguish the rooms while leaving the central passages open. Rooms & icons offers a camera view for each space and a whole-house overview. A selected room shows its own interaction markers. Furniture and other characters block movement. Interaction markers move the character to a reachable spot with a clear line to the target. Routes account for furniture and the other standing character. Draw order uses the objects’ footprints, with individual fence panels sorted independently and resting characters drawn on their furniture.

The Day 1 house tracks individual rubbish, dust, stains and misplaced objects. Outfits accumulate over time and meals reuse the household’s four plates. The wash tub, outdoor clothesline, wardrobe, refrigerator and dining table form a shared household loop. Carry rubbish by hand and empty it at the kitchen bin. Use the broom for dust, mop for stains and cloth for the table. Fixed objects change their art as work completes. The task drawer shows room and category progress. The daybed, dining chair and bed support independent 30-second recovery.

### Sink task view

Juju opens the fullscreen wash scene. Juju collects plates, unloads them at the sink and puts clean plates away. Four reusable plates move between the cupboard, table, hands, sink and rack. Soap, scrub, rinse and rack each dirty plate for two energy. Collect the clean plates and physically put them back in the cupboard before serving them again. Recovery and ongoing chores continue for the other character while the sink is open.

### Interior design brief

Use the Myanmar master reference for woven bamboo, teak, galvanized zinc, packed earth, concrete and checked longyi. Show the relevant tool or activity on each marker. Use soft cream for cleaning, green for farm work, blue for water, terracotta for rubbish, chest icons for storage, and a pink heart for shared meals. Marker size stays consistent across zoom levels, with offsets between close markers. The restroom adds a private toilet and bucket-bathing stall, a washstand mirror, personal brushes, soap, towels and a hamper. Light the four indoor zones at 6 PM through 6 AM while the outdoor tint follows its own cycle. Keep the clothesline in the farmyard and the washing and folding stations inside. The dining table has two facing chairs and two place settings. The heart requests a meal through the household schedule and brings both characters to those chairs when two portions are available.

### Bathroom and personal needs

Both characters have independent energy, hunger, hygiene, bladder urgency, oral hygiene and happiness. Needs progress gently during play. Toilet and bucket-bathing visits stay behind a closed, collision-aware privacy door. The shared mirror scene uses the original characters and requires brushing input, rinsing and returning both brushes. See [bathroom and bedtime](docs/BATHROOM_SYSTEM.md).

## Farmyard

The raised wooden homestead opens into a 37 × 32 yard with bamboo fences, a lotus pond, tropical vegetation, two rows of farm plots and reserved ground for flowers, further fields and utility buildings. The 30 × 22 merchant scene extends into a dirt village lane with neighboring wooden houses. Both retain their connected gates and shared camera controls.

Ten beds arranged in two rows of five grow tomato, potato, carrot, cucumber and chilli. Thihan finds eight starter seeds in the weeds. The plot marker progresses from hoe to seeds to watering can when the soil is dry. Damp growing crops have no action marker. A harvest basket appears when a crop is ready, and the seed marker returns after harvest. Planting opens a seed chooser when more than one type is in stock. One pour starts a 15–25-second active growth cycle for the supported crops. Hover or inspect for a countdown. Switching scenes and minigames leave growth running. Explicit Pause and offline time freeze it. One seed produces five tomatoes, three potatoes, three carrots, four cucumbers or six chillies. A floating illustrated gain shows the result. The seed shed can replenish discovered seeds. Older eggplant stock remains available.

Harvested produce and individual fish can be carried, given to the other character, put down or stored. The shared basket follows its carrier, stows when a tool is equipped and holds ten produce units and fish combined. Main storage and the refrigerator each hold twenty. Their illustrated slots support taking individual items and carrying them to another location. Juju cooks with stored ingredients. A recipe reserves ingredients and consumes the exact quantities once after a short timer. The meal waits at the stove until Juju brings it to the table. Both characters eat together when available for lunch at noon or dinner at 6 PM. Juju moves and washes the four reusable plates.

Thihan can collect the free rod on Day 1. A cast takes two to five seconds, and at most two completed casts can miss before a guaranteed bite. A size-based reeling interaction takes three, five, or seven inputs. Caught fish remain visible in his hands and retain their weight, identity, and price through packing, storage, cooking, and selling. The pond also lets both characters collect water. See [pond fishing](docs/FISHING_SYSTEM.md).

The farmyard has three timed repairs for the fence, storage shed and doghouse. Thihan handles repairs with the shared hammer. Materials in the basket or general storage are reserved when work starts. Work continues through character switches, and the repaired state and in-progress work persist. The Day 4 doghouse objective requires both weed patches cleared and the fence repaired. On Day 4 at 3 PM the rescue waits for a safe moment, then introduces Lucky. Feeding, water and comfort build trust. Lucky can be adopted before his doghouse is ready and uses a porch spot until it is repaired. After adoption he wanders, plays, rests, sometimes approaches household members or watches Thihan fish from a safe spot. Both characters can pet him, play, ask him to follow, stay or go home, and serve a selected food portion from accessible inventory. His company leaves fishing odds and progress unchanged. See [pet care](docs/PET_SYSTEM.md). See [farmyard repairs](docs/REPAIR_SYSTEM.md).

### Plant gathering

Either character can approach a tree or bush and select its basket marker. The same action works on fallen resources the following morning. Collection uses the shared basket’s ten slots, including space already used by crops and fish. Bring the basket within reach if a companion has it or it was put down. One plant gives one full yield per household day.

| Plant | Yield |
| --- | --- |
| Mango tree | 3 mangoes |
| Banana plant | 3 bananas |
| Coconut palm | 2 coconuts |
| Padauk tree | 3 padauk flowers |
| Bamboo | 2 bamboo shoots and 1 bamboo piece |
| Hibiscus bush | 2 hibiscus flowers |

Fresh resources missed on the first day fall the next morning, expire the morning after that and return one morning later. Collecting fresh or fallen resources brings back the full yield the next morning. The cycle uses the household day advanced by shared sleep. Transfer gathered stock to Main storage or individually refrigerate suitable food. Item metadata reserves prices and uses for future systems.

## Merchant road

The farmyard gate leads to Uncle Ben’s roadside cart. Uncle Ben and the cart travel into the bay from Day 2 and trade from 11 AM to 5 PM. The arrival, 4:30 PM reminder and departure use saved clock events. Lunch takes priority over the arrival notice. Either character can approach Uncle Ben, talk, buy seeds, groceries and supplies, or sell from shared stock. The illustrated counter displays checkout and prices. See [the shop](docs/SHOP_UI.md). Harvest and catch actions provide goods for sale. The shop pauses time. Select the wallet for the ledger and rent balance. Mr. Oliver collects the payment by the farmyard porch. After Day 7, play continues while the household saves for any outstanding rent. See [the merchant](docs/MERCHANT_SYSTEM.md), [stock and prices](docs/SHOP_INVENTORY.md) and [rent](docs/RENT_SYSTEM.md).

## Time and storage

The shared clock has Fast, Normal and Relaxed settings at 10, 20 and 30 real minutes per full day. Normal is the default. Focused manual work uses one-quarter speed and blocking interfaces pause both the clock and routine work. Day 1 starts at 8 AM. Other mornings start at 6 AM. A sun, sunrise, sunset or night icon follows the time, and the world lighting changes underneath the HUD. From 10 PM, both characters can sleep together after each has eaten dinner and returned their toothbrush after brushing that day. The bed lists any missing requirements. Midnight carries the current household day forward with its unfinished work and dinner still available. Both characters approach their own side of the bed and lie down before the fade. Overnight restores energy, preserves accumulated crop seconds, advances hanging clothes, changes outfits, and refreshes the daily schedule and garden checklist. At dawn the bed becomes untidy and three rotating surfaces need cleaning. Neglected dirt and work progress carry over. The wardrobe changes into a clean existing outfit only when a spare is available.

Three local slots store the full household state, including chores, crops, dishes, fishing, sleep, real-time rest, story, tutorial progress, daily cart stock and the finance ledger. Older saves migrate into Slot 1. Each slot supports validated local JSON backups. See [time and energy](docs/TIME_AND_ENERGY.md), [daily progression](docs/DAILY_PROGRESSION.md) and [save behavior](docs/SAVE_SYSTEM.md).

## Chapter progression

A New Beginning connects seven daily story cards and cumulative objectives to the existing world actions. **Chapter** opens the journal. Mr. Oliver visits from Day 7, 10 AM to 8 PM. After the one-time 700-kyat payment, the 7 PM cottage celebration leads to the saved chapter report and free play. See [story events](docs/STORY_EVENT_SYSTEM.md), [chapter progression](docs/CHAPTER_PROGRESSION.md) and [rent recovery](docs/RENT_SYSTEM.md).

Select the other character or press **C** to talk, hug, hold hands and start optional shared activities. Characters approach on foot. **Relax Together** brings both characters to separate sofa seats for a short boost to happiness and energy. They can talk on the sofa or leave anytime. See [relationship interactions](docs/RELATIONSHIP_INTERACTIONS.md).

## Chapter 1 reference

See [world design](docs/WORLD_DESIGN.md), [art direction](docs/ART_DIRECTION.md), [game mechanics](docs/GAME_MECHANICS.md), [asset register](docs/ASSET_REGISTER.md) and [Chapter 1 story](docs/STORY_CHAPTER_01.md). Track progress in [ROADMAP.md](ROADMAP.md) and [TASKS.md](TASKS.md).

See [character activities](docs/CHARACTER_SYSTEM.md), [interaction dispatch](docs/INTERACTION_SYSTEM.md), [time and energy](docs/TIME_AND_ENERGY.md), [objects](docs/OBJECT_REGISTER.md) and [save behavior](docs/SAVE_SYSTEM.md).

See [housekeeping](docs/HOUSEKEEPING_SYSTEM.md), [mini-games](docs/MINIGAMES.md), [farming](docs/FARMING_SYSTEM.md), [inventory](docs/INVENTORY_SYSTEM.md) and [economy](docs/GAME_ECONOMY.md).

See [daily routine](docs/DAILY_ROUTINE_SYSTEM.md), [laundry](docs/LAUNDRY_SYSTEM.md), [cooking](docs/COOKING_SYSTEM.md), [meals](docs/MEAL_SYSTEM.md) and [food storage](docs/FOOD_STORAGE_SYSTEM.md).

## Character artwork

The world renderer uses the original faces, hairstyles and Myanmar longyi with shared, recolorable clothing geometry. Front and rear art, procedural movement and chair or bed anchors keep the characters consistent during activities. The speech portrait shows each character’s own reaction while their activity continues. See [character design](docs/CHARACTER_DESIGN.md) and [emotion system](docs/CHARACTER_EMOTION_SYSTEM.md).

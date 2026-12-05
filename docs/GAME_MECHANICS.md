# Game mechanics

## Movement and interaction

WASD or arrows move, ground clicks route around obstacles, and E uses the nearest reachable interaction. Clicking a marker walks the active character to its target and interacts. Q and the portraits select Juju or Thihan. Both characters retain their world locations, energy, equipment and carried items. Timed house actions continue for the character who started them while the player switches or travels with the other character. An in-progress timed house action saves its remaining duration. The sink view saves each dish and scrub mark separately.

On phones and tablets, tap the floor, a prop, an entrance or the other avatar to walk, interact, travel or open the relationship menu. Tap a portrait to switch control. The selected character routes around obstacles. The HUD uses compact portrait meters and drawers for Tasks and Inventory. Two fingers pan the camera or pinch to zoom. Close-up chores handle their own swipe gestures.

## Work

Day 1 cleaning uses object-specific states for rubbish, dust, stains and organization. Dispose of rubbish at the kitchen bin. Use the cleaning cloth to wipe the table. Meals use four reusable plates with independent wash stages. At the fullscreen sink, racking a plate costs two energy. Carry it from the rack to the cupboard for reuse.

The ten farm plots support tomato, potato, carrot, cucumber and chilli, with legacy eggplant retained for older saves. Plots need one watering and 15–25 seconds of active gameplay. The pond supplies water and an in-world reeling activity after rod discovery. Crops and fish stay in hand until packed or stored. Selling at the cart credits the wallet.

Use Hands to pull two patches of weeds or collect four wood from two branch piles and three stone from two stone piles. Inspect the fence, shed and doghouse to see their wood, nail, hammer and energy requirements. Doghouse repair is available once the fence and both weed patches are finished. The inventory excludes reserved materials while work is underway. See [repair rules](REPAIR_SYSTEM.md).

Carried laundry and loose items can be dropped on valid ground with G. Either character can pick up a permitted loose item. The house chest, outdoor box and shed share Main Storage.

## Clock and saves

Sunrise starts at 5 AM, daytime at 7 AM, sunset at 5 PM and night at 7 PM. Palettes blend during the hour before each transition. The shared clock has Fast, Normal and Relaxed modes at 10, 20 and 30 active minutes per full day. Pause stops the clock, crop growth, ambient motion and simultaneous character recovery. Reduced motion holds ambient art still and skips scene fades.

The existing browser save key stores version 8. Earlier versions migrate on load. The first six crop slots retain their data, and plots 7 and 8 start packed. Pre-expansion farmyard coordinates are translated into the new plot area when possible. A nearby walkable start is used if the translated position lands on solid scenery. House positions, energy, inventory, money, day, daily tasks and dish progress are retained. Cleared debris, timed repairs, the seed shed’s first restock and outdoor visits are saved alongside crops and the two independent character locations, energy and remaining recovery time.

A new in-game day refreshes the farm checklist. House chores and dishes retain their saved progress. Crops, harvest inventory, outdoor repairs and cleanup persist. Saves remain tied to the browser and launch address.

See [time and energy](TIME_AND_ENERGY.md) for action costs and resting.

See [housekeeping](HOUSEKEEPING_SYSTEM.md), [dishwashing](DISHWASHING_SYSTEM.md), [farming](FARMING_SYSTEM.md) and [fishing](FISHING_SYSTEM.md).

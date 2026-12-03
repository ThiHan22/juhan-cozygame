# Housekeeping

Day 1 starts with three pieces of rubbish, two dust patches, two floor stains, a dirty table, misplaced books, an unmade bed and daybed pillows to arrange. The kitchen dishes have their own sink activity. Laundry and cooking use dedicated household views. Meals dirty the four reusable plates. The dish chore is complete when all washing and cupboard returns are done.

## Tools and actions

| Tool | Work | Energy per completed object |
| --- | --- | ---: |
| Hands | Collect paper, an empty bottle or wrappers | 2 |
| Hands | Empty carried rubbish into the kitchen bin | 0 |
| Broom | Sweep the living room or wardrobe area | 5 |
| Mop | Mop the kitchen spill or laundry footprints | 5 |
| Cleaning cloth | Wipe the dining table or counter and dust the radio cabinet | 3 |
| Hands | Rearrange pillows or shelve the books | 2 |
| Hands | Make the bed | 5 |

Each object has a stable ID, label, position or furniture target, tool and completion behavior. Selecting a marker routes the active character around solid furniture, equips the owned tool and starts the timed action. Sweeping, mopping and wiping belong to Juju. A muted marker explains a missing tool or required character. Dust and stains fade as the work progresses and emit brief particles. Furniture updates its existing drawing layers. Sparkles and the optional chime mark completion.

Each character carries up to five rubbish objects and sees their own count beside the Tools and Basket controls. Picking something up removes it from the floor. Disposal updates the bin objective using the objects in that character's basket. Repeating an action on a completed object has no effect.

## Progress and saves

Open Tasks with Tab to see collection, disposal, sweeping, mopping, furniture, organizing and low-energy rest objectives. The drawer shows per-room and category counts. Basic cleanliness is the fraction of basic objects resolved, with rubbish counted once it reaches the bin. Overall house cleanliness also counts the completed sink chore. Every morning after Day 1, the bed becomes untidy and the game adds dirt to three rotating surfaces or furnishings. The budget is set by `Housekeeping.config.morningSurfaces`. Stains, dust and tidying needs reuse stable targets. Cooking soils the counter and eating soils the dining table.

The save stores the last processed morning and up to three levels of dirt per target, together with historical task completions, rubbish locations, energy and tools. Active markers are driven by current dirt and disappear as soon as the work finishes. Neglected surfaces darken or become more visibly dirty and decrease the cleanliness score without duplicating tasks. Time spent on basic chores survives switching, scene changes and reload. Both characters can work on different objects, or one can rest and recover for 30 seconds while the other works. A confirmed new game resets the Day 1 house.

See [dishwashing](DISHWASHING_SYSTEM.md) for sink progress and [time and energy](TIME_AND_ENERGY.md) for activity timing. See [handwashing laundry](LAUNDRY_SYSTEM.md) and [cooking](COOKING_SYSTEM.md) for recurring work.

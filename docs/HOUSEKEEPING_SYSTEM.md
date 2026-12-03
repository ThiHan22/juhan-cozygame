# Housekeeping

Day 1 starts with three pieces of rubbish, two dust patches, two floor stains, a dirty table, misplaced books, an unmade bed and daybed pillows to arrange. The kitchen dishes have their own sink activity. Laundry and cooking now use dedicated household views. Meals dirty the four reusable plates. The dish chore is complete when all washing and cupboard returns are done.

## Tools and actions

| Tool | Work | Energy per completed object |
| --- | --- | ---: |
| Hands | Collect paper, an empty bottle or wrappers | 2 |
| Hands | Empty carried rubbish into the kitchen bin | 0 |
| Broom | Sweep the living room or wardrobe area | 5 |
| Mop | Mop the kitchen spill or laundry footprints | 5 |
| Cleaning cloth | Wipe the table | 3 |
| Hands | Rearrange pillows or shelve the books | 2 |
| Hands | Make the bed | 5 |

Each object has a stable ID, label, position or furniture target, tool and completion behavior. Matching markers turn sage. Incorrect tools give a contextual hint. Selecting a marker routes the active character around solid furniture, faces the object and starts its timed action. Dust and stains fade as the work progresses and emit brief particles. Furniture updates its existing drawing layers. Sparkles and the optional chime mark completion.

Each character carries up to five rubbish objects and sees their own count near the hotbar. Picking something up removes it from the floor. Disposal updates the bin objective using the objects in that character's basket. Repeating an action on a completed object has no effect.

## Progress and saves

Open Tasks with Tab to see collection, disposal, sweeping, mopping, furniture, organizing and low-energy rest objectives. The drawer shows per-room and category counts. Basic cleanliness is the fraction of basic objects resolved, with rubbish counted once it reaches the bin. Overall house cleanliness also counts the completed sink chore. The following day's farm checklist can refresh while the house keeps its progress.

The save stores completed object IDs, the location of each rubbish item, the low-energy rest milestone, both character energy values and selected tools. Time spent on basic chores survives switching, scene changes and reload. Both characters can work on different objects, or one can rest and recover for 30 seconds while the other works. A confirmed new game resets the Day 1 house.

See [dishwashing](DISHWASHING_SYSTEM.md) for sink progress and [time and energy](TIME_AND_ENERGY.md) for activity timing. See [handwashing laundry](LAUNDRY_SYSTEM.md) and [cooking](COOKING_SYSTEM.md) for recurring work.

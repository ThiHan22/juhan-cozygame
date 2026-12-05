# Character system

Juju and Thihan use independent profiles with persistent IDs, scene, position, facing, energy, equipped tools by scene and carried items. Their current activity, navigation destination and animation pose are tracked separately. The active character's scene determines the visible world. Press Q or click a portrait to take control. Tab opens the task drawer.

| Status | What the character is doing |
| --- | --- |
| Idle | Standing without a route or work action |
| Walking | Walking from keyboard input or following a route |
| Working | Performing a timed chore or using the sink |
| Resting | Recovering at the daybed or kitchen stool |
| Sleeping | Recovering on the bed during a nap |
| Rested | Fully recovered and still using the furniture |

Switching ends the previous character's manual walk. Timed chores and rest already underway keep running. The sink overlay holds character control until closed. Each completed dish and partial scrubbing progress remains available when the overlay reopens.

House chores save their remaining time. Seated and sleeping poses use existing procedural character artwork. A resting person reserves their furniture while the other character can use a different spot. Movement keeps the existing obstacle and arrival checks. See [time and energy](TIME_AND_ENERGY.md) and [save behavior](SAVE_SYSTEM.md).

## Visual state and portraits

The centralized resolver in `src/entities/character-visuals.js` reads each character's own movement, activity, direction, reaction and outfit. The renderer uses their existing collision and furniture anchors. The dialogue portrait and the selected gameplay pose can change independently. Thihan keeps the internal ID `thithi` in saves and the artist-facing folder name `thihan`.

See [design](CHARACTER_DESIGN.md), [animation](CHARACTER_ANIMATION.md) and [emotions](CHARACTER_EMOTION_SYSTEM.md).

## Shoulder bag

`src/entities/shoulder-bag.js` draws the cream woven pouch and red geometric trim from [the supplied turnaround](../assets/references/characters/shoulder-bag-turnaround.png). Directional attachment points keep the strap on the chest or back and the pouch on the same hip. The overlay draws on the original character before working hands and carried props. It follows body bob and stride, and it is hidden during seated, sleeping and private scenes. Upgrade artwork and capacity remain in the Inventory and Upgrade Center.

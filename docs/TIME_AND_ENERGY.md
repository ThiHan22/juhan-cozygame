# Time and energy

## Current rules

Juju and Thihan each start with 100 energy. Energy stays between 0 and 100. Walking, changing scenes, pond refills, picking up stored or dropped items, and collecting wood or stone use no energy. Either character can reach a rest spot at zero energy. The game checks affordability before committing an action. Work charges the character who completes it. Fishing spends energy when that character casts. An unavailable, incorrect, or already completed action has no charge.

The shared game clock starts on Day 1 at 8 AM. It advances two game minutes per simulation second, for a 12-minute full in-game day at steady frame rates. The new-day farming checklist refresh remains tied to midnight and waits for ongoing chores or open work overlays where applicable. Clock timing and outdoor lighting use the same rules in all three scenes.

## Provisional energy costs

| Completed action | Energy |
| --- | ---: |
| Pick up the wrappers | 2 |
| Sweep, mop, make the bed, or fold the laundry | 5 |
| Wipe the table | 3 |
| Arrange pillows or shelve books | 2 |
| Rack a washed dish | 2 |
| Wash the clothes or cook a meal | 10 |
| Till, plant, harvest, or pull a weed patch | 5 |
| Water a dry crop | 3 |
| Repair the fence or doghouse | 15 |
| Cast a fishing line | 5 |

The tuning values and default recovery duration live in `src/systems/energy.js`.

## Resting

Select the living-room daybed, kitchen stool, or bedroom nap marker. The selected character walks to the spot and adopts the existing seated or sleeping pose. Once there, their remaining energy refills gradually to 100 over 30 seconds of unpaused play. A full-energy character can sit or lie down without a timer. Recovery finishes in place. Moving or starting another action gets them up and keeps the energy already recovered.

Activity is per character. Both can use separate furniture, or one can nap or sit while the other works or travels. A furniture marker reports if the other character is using it. The lower-left portraits show both meters, their current activity, and seconds left when recovering. Sage indicates normal energy, amber indicates 34 energy or less, and the meter turns soft red at zero. Non-blocking notices announce fatigue, rest and recovery.

Pause freezes both recovery timers and the clock. Inventory, the task drawer and the sink leave recovery running while the game is open. Autosave and page close record each character's current energy and remaining rest time. Reload resumes from those values with no offline recovery.

## Planned

Food-based recovery, an explicit overnight sleep action, and ending the day by agreement are future gameplay. The current bed action is a nap.

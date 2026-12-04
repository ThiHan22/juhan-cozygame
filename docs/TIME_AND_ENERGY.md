# Time and energy

> V2 supersedes earlier story, schedule and rent rules on this page. See [V2 story progression](STORY_PROGRESSION.md), [time management](TIME_MANAGEMENT.md) and [daily routines](DAILY_ROUTINE_SYSTEM.md).

## Current rules

Juju and Thihan each start with 100 energy. Energy stays between zero and each character’s independently upgraded maximum. Walking, changing scenes, pond refills, picking up stored or dropped items, and collecting wood or stone use no energy. Either character can reach a rest spot at zero energy. The game checks affordability before committing an action. Work charges the character who completes it. Fishing spends energy when that character casts. An unavailable, incorrect, or already completed action has no charge.

Each household day starts at 6 AM. The player advances Morning, Afternoon, Evening and Night. Phase changes, travel and trading leave compatible crop and housekeeping timers running. Completing a task leaves the displayed phase where it is. The pond refill uses the same active-time rule. Light is shared across scenes. See [V2 time management](TIME_MANAGEMENT.md).

## Provisional energy costs

| Completed action | Energy |
| --- | ---: |
| Pick up the wrappers | 2 |
| Sweep, mop, make the bed, or fold the laundry | 5 |
| Wipe the table | 3 |
| Arrange pillows or shelve books | 2 |
| Rack a washed dish | 2 |
| Collect, wash and hang an outfit | 1, 3 and 1 |
| Cook two portions | 6 |
| Breakfast recovery | +10 per person |
| Lunch or dinner recovery | +20 per person |
| Till, plant, harvest, or pull a weed patch | 5 |
| Water a dry crop | 3 |
| Repair the fence or doghouse | 15 |
| Cast a fishing line | 5 |

The tuning values and default recovery duration live in `src/systems/energy.js`.

## Resting

Select the living-room daybed, kitchen stool, or bedroom nap marker. The selected character walks to the spot and adopts the existing seated or sleeping pose. Once there, their remaining energy refills gradually over 30 seconds of unpaused play at Level 1. The Upgrade Center raises capacity and shortens subsequent rests independently. A full-energy character can sit or lie down without a timer. Recovery finishes in place. Moving or starting another action gets them up and keeps the energy already recovered.

Activity is per character. Both can use separate furniture, or one can nap or sit while the other works or travels. A furniture marker reports if the other character is using it. The lower-left portraits show both meters, their current activity, and seconds left when recovering. Sage indicates normal energy, amber indicates 34% or less, and the meter turns soft red at zero. Non-blocking notices announce fatigue, rest and recovery.

Explicit Pause and a hidden tab freeze recovery and quick housekeeping. Both use real activity seconds. Autosave and page close record current energy, remaining rest, independent quick jobs, crop growth and any active refill. Reload resumes the saved timers. A rest resumes with its original target and remaining time. See [energy upgrades](UPGRADE_SYSTEM.md). See [Quick Housekeeping](HOUSEKEEPING_SYSTEM.md).

**Sleep Together** is available during Night. Both characters still need to reach their bed positions before dawn restores their energy. Quick housekeeping waits during shared bedtime and resumes with its saved time. **Relax Together** uses the sofa for modest energy and happiness recovery. See [daily progression](DAILY_PROGRESSION.md) and [personal needs](BATHROOM_SYSTEM.md).

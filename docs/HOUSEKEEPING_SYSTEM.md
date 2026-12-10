# Quick Housekeeping

Open **Housekeeping**, select Juju or Thihan, and assign an available task. Selecting a cleaning marker in the house assigns that task to the active character. The sink and laundry markers offer **Quick Clean** and **Manual Clean**. Quick Clean routes the worker to the task, equips the necessary tool and runs the corresponding animation. Both characters can work at the same time on separate tasks. A small amber ring above the worker shows the task icon and remaining seconds. A green check appears briefly when the task finishes. The portrait cards show each assignment’s horizontal progress even when the characters are in different scenes.

| Quick task | Active seconds | Energy |
| --- | ---: | ---: |
| Sweep a dust patch | 8 | 5 |
| Mop a stain | 10 | 5 |
| Collect dirty clothes into the basin | 5 | 1 per outfit |
| Wash a batch of dishes | 15 | 2 per plate |
| Handwash a batch of clothes | 20 | 3 per outfit |
| Hang a batch of damp clothes | 8 | 1 per outfit |
| Make the bed | 5 | 5 |
| Wipe, tidy or pick up rubbish | 5 | Existing cost per object |

Timers start at the work position. Durations and the reminder interval live in `QuickHousekeeping.config`. New automatic assignments run for 5–20 seconds, including efficiency upgrades. A finished bath can leave one bathroom stain per day. Clearing it uses the same timed mop task as the other floors. Work advances in real elapsed gameplay time while the selected world phase stays put. Explicit Pause, the title screen, the overnight screen and a hidden browser tab suspend work. Closing the game adds no offline progress. Shortages of energy pause the job. Normal rest takes 30 seconds.

The Housekeeping panel offers **Pause**, **Resume** and **Cancel**. Direct movement or selecting a different world interaction pauses the selected character’s assignment so the player can take control. Switching characters leaves the assignment running. Each worker holds one assignment, and jobs share reservations for the same furniture, plates or laundry equipment. Bedtime and meal attendance can temporarily give the worker’s assignment a break. The remaining time and reserved items stay with the saved assignment.

## Dishes and laundry

Quick dishwashing uses the existing four reusable plates. The batch includes dirty plates at the table or sink, as well as dirty plates in Juju’s hands when Juju is assigned. Other served or washed plates keep their locations. The washed plates go to the drying rack. Juju still returns them to the cupboard through the existing physical actions. Thihan can quick-wash without gaining manual plate handling.

Collecting clothes moves existing outfits from the dirty basket to the basin. If dirty clothes still need collecting, choosing Quick Clean for laundry runs the five-second collection first, followed by the 20-second wash as a separate stage. Washing finishes existing basin stages and puts those same items in the washed basket. An assigned hanger fetches damp clothes as needed, walks outside and hangs only what fits on the existing clothesline. Drying and wardrobe storage follow the original rules.

**Manual Clean** opens Juju’s existing interactive sink or laundry view. A reserved station is available again after its quick job finishes or is cancelled. The manual and quick options update the same plate and outfit records.

## Morning and reminders

The bed and a rotating set of household surfaces develop cleaning needs once each morning. Existing mess persists and dirt levels stay bounded. Cooking and eating can soil their work surfaces once per day. A surface cleaned that day stays clean through the remaining phases. Dirty plates come from actual meals, and dirty clothes come from daily changes of existing outfits. Rubbish keeps its existing pickup and disposal state.

After two consecutive days with unfinished chores and no housekeeping completed, the next morning’s reminder includes friendly partner dialogue and a **Later** button. It appears once during that stretch. Completing housekeeping resets the skip count. Stepping through the world phases and sleeping remain available with unfinished chores.

## Future appliances

Future appliance upgrades can supply alternative timings or work stations through the same assignment, reservation and completion path. Planned equipment includes a washing machine, dishwasher, vacuum cleaner, and improved kitchen appliances. See [roadmap](../ROADMAP.md), [save format](SAVE_SYSTEM.md) and [time and energy](TIME_AND_ENERGY.md).

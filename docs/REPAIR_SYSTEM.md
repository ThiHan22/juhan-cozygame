# Farmyard repairs

Click or tap a damaged site or its hammer marker. The repair panel shows condition, required and available materials, the shared tool, energy, and real work time. Repairs also appear in Tasks. Select **Repair** to walk to the site and start hammering. Either character can do the work.

| Site and save ID | Wood | Nails | Energy | Real work time | Availability |
| --- | ---: | ---: | ---: | ---: | --- |
| Fence section · `repair-fence` | 2 | 2 | 10 | 6 seconds | Day 1 |
| Storage shed · `repair-shed` | 5 | 4 | 15 | 8 seconds | Day 1 |
| Doghouse · `repair-doghouse` | 4 | 4 | 15 | 15 seconds | After both weed patches are clear and the fence is repaired |

The storage shed stays accessible while damaged. Pick up the free shared hammer and two nails inside. Either character can take the kit. Two branch piles supply four wood. Uncle Ben sells wood for 10 kyat, nails for 2 kyat, and an optional hammer for 30 kyat. Nails and wood can be moved between shoulder bags and Main Storage. Repairs draw from the working character’s bag first and use Main Storage for any shortfall.

On arrival, the game checks requirements again. Energy is charged once in the same save that reserves the materials and records who is doing the work. A second character can work on a different site independently. Clock speed does not change the repair duration. Switching characters or scenes leaves the work going. Blocking overlays and pausing follow the standard activity pause rules. The usual 30-second rest is available once the repair ends.

The repair plays a looping hammer pose and small wood chips. On completion, the materials move from reserved to spent, the artwork changes, and the checklist records the repair. Reloading preserves both completed work and the time left on saved active jobs. Previous saves keep already repaired sites and their historical material balances. The same shed, rail and doghouse positions are used before and after repairs.

Select the doghouse as Thihan to walk over and start repairing in one action when the site and materials are ready. The doghouse shows a circular work timer. The completed repair replaces the damaged sprite, moves Lucky’s bowls and lets him rest inside the doorway. The game announces **The doghouse is ready!**. The rescue and adoption can finish while the house is still damaged. Lucky uses the porch until repairs are complete. See [pet care](PET_SYSTEM.md).

## Verification

The browser run collected the starter kit and fallen branches, repaired the fence while the other character was active, completed the shed after switching back to indoor chores, and resumed the doghouse repair after loading. Phone landscape and tablet-size checks exercised the Repair button. Automated tests cover pathfinding, requirements, parallel jobs, one-time reservations and completion, early gating, legacy repairs and shared resources.

# Supporting characters

Uncle Ben, Lucky, the village residents and Mr. Oliver use stable actor IDs in the shared depth-sorted scene. Juju and Thihan remain the two selectable characters.

| Character | Schedule | Interaction | Save source |
| --- | --- | --- | --- |
| Uncle Ben | Farmyard pullout, Day 1 onward during Afternoon | Walk to Ben or his cart. Choose Buy, Sell, Talk or Leave. | Phase availability, daily event flags, greetings, introduction and shared stock |
| Lucky | Morning after reaching 1,000 coins, then lives in the farmyard | Rescue, adopt, feed, fill water, pet, play, follow or send home | Rescue milestone and stage, adoption, location, activity, needs, bowls, follow target, friendship and care timers |
| Mr. Oliver | Archived V1 story | Historical rent dialogue | Prior ledger entries remain available in migrated saves |

The merchant checkpoint keeps his position and activity. On load, the saved clock reconstructs the same visit from the authored route. Lucky writes his world position and active care state. His transient path is recomputed after loading. Neither entity is appended to the list of playable characters or written into scene furniture.

U Htun, Daw Mya, U Aung and Ma Thida have stable residence IDs and phase-specific destinations in `src/systems/village-life.js`. Village animals and resident movement are ambient simulation. Loading a slot reconstructs those routines for the saved phase. See [the living village](LIVING_VILLAGE.md).

See [merchant schedule](MERCHANT_SYSTEM.md) [Lucky’s routine](PET_SYSTEM.md) and [Mr. Oliver](LANDLORD_CHARACTER.md).

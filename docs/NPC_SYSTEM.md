# Supporting characters

Uncle Ben and Lucky are drawn separately from props and use stable actor IDs in the shared depth-sorted scene. Juju and Thihan remain the two selectable characters.

| Character | Schedule | Interaction | Save source |
| --- | --- | --- | --- |
| Uncle Ben | Merchant Road, Day 2 onward, 11 AM–5 PM | Walk to Ben or his cart. Choose Buy, Sell, Talk or Leave. | Clock and route, daily event flags, greetings, introduction and shared stock |
| Lucky | Day 4 at 3 PM, then lives on the farmyard | Rescue, adopt, feed, fill water, pet, play, follow or send home | Rescue step, adoption, location, activity, needs, bowls, follow target and reminders |

The merchant checkpoint keeps his position and activity. On load, the saved clock reconstructs the same visit from the authored route. Lucky writes his world position and active care state. His transient path is recomputed after loading. Neither entity is appended to the list of playable characters or written into scene furniture.

See [merchant schedule](MERCHANT_SYSTEM.md) and [Lucky’s routine](PET_SYSTEM.md).

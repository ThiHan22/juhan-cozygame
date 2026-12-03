# Supporting characters

Uncle Ben, Lucky and Mr. Oliver are drawn separately from props and use stable actor IDs in the shared depth-sorted scene. Juju and Thihan remain the two selectable characters.

| Character | Schedule | Interaction | Save source |
| --- | --- | --- | --- |
| Uncle Ben | Merchant Road, Day 2 onward, 11 AM–5 PM | Walk to Ben or his cart. Choose Buy, Sell, Talk or Leave. | Clock and route, daily event flags, greetings, introduction and shared stock |
| Lucky | Day 4 at 3 PM, then lives on the farmyard | Rescue, adopt, feed, fill water, pet, play, follow or send home | Rescue step, adoption, location, activity, needs, bowls, follow target and reminders |
| Mr. Oliver | Farmyard porch, Day 7 onward while unpaid, 10 AM–8 PM | Meet the landlord and pay the 700 kyat rent | Clock, visit flag, paid day and shared ledger |

The merchant checkpoint keeps his position and activity. On load, the saved clock reconstructs the same visit from the authored route. Lucky writes his world position and active care state. His transient path is recomputed after loading. Neither entity is appended to the list of playable characters or written into scene furniture.

See [merchant schedule](MERCHANT_SYSTEM.md) [Lucky’s routine](PET_SYSTEM.md) and [Mr. Oliver](LANDLORD_CHARACTER.md).

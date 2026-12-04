# Lucky and pet care

> V2 supersedes earlier story, schedule and rent rules on this page. See [V2 story progression](STORY_PROGRESSION.md), [time management](TIME_MANAGEMENT.md) and [daily routines](DAILY_ROUTINE_SYSTEM.md).

## Rescue and adoption

On Day 4 at 3 PM, the shared clock queues the rescue. When no blocking panel, manual activity or shared meal is underway, a short illustrated sequence plays. Thihan steps between the dogs and the stray retreats. Juju comforts the terrier. Older saves past this point get the same one-time rescue.

Find the terrier just inside the farmyard gate. Offer the rescue food and water, pet him, then choose **Lead him home**. The rescue portion is stored in the story state and never enters sellable inventory. The pet paths to the repaired doghouse or to a safe porch spot. Finish the naming conversation to adopt him. Closing a story panel leaves the next line available from the terrier marker or on reload.

## Regular care

- **Pet** and **Play** raise happiness. Lucky wags, bounces and takes short naps after exercise.
- **Feed** shows available dog food or individual fish with their weight and source. Serving a selected portion removes that exact item and fills his bowl. Uncle Ben unlocks dog food for 10 kyat after adoption.
- **Give water** adds one pour from the watering can to the water bowl. Refill it at the pond using **Collect Water**. A full bowl blocks a second fill or serving.
- **Follow me** follows the chosen character without switching the pet’s control. Lucky stays inside the farmyard and resumes following when that character returns. **Stay Here** releases the follow target and lets him wait in a safe spot. **Go home** clears the order and sends him to his resting spot.

Lucky walks around the property using the existing garden pathfinder and ignores actors as collision blockers. He gives the person he follows about 1.5 map tiles of space. He sometimes walks over to watch Thihan fish from a dry, reachable spot. At night he normally rests by the repaired doghouse or temporary porch spot. Follow and Stay keep their saved targets or position. The food and water bowls move to the doghouse when it is repaired.

Hunger satisfaction and happiness run from 0 to 100. Feeding restores up to 48 hunger satisfaction. Petting and playing add up to 14 and 18 happiness. The 8 AM reminder is queued at most once per day when hunger satisfaction is below 65. Low meters allow normal play. Clock speed changes in-game decay, while motion uses real time. Meals and blocking panels take priority.

The save records the current story line, adoption, pet position, visible activity, timed care animation, needs, follow choice, both bowls, feeding history, the stay order and the daily reminder. Loading rebuilds the walking path. The pet remains a single actor in the farmyard.

See [Lucky’s artwork](LUCKY_CHARACTER.md), [doghouse repair](REPAIR_SYSTEM.md) and [save behavior](SAVE_SYSTEM.md).

## Verification

Browser checks advanced past 3 PM with dishwashing still open, then confirmed the rescue appeared once the sink closed. The rescue resumed at the saved line and adoption completed with a damaged doghouse. A regular 10-kyat food purchase, one watering-can pour, petting, following, later repair, and save reload were exercised through normal controls. A separate evening save showed Lucky sleeping at the repaired doghouse. Phone and tablet layouts were checked with emulated browser viewports.

Automated checks cover the one-time rescue, late migration, a safe route from the gate, feeding and drinking without double consumption, the named follow target, morning reminder persistence, daytime naps and nighttime sleep.

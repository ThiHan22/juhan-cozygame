# Lucky and pet care

## Rescue and adoption

The first time the shared wallet reaches 1,000 coins, the game records the household day and schedules Lucky’s rescue for the next morning. The achievement survives spending and reloading. The event opens when gameplay is free of a blocking interaction. It can happen on any day after the milestone.

The sprite-animated scene follows a white terrier running toward the farm, a larger dog turning away when Thihan steps between them, and Juju tending to the puppy. Food and water are part of the story. Finish the dialogue or choose **Skip story** to adopt Lucky and place him at his safe porch spot or repaired doghouse. Closing the dialogue keeps the current line saved. Active rescues from earlier versions can finish from their saved stage.

## Pet profile and care

Either character can tap Lucky to approach and open his profile. The profile shows Lucky’s portrait, White Terrier breed, current mood and activity, and a five-heart friendship meter. After a positive timed activity, Lucky earns the configured friendship reward and small hearts float above him.

| Action | Active seconds | Friendship points | Cooldown after completion |
| --- | ---: | ---: | ---: |
| Pet | 3 | 5 | 45 seconds |
| Feed | 5 | 8 | 90 seconds |
| Play | 10 | 12 | 60 seconds |

A heart fills every 20 points. At three hearts, Lucky smiles with closed eyes and shows a bigger wag and play bounce. Only one timed activity can run at a time. Both characters share Lucky’s cooldowns. Pause freezes activity and cooldown timers. The game resumes the remaining time after loading.

**Feed** uses one selected portion of dog food or an individual fish. It records the portion and the active job in one checkpoint. Existing bowls, **Give water**, and **Go Home** remain available. Lucky can be left to roam for as long as the player wants. Skipping care does not reduce friendship or happiness or trigger repeated reminders.

## Movement and shelter

**Follow me** and **Stay** take effect immediately. Lucky follows the selected character around the walkable farm and gives them about 1.5 tiles of space. He keeps his target when the character goes indoors or to Merchant Road. While roaming he walks, sits, naps and may watch fishing from dry ground. His movement does not block either character.

Tap the damaged doghouse once as Thihan to approach and start the 15-second repair when the hammer, materials and site requirements are ready. The circular progress indicator runs over the doghouse, and the damaged sprite switches to the repaired sprite on completion. At night Lucky can curl up inside the doorway. Until then, he can rest on the porch safely.

The pet save stores the balance milestone, due morning, rescue completion, position, behavior, follow choice, friendship, cooldowns, food history, and active timer. The doghouse uses the existing repair checkpoint. Runtime paths are rebuilt on load. Care activity definitions live in `src/systems/lucky.js`.

See [story progression](STORY_PROGRESSION.md), [artwork](LUCKY_CHARACTER.md), [repairs](REPAIR_SYSTEM.md) and [save behavior](SAVE_SYSTEM.md).

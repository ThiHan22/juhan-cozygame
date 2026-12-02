# Pond fishing

## Starting on Day 1

1. Select Thihan and take him to the farmyard.
2. Click the pond water or its **Pond** marker. From shore, E also opens the pond actions. **Collect Water** and **Go Fishing** are both visible with any tool selected.
3. Open the storage shed at the seed-shed marker. Select **Take the old fishing rod** at the top of the panel. The rod is free and appears in the household basket under **Outdoor gear** and in outdoor hotbar slot 6. Before discovery, **Go Fishing** is disabled and the menu points to the shed.
4. Choose **Go Fishing**. The character walks to a reachable bank, equips the rod and casts. The outdoor HUD shows casting, a progress bar and the time until a bite. At **Fish biting!**, press E or select **Reel in**. A catch goes straight to the household basket. You can try again after the attempt resolves.

There is no seed, repair, or story prerequisite. **Collect Water** equips and refills the watering can from shore without spending energy.

## Timing and outcomes

A cast spends five energy once and chooses one weighted result. Waiting takes five to ten real seconds. The character pose, rod, line, bobber, ripples and bite prompt show the cast in the farmyard. Reeling plays a splash and reports a catch or an empty hook.

| Result | Chance | Future selling price |
| --- | ---: | ---: |
| Common fish | 55% | 20 kyat |
| Large fish | 15% | 35 kyat |
| Golden fish | 5% | 60 kyat |
| Empty hook | 25% | — |

Only one cast can be active at the pond. The 4.5-second manual reel window runs while the angler is active and the world is available for input. The wait can finish while you play the other character. A pending bite holds until you return to the angler. Pausing freezes the timers. The other character can work, travel, or recover energy independently at the usual 30-second rest stations. An empty hook or missed bite still costs five energy.

## Cause and save compatibility

The original pond marker dispatched one action based on the equipped tool. Fishing was visible only with a rod equipped, and clicking the water itself tried to walk onto a solid tile. The rod was a secondary button below the seed controls. A save without a rod therefore had no visible fishing option or directions to it. The fishing system, rod flag and pond collision were already implemented. No story gate or save reset was needed.

The pond interaction keeps its existing visit ID. The save stays at version 4 and keeps the rod, catches, lifetime count, angler, phase, timer and selected result. New casts also save their starting wait for the progress bar. Existing casts keep their remaining time and result on reload. Existing saves without the rod can discover it at the shed, including when their crops, chores or repairs are already underway. Resolving a cast clears it and updates the basket in one save.

## Verification

- Browser playthrough verified Day 1 rod discovery with the seed stock still locked, pond marker and water clicks, E access from shore, refilling, the casting and waiting HUD, a single five-energy charge, catches, an empty hook and the basket.
- The browser also verified that Juju could pick up rubbish while Thihan was fishing and that a reload preserved the cast, the rod and Juju’s state. Switching back allowed the manual reel.
- A browser save created by the previous build kept Juju’s completed dust chore, her 95 energy and Thihan’s farmyard location. The updated build let Thihan discover the rod, make a cast and reel in a large fish with E.
- The Day 1 tests cover shoreline navigation, saves from versions 1–4 without a rod, the outcome boundaries, exactly-once resolution, and older in-progress casts. An integration run exercised discovery on a version 3 save with existing money and a completed chore, plus independent 30-second recovery, switching and reload with a held bite.

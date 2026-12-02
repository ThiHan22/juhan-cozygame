# Dishwashing

Use the sink marker or kitchen task, walk to the counter and choose **Wash Dishes**. Either character can start if there are dishes to rack and they have at least two energy. The fullscreen close-up has a wooden worktop, sage basin, faucet, sponge, ceramic dishes and drying rack. The header shows the owner, energy, pause and total clean.

## Day 1 dishes

| Stable ID | Dish | Shape |
| --- | --- | --- |
| soup-plate | Soup plate | Plate |
| rice-bowl | Rice bowl | Bowl |
| tea-plate | Tea plate | Plate |
| dinner-plate | Dinner plate | Plate |
| broth-bowl | Broth bowl | Bowl |
| tea-cup | Tea cup | Cup |

The catalog and stain positions live in `src/scenes/dishes.js`. The style sheet and layered markup draw the ceramic shapes, marks, bubbles and water locally. Original Web Audio cues follow the game sound setting.

## Wash a dish

1. Select a dish to work on one at a time.
2. Apply soap.
3. Drag the sponge through each mark to fade it. Movement over a mark counts toward abrasion. A stationary click adds zero progress. Keyboard players can focus the sponge and use Space.
4. Turn on the faucet. The water runs briefly and removes the suds.
5. Place the rinsed dish on the drying rack. The game deducts two energy from the washing character and selects the next available item.

All six dishes cost 12 energy in total. Partial or aborted work stays available. A second character can resume it after the current player uses Back. The other character keeps working or resting independently. The pause button freezes recovery and the active rinse. The last dish triggers “All dishes are clean!” and a brief completion effect. Continue returns to the kitchen, whose counter now shows clean dishes. The chore updates the checklist and overall cleanliness.

## Save and acceptance checks

The save records each dish by stable catalog ID, with dirty, soaped, scrubbed, rinsed and racked states. Per-mark values represent partly scrubbed dishes. The selected dish survives reopening. A rinse in progress restores as scrubbed and can be restarted. Energy and the rack update in the same save. Saves from the earlier three-dish sink preserve unfinished plates and progress. An already completed legacy sink stays complete.

Verified pointer movement, stationary input, racking, energy exhaustion, both characters washing, pause, recovery during the sink, exit, reload and all six dishes completing the house chore.

## Recurring dishes

Each shared meal creates two bowls and two cups with stable IDs tied to meal and day. Select **Collect used dishes** at the dining table, then bring them to the sink using the character who collected them. The same six original tutorial dishes remain at the start. Additional dishes use the same stages, saved scrub marks and single energy charge at the rack. The sink clock runs at one-quarter speed while the other character can continue resting.

After two consecutive days of unfinished dishes, the third day requires the full backlog. The 10 PM reminder can be postponed while the skip allowance remains. Dirty dishes stay on the table, with their current carrier, or in the sink until washed. Overnight does not clear or create dishes.

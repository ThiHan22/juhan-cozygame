# Sweet Home bug report

## Character proportions, idle expressions and touch gestures

**Character rendering.** Standing and walking switched between independently framed body illustrations, so matching their displayed heights still changed apparent width and silhouette. Outdoor walking illustrations contained a broad smile and a baked-in shoulder bag. Indoor walking fell back to a small sway of the standing drawing. The playable resolver now uses the same body proportions and approved head layers for idle, walking and carrying, with six ground-aligned walking poses across both contexts. The shoulder bag is a separate outdoor accessory. Movement keeps the last facing, and event expressions expire independently of the gait.

**Touch camera.** The pointer controller tracked a single touch but only translated the camera when a second contact joined. It now pans on one finger after 10 CSS pixels, suppresses interactions after a camera gesture, and rebases the remaining contact when a pinch ends. Edit Farm previews belong to the selected object and revert when a second touch starts a camera gesture. The reset control returns to default zoom and centers the active character within the map bounds.

### Touch capture and pinch follow-up

The canvas or marker can lose implicit pointer capture when a drag explicitly transfers capture to the stage. The old handler treated that transfer as the end of the gesture. The handler now keeps the gesture active while the stage owns the pointer. After a two-finger pan begins, a deliberate change in spacing can start a pinch with the same contacts. Small spacing drift during panning still leaves zoom alone.

## Illustrated animations after the first morning

**Root cause.** Normal sleep changed both characters to a clean wardrobe outfit. The character resolver treated every nonzero outfit ID as a reason to skip the supplied animation clips and use the procedural rig. Chrome showed outfit 0 using the illustrated idle on Day 1 and outfit 2 falling back immediately after normal sleep. Reloading restored the same valid outfit ID and reproduced the same rendering choice.

**Fix.** Clip selection depends on activity, location and direction. The renderer applies the saved palette through garment-only masks over the same artwork. Player initialization and the morning transition share fresh motion state, and save/load still validates and restores active work or rest when appropriate. Each character starts the morning with a fresh stride and no temporary pose, action or route. The existing animation loop continues to draw both characters.

See the [playthrough and regression results](TEST_REPORT.md).

## Phases 17–20 · Companion play and shared bedtime

| Problem | Root cause | Fix |
| --- | --- | --- |
| Active play stopped at midnight or dawn started on reload | The animation loop and save-entry path could each trigger automatic overnight | The clock keeps running after midnight, and completed shared bed occupancy is the only route into overnight |
| Bedtime requested unrelated chores and accepted brushes from the wrong sequence | The gate read dinner plates and generic evening-care timestamps | Live dinner attendance, an actual completion timestamp and each character’s later toothbrush return determine eligibility |
| Unfinished dinner could fall out of the late-night routine | Meal selection used the time window and the staged recipe’s earlier meal label | Unfinished dinner takes priority after midnight, and the merchant can reopen during the next daylight hours while the household day continues |
| Household work required frequent control changes | Chore and plate routing depended on the active player and the manual sink scene | An authorized Juju queue uses normal movement, tools, timed plate stages and object updates, with saved progress on takeover |
| Relaxation used the dining chairs | The shared action reused dining seat coordinates and individual rest | Separate living-room sofa seats use a shared, cancellable recovery timer |
| Lucky offered limited control and chose food implicitly | The care menu used an automatic source and lacked a stationary following state | Stay, individual food choice, quiet roaming and safe fishing observation have saved state |

Browser and automated results are in [TEST_REPORT.md](TEST_REPORT.md). The Phase 01 section below records the former rules.

## Update 04 · Crop timing and duplicate harvest stock

**Root cause.** Crops advanced with the shared clock’s game minutes and ran out of moisture before reaching the multi-day growth target. Overnight also advanced the crop clock and cleared moisture. Harvesting recorded the same batch in the crop counter and a carried basket.

**Fix.** Measure elapsed active gameplay seconds after the first watering. Overnight preserves timers. Hold a new harvest physically until it is packed or stored, and migrate old mirrored stock into single holdings.

**Verification.** Juju watered chilli in the browser, explicit Pause held it for 35 seconds, and Thihan harvested it the same game morning. Automated tests cover configured growth times, old-save migration, a full basket, stored ingredient reservation, cooking cancellation and exact consumption.

## Update 05 · Empty hooks displayed as bites

**Root cause.** The old timer entered the bite state for every cast, including an empty hook. That false cue and a 4.5-second input deadline could produce long stretches of apparent failed catches.

**Fix.** Resolve misses directly after 2–5 seconds. Raise bite odds over consecutive failed attempts and guarantee the third. Keep the hooked fish and its reel progress until the player returns. Land an individually identified fish only after the required reels.

**Verification.** The browser retained partial reel progress across a character switch, displayed and packed a 0.97 kg catfish, transferred it into the refrigerator and used it in a completed recipe. A separate merchant sale displayed the weight and price and credited the wallet. Deterministic tests cover repeated attempts, interruptions, save migration and exactly-once cooking and selling.

## Phase 01 · Day 3 bedtime and midnight progression

**Status** Fixed and verified.

**Reproduction** Reach the third day with a dishwashing requirement. Finish every dish already at the sink while a used bowl or cup remains on the table or in the other character’s hands. Try to sleep or wait until midnight.

**Root cause** The sink declared its local batch clean while bedtime counted dishes in four locations. The sink could still offer its wash panel with an empty batch. The daily task list also relied on a first-time dish completion flag, which could stay set while new meal dishes were dirty. At midnight, the old grace state stopped the clock and reused the manual bedtime gate, so any unseen dish, required meal, or open mini-game could block dawn.

**Fix** Count each persistent dish ID once and show the number at the sink, on the table, and with each character. Manual bedtime checks meals, dirty outfits and dirty dishes at the point of use. It opens the remaining requirements and routes to the relevant dish locations. The last required action unlocks sleep immediately. Midnight uses the overnight sequence independently of that check. It closes open activities, fades to black, and writes one 6:00 AM checkpoint with both characters awake and restored. Interrupted work keeps its saved progress and location. Old saves held at 12:00 AM advance through the same sequence.

**Verification** The browser reproduced the split dish count, washed the last three dishes from all three occupied locations, and reached Day 4 by manual sleep. A Normal-speed browser save crossed midnight while the sink was open, then reopened and reloaded the same plate at 48% scrub progress. An isolated accelerated browser run started from an old Day 3 midnight hold and saved Days 4–10 in order. Every checkpoint recorded 6:00 AM, 100% energy for both characters, and the unchanged 583-kyat wallet. The automated suite passed 57 tests, including checks for stable dish IDs, precise requirements, skipped chores, retained laundry and cooking progress, and repeat transitions.

**Remaining verification** The live midnight interruption was tested at the sink. Laundry and cooking carryover were checked in automated tests.

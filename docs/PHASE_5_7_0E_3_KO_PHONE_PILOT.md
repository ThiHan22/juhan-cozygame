# Phase 5.7.0E.3 · Ko Phone walking animation pilot

## Draft and test scope

The 24 PNGs from `ko_phone_walk_pilot.zip` were imported through World Studio in a separate, ignored project store at `.world-studio/pilots/ko-phone-5.7.0e.3/`. The import retained the exact source bytes. Each stored hash matches the attached PNG. The existing approved Ko Phone still is the idle pose. The only resident override in the draft is `ko_phone`.

Open [the isolated pilot Studio](http://127.0.0.1:4556/) and choose **Play draft**. Load Slot 1 in the preview. Visit the Carpenter Workshop and use **Start Evening** to replay the loop from the workshop stand. The isolated server can be restarted from the checkout with:

```sh
node dev/world-studio/manage.cjs open --no-browser --port 4556 --play-port 4557 --data-dir .world-studio/pilots/ko-phone-5.7.0e.3
```

Both the default Studio store and the Git publication were left untouched. The dedicated store remains on the approved local publication.

## Asset and gameplay results

| Check | Result |
| --- | --- |
| Count and dimensions | Six distinct PNGs in each of SE, SW, NE and NW. All 24 passed Studio’s 384 × 512 RGBA checks. |
| Transparency | Every outer border is fully transparent. Fully transparent pixels cover approximately 60–66% of the canvas. All cycles include a baked oval under the feet, in addition to the renderer’s usual contact-shadow pass. |
| Foot anchor | The draft uses the supplied (192, 496) source-pixel anchor. The lowest opaque pixel is at y=493–496 across the pack. This verifies the vertical placement of the visible silhouette, including the baked oval. It does not certify planted-foot tracking. |
| Runtime directions | Real Play Draft movement exercised SE, SW, NW and NE on the workshop route. Each heading displayed cels 1–6 and wrapped. Ko Phone returned to his original (569, 955) workshop point and the idle still. All 17 other residents used their stationary art. |
| Cadence and depth | The controller reached the configured 1.65 tiles/s with an 8 FPS cycle. Ko Phone drew behind the foreground bench as expected. The isolated run recorded 558 render observations and zero uncaught errors. |
| Proportions | The controller uses one uniform world scale. Animated opaque sprite heights are roughly 444–470 source pixels versus a 476-pixel registered idle crop. The SE transition is the most noticeable size change. Frame-to-frame movement varies more in SW, including at its loop seam. |
| Art direction and gait | The controller selected the labeled direction correctly. SE is nearly front-on, SW resembles a left profile, NE reads as right profile, and NW is mostly straight from behind. NE and NW do not read as true isometric quarters. The feet drift on some steps and the baked oval travels with the sprite. The current cadence advances separately from speed, so drift is easiest to see at turns and during braking. The pack is suitable for a pilot review, with these visual issues open. |

The full regression suite passed **274/274**, including the two World Studio browser regressions. No frames were resized, redrawn, mirrored or replaced in the import. The artwork remains pending review before any publication.

## Walking refinement

The refined Play Draft is in a separate local store at `.world-studio/pilots/ko-phone-5.7.0e.3-refined/`. Its version still points to the approved map. The pilot store and all 24 original PNGs remain intact. Open [the refined World Studio](http://127.0.0.1:4558/) and select **Play Draft**. The test route runs in the afternoon near the Carpenter Workshop. Start in that area to see the full route.

```sh
node dev/world-studio/manage.cjs open --no-browser --port 4558 --play-port 4559 --data-dir .world-studio/pilots/ko-phone-5.7.0e.3-refined
```

| Direction | Source view | Tuning |
| --- | --- | --- |
| SE | Near front | Same six frames in order, 1.085× uniform scale |
| SW | Left profile | Source order 1, 3, 4, 5, 6, 2, weighted holds, 1.10× uniform scale |
| NE | Right profile | Same six frames in order, 1.09× uniform scale |
| NW | Near straight rear | Same six frames in order, 1.047× uniform scale |

Travel direction follows the existing isometric projection. The gait continues through heading changes and advances with actual distance. Cruise speed is 1.45 tiles/s and nominal cadence is 8 FPS. Only the selected SW clip uses uneven frame holds. The revised SW loop lowers the measured image discontinuity at the wrap by roughly one third. Floor alignment uses a measured sole height per cel and a shared horizontal anchor. The world anchor, depth entry, route solver, and collision are shared with the previous pilot. Brief fades ease start and stop, and the generic contact shadow fades when the artwork's baked shadow is visible.

Actual Chrome Play Draft displayed all six frames in each heading, crossed behind the foreground bench and returned to the exact workshop position. The recording captured 534 render observations, including partial blends on takeoff and stopping, and no uncaught errors. The other 17 residents remained static. All 276 automated tests passed, including World Studio browser coverage and new calibration, distance timing and transition assertions.

The closest supplied facing is used in each direction. No true isometric three-quarter views are in this pack. Some shoe placement and silhouette changes remain visible, especially during SW and on turns. The baked oval can still shift with the pose. These details are part of the supplied art. No PNG bytes were changed.

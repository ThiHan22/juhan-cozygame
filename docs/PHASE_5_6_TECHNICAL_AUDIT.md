# Sweet Home Phase 5.6.0 technical audit

11 December 2026 · Existing playable build and original asset packs

The Village Market has no trading implementation. Ma Thida’s Tea Shop can sell two take-away products, and Uncle Ben’s Farmyard cart supports buying and selling. Both playable characters walked in all four directions after advancing to Day 5. Sliding was reproducible with reduced motion enabled and is also inherent to the village residents’ single-pose walking implementation. The current village can serve as the central district of a three-district expansion.

## 1. Original asset packs

Inspected both the extracted Desktop folders and the matching ZIPs. The per-image inventory records full filenames, dimensions, alpha bounds checks, ZIP agreement, manifest dimensions, identical bytes, game paths and evidence of use. The clip inventory lists every frame reference, FPS, loop and mirror flags, per-clip scale and provisional frame anchors. These two CSVs accompany the audit.

| Original folder | Images | Width × height ranges in pixels | Structure and configuration |
| --- | ---: | --- | --- |
| Sweet_Home_Artwork_Master | 38 | 1199–2172 × 724–1312 | A01–A12, README and manifest. Reference sheets for characters, activities, villagers, animals, crops, equipment, food and effects. Sixteen have a traced source or derivative reference. The other 22 have no exact copy or name-traced derivative in the game. |
| Sweet_Home_Character_Pack | 252 | 102–1774 × 169–1536 | Juju, Thihan, Lucky, README and manifest. The ZIP and game catalogue account for 248 files. Four loose PNGs, two under Juju and two under Thihan, are absent from the ZIP and have no exact game copy. |
| Sweet_Home_Animation_Pack | 184 | 102–497 × 169–445 | sprites, animations.json, animation-data.js, player.js, index.html and README. Juju and Thihan each have 37 declared clips, 15 with multiple frames. Lucky has eight single-pose clips. |
| Sweet_Home_Farming_Pack | 195 | 49–1200 × 77–2875 | animals, crops, effects, food, icons, items, livestock, machines, status and wildlife. Includes gameplay_config.json, manifest and README. |
| Sweet_Home_Environment_Pack | 68 | 94–2172 × 51–1518 | interior, nature, outdoor, paths, pet, references, scenery, storage and village. Includes manifest and README. The two Desktop ZIP copies are byte-identical. |

- The 737 images contain 547 unique byte hashes across 185 duplicate groups. The game catalogue maps 695 entries onto 506 paths. Some duplicated entries are intentional aliases between the Character and Animation packs. The importer deduplicates by hash. Every inspected catalogue path and animation frame reference resolved. Declared image dimensions matched the files. The gameplay trace recorded 146 catalogue paths requested, 24 rendered to canvas, and no asset 404s in the tested routes. Browser requests include preloads. [Pack importer](../dev/tools/import-visual-packs.py) · [Runtime asset registry](../src/scenes/visual-packs.js)
- The four loose Character Pack PNGs are `Juju/018048ee-b246-463e-be8f-0624d771dada.png` (1774 × 887), `Juju/cb0d25d2-8ce5-4162-bba1-6f136d049221.png` (1024 × 1536), `Thihan/568c22d2-d7a5-46e4-9fb1-f357922e79c5.png` (1774 × 887) and `Thihan/a2d74cb1-648d-4532-be9b-26db63197949.png` (1536 × 1024). Separately derived running frames already exist in the project.
- The trace distinguishes live bindings, preview selectors, references and catalogue entries without a binding found. The largest catalogue-only groups are Farming (103), Character (74) and Environment (56). Examples include duck and cattle artwork and school and monastery art. Catalogue-only status can also apply to source images whose cropped derivatives are used. The village and older pet and poultry atlases use separately extracted art.
- Live routes use Farming Pack food and crop art, illustrated character work poses, selected exterior sprites and authored scenery. Full composition references stay in the source packs or reference directories. The inventory flags candidates for edge inspection. An alpha-boundary flag indicates that a crop needs a visual check before reuse.

## 2. Juju and Thihan animation

| Reported symptom | Finding in the current build |
| --- | --- |
| Sliding | With the browser set to reduced motion, Juju’s position changed across six live samples while frame 0 and both feet stayed fixed. The game keeps advancing movement while the animation preference sets the renderer’s standing pose. The in-game animations-off setting uses the same branch. With normal motion, both characters cycled all six poses under movement. |
| Width, height or foot position changing | Normal walking and neutral idle share one rig, head selection and anchor. Complete illustrated poses use per-selection registration. Several source-image selectors fit each trimmed alpha height to a target height and use the alpha bottom as the vertical pivot. These selectors can vary scale or perceived ground contact when source crops differ. Sit, eat and sleep have manual anchors and masks. The illustrated run uses a fixed uniform scale and a per-character canvas anchor. Pose silhouettes may differ naturally. |
| Incorrect directions | Heading comes from actual map displacement. The four headings collapse to a drawn front/back view with horizontal mirroring. Back-facing runs use the rig. The eight drawn cels per character are approved outdoor front-facing runs, including their mirrors. Some illustrated work views have only a single pose or a rig fallback. |
| Day and scene failures | The historical failure did not reproduce. The current overnight flow clears transient reactions and refreshes motion for the characters who finished bedtime. Rendering resolves state from the live character each frame. There is one game animation scheduler, and scene loading rebuilds scene state and bounds without adding another animation loop. The Day 5 slot reloaded to valid neutral idle. The audit did not identify the cause in the earlier failing revision. |

The original directional pack gait has six frames per heading at 8 FPS. The regular playable idle, walk and carry states use a shared six-step rig. The source walking clips are selectable for preview. The live renderer does use source art for activities, including sweep, mop, dishes, laundry, hoeing, planting, watering and harvesting. Cooking and rest use approved art where mapped. Fishing, gestures and some rear activities fall back to static illustrated or rig poses. The front outdoor run plays at 11 FPS with a maximum running speed of 1.6× walking speed. The existing art-gap register tracks the remaining human frames. Prioritize rear outdoor running, rear multi-frame work and matching indoor/outdoor activity poses before replacing any working fallback. [Character resolver and run registration](../src/entities/character-visuals.js#L47) · [Source cels and anchors](../src/entities/character-pack-poses.js#L73) · [Scene initialization](../src/main.js#L749) · [Reduced-motion render flag](../src/main.js#L4470) · [Overnight lifecycle](../src/main.js#L4598) · [Animation gap register](ANIMATION_ARTWORK_GAPS.md)

**Playable verification.** Both characters walked southeast, northwest, southwest and northeast with all six frames in Home, Farmyard and Village Road on Day 1. Home was verified again on Days 2, 3 and 5 after normal bedtime. Day 4 was reached through the same flow. Character switching, portal round trip, Juju sweeping and her return from a happy reaction to neutral, and Day 5 save/reload passed. Isolated test slots set open walking positions for repeatable directional coverage.

## 3. Village NPCs

All four scheduled road residents translate one walk cel and mirror it horizontally. The task drawings below are separate poses or prop compositions. Random pose changes and work bobbing do not constitute a multi-frame gait.

| Resident | Existing atlas cels | Smallest useful art addition |
| --- | --- | --- |
| Daw Mya | Idle, walk, sit, watering | Front and rear walk cycles. Reuse the drawn sit and watering poses. Add two watering transitions if the task needs animation. |
| U Aung | Idle, walk, carry basket, sit | Front and rear walk cycles plus corresponding basket carry steps or a registered basket and hand overlay. |
| Ma Thida | Idle, walk, pouring, seated tea | Front and rear walk cycles. Reuse seated tea and add two pour transitions if needed. |
| U Htun | Idle, walk carrying lumber, hammer, saw | Front and rear walk sets that preserve the carrying pose, plus one or two action positions for each tool. |

Budget 4–6 registered cels per authored walking view. Mirror the opposite heading only where clothing, props and hand placement permit. Keep the original individual drawings. The player controller’s movement-to-facing logic and stride clock can be extracted for reuse. Its body, emotion and bag layers are specific to Juju and Thihan. Villagers need a small cel renderer with their own frame scales and ground contact points. The master’s shopkeeper, student and elder sheets include characters beyond the four scheduled residents. Uncle Ben’s actual merchant is a separate Farmyard schedule and renderer. Tea and Workshop menus are entered through building interaction markers.

All 12 home approaches and the four road destinations tested from the gate were routable. In a deterministic four-phase resident and wildlife simulation, all four residents reached their scheduled stops and 66,000 sampled standability checks returned no invalid points. The closest observed pair of residents was approximately 0.009 tile apart. Navigation checks static obstacles and omits peers for scheduled residents, so it allows overlaps with other actors. Add lightweight yielding or reserved stop positions before increasing NPC density. Resident schedules update while the Road is active and are reconstructed when loading. A phase change replans routes. A blocked scheduled route has no separate retry or resume logic. [Schedules and wildlife](../src/systems/village-life.js) · [Village renderer](../src/scenes/village-art.js) · [Atlas slicing](../dev/tools/extract-village.py) · [Scene triggers](../src/systems/scenes.js#L112)

## 4. Animals and wildlife

| Animal | Available art and live behavior | Gaps for additional behavior |
| --- | --- | --- |
| Lucky | The white Terrier pack supplies one front idle, rear idle, walk, run, sit, sleep, eat and wag pose. The older pet atlas contains some multi-frame movement and rescue cels. Adoption, following, feeding, petting, play, rest and friendship run through existing gameplay. | The supplied still normally has priority over the older animated fallback. Rear movement uses rear idle, drinking and barking use front idle, and play reuses the run pose. Use compatible approved cels where available. Remaining needs are a matched rear gait, drinking, barking, petting and multi-frame wag. Preserve Lucky’s current cream-white terrier design. |
| Cat | Village atlas has idle, two walk cels and sleep. Farming wildlife includes cat_walk1–3 and cat_sit. The live sit uses vertically compressed idle. | Use the supplied sit after registering scale and feet. No integrated feeding, petting or happy reaction art. |
| Chicken and chick | Coop atlas supplies white and brown stand, step, eat, sit and sleep. Owned birds feed, rest and produce eggs. Village hens use idle, peck and step. Village chicks move with one illustrated cel. | Dedicated drink, pet or happy cels are absent from the live roster. A chick gait and sleep pose would close the ambient gaps. A reserved spot can keep nearby birds clear during feeding. |
| Duck and duckling | Farming Pack includes duck_idle/action and duckling_idle/action image pairs. | No live controller or configured walk loop. Resolve the action pose and register feet before adding walk, swim or feeding. Sitting, sleep, petting and happy reactions need additional approved poses if used. |
| Cow and calf | Farming Pack includes cow_idle/action and calf_idle/action image pairs. | No live controller or configured walk loop. Additional gait and behavior-specific rest, feeding or reaction cels are needed for interactive livestock. |
| Sparrows and egrets | The village sparrow uses idle, hop and two flight cels. The Farming Pack adds sparrow turn and egret idle, call and two flight poses. | Integrate the existing egret art before commissioning new flight frames. Perching or sleeping would need additional art. Ambient birds have no care interactions. |
| Butterflies | Two illustrated wing phases in the village atlas and open/side examples in the Farming Pack. The existing system animates wing phase and flight. | Landing and a perched pose are optional. Household care actions do not apply to this ambient animal. |

[Pet renderer and fallback](../src/scenes/lucky-art.js#L77) · [Village animal states](../src/systems/village-life.js#L100) · [Coop simulation](../src/systems/production.js) · [Production art](../src/scenes/production-art.js) · [Farming wildlife catalogue](../assets/packs/farming/wildlife)

## 5. Village map and 300% expansion

| Measurement | Current result |
| --- | --- |
| Village Road extent | 44 × 30 logical tiles, 1,320 tile² gross |
| Connected standable village area | Approximately 995.44 tile². A 0.25-tile grid found 15,927 standable cell centers. All were connected from a cell near the real Farmyard arrival using the scene’s segment collision checks. |
| Other scenes | Home 16 × 14 (224 tile²), Farmyard 46 × 38 (1,748 tile²). All three scenes total 3,292 tile² gross. |
| Village locations | U Htun’s Workshop, Ma Thida’s Tea Shop, Village Market, 12 homes, the Farmyard gate and the east road sign. The sign leads to dialogue. Homes have drawn entrances and schedule approaches. |
| Walkable boundaries and collision | Player radius approximately 0.24 tiles, map inset approximately 0.27 tiles, solid building and furniture footprints, swept segment checks, and eight-neighbor A* on a 0.32-tile grid. Road scenery can extend beyond the playable ground. |
| Isometric projection | Dimetric Canvas 2D projection. With the authored origin added, screen X = 27.2 × (x − y) and screen Y = 13.5 × (x + y) − z. |
| Depth and scenery | Object footprint sort with cached static comparisons and dynamic actor comparisons. The scenery panorama is drawn in world space under the scene, with a painted terrain blend. |
| Road camera | Authored view 2160 × 1220, with a 1710 × 984 fit frame and 2100 × 1120 camera bounds. Zoom is relative to fit, 0.75× through 3×, with 1× default. |

Keep the existing 44 × 30 road and its IDs, coordinates and arrival points as the central district. Add one adjoining district on each side, each with the same gross area, for **3,960 tile² total**, exactly 300% of the existing Village Road. If playable area is the design target, validate against approximately **2,986 tile² of connected standable ground**, alongside the gross-area target. The existing east sign can become one boundary connection. Place the other connector where it does not change the Farmyard gate. Use stable district IDs and per-district camera bounds, depth lists and route grids. Connect them with explicit gates and local arrival positions. Keep trading, calendar and save state shared. Existing saves should continue to interpret `road` as the central district.

A single continuous 132 × 30 grid gives 413 × 94 navigation cells. The current signed 16-bit predecessor array cannot hold all those indices. The depth sorter also stores in-degrees in an unsigned 8-bit array and still compares static pairs before viewport culling. Before a seamless expansion, widen both counters, partition collision and depth input spatially, and profile projection and draw time on mobile. Keep the current nominal character sizes by retaining local fit frames. Validate gate connectivity, blocked routes, depth at tile seams and camera edges at minimum zoom before adding more content. [Map, bounds and portals](../src/systems/scenes.js#L112) · [Navigation](../src/systems/world.js) · [Depth sort](../src/scenes/depth.js) · [World renderer](../src/scenes/world-art.js) · [World-space panoramas](../src/scenes/world-scenery.js)

## 6. Village economy

**Village Market.** The interaction trigger works. The marker sends the player to the market and opens a panel with an illustration, description and a single Back button. `outdoorInteraction` has transaction branches for the Workshop and Tea Shop. The market falls through to the generic information panel. It lacks a catalogue, buy or sell controls and a market channel in the transaction handler. The gap is in the building integration. The same wallet and inventory completed transactions elsewhere. [Building interaction](../src/main.js#L4075) · [Shop UI](../src/ui/market.js)

**Existing shops.** Ma Thida sells milk tea (`milk-tea`, 8 coins) and steamed beans (`tea-snack`, 6 coins). Buying both changed the household wallet from 500 to 486 and saved both items. The Tea Shop commits through the shared transaction wrapper and deposits into the acting character’s bag. It bypasses the common merchant receipt ledger and has no stock limit. U Htun’s Workshop has its equipment and livestock catalogue. It has no groceries or product sale action. Uncle Ben’s Farmyard cart sold three tomatoes for 45 coins and sold the player one ready meal for 20 coins. The balance, item and receipt survived reload. The cart’s selling routes use the active bag or shared storage and the configured cart trading phase. [Atomic commit and Farmyard merchant](../src/main.js#L2475) · [Trade routing, item validation and receipts](../src/systems/economy.js#L120) · [Wallet and slot persistence](../src/systems/save.js)

**Food and needs.** The cart’s `meal-market` uses the existing fridge, portions and meal flow. Completing the meal uses existing hunger, energy and happiness systems. The Tea Shop items are take-away. Home tea can be served in one or two portions from bag and shared storage, with optional beans, and grants tea-break happiness and rest recovery. The tea completion path does not apply meal hunger relief. The Workshop’s prices, unlocks and deliveries are handled separately by the equipment-order path. [Tea at home](../src/main.js#L3552) · [Tea activity completion](../src/main.js#L3802) · [Meals and storage](../src/systems/kitchen.js#L344)

For the next integration, configure a Village Market trading channel in the existing merchant system, reuse its visual buy/sell panel, and route through the same atomic transaction with channel-specific stock, prices, location and hours. Preserve canonical crop, processed product, egg and food item IDs. Record market and Tea Shop purchases in the existing ledger. Test affordability, insufficient stock, full storage, stale confirmations and reload before expanding the list of products.

## 7. Mobile and camera

The final mobile audit sentence was incomplete. Verification covered the current camera and touch behavior across the existing scenes. Input uses a 10 CSS-pixel drag threshold, commits tap on release, anchors distance-based pinch zoom beneath the midpoint and suppresses taps after pan or pinch. World art follows the same viewport transform. The HUD remains in screen space. The Reset button restores 1× and centers on the active character. Edit Farm allows a selected object to preview movement, while empty ground pans and a pinch cancels placement. The canvas and markers opt out of native touch gestures and dialogs use their own scrolling surfaces. The full-page shell also suppresses overscroll.

| Platform | Verified |
| --- | --- |
| Desktop Chrome | Mouse drag, ordinary wheel pan, Ctrl+wheel zoom, and playable keyboard directions. |
| iPad-sized Chromium touch emulation | Home, Farmyard and Village Road diagonal pan, tap on release, center-anchored pinch, one-to-two-to-one pointer handoff, 3× zoom and reset. Measured pinch anchor drift was 0.004 CSS pixels or less in these checks. Edit Farm drag, empty-ground pan and pinch cancellation passed. Zoom still worked after a touch-triggered bedtime. |
| Android- and iPhone-sized Chromium touch emulation | Home pan, released tap, anchored pinch, pointer handoff, 3× zoom and reset. A separate compact portrait run scrolled the populated Main Storage inventory list to its end without moving the camera. |
| Remaining device verification | Physical iPhone/iPad and Android hardware, native Safari/WebKit, and inventory scrolling on hardware were unavailable. Physical trackpad behavior was represented by wheel events. |

[Camera and zoom bounds](../src/ui/viewport.js) · [Touch and dialog styles](../styles.css)

## Verification summary

- 168 automated tests passed. Browser replays used the playable game and isolated test slots.
- Gameplay evidence includes two walking recordings, Village Market and Tea Shop screenshots, and screenshots of the working Workshop and Farmyard sale.
- This pass produced the audit and supporting evidence. It used the supplied original artwork and made no runtime gameplay or asset changes.

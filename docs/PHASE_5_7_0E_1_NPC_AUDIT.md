# Sweet Home 5.7.0E.1 · Living NPC audit

## Verified findings

**All 18 registered residents have one approved static pose. There are zero registered or source-matched directional walking, blinking, interaction or occupation animations for this roster.** The minimum production order is 432 new NPC walk cels. The separate Juju and Thihan rear-jog request adds 32 cels. The existing regression suite passed **262/262**, with both isolated World Studio browser tests enabled and zero failures, timeouts or skips.

### Asset sources and quality

- Audited the NPC V2 import, the superseded NPC Master Pack, both projects’ manifests, the registered village PNGs, the old village life atlas, the original archive’s A07 concept sheets, and the Character and Animation Pack directories and archives. The two NPC import manifests declare static artwork. Runtime V2 and the matching original V2 files have identical file hashes for all 18 characters.
- NPC V2 explicitly swaps the earlier Ma Myat and Gyi Gyi Moe artwork. Their stable IDs and services follow V2. The other 16 V2 cutouts share decoded pixels with the superseded pack. The original A07 sheets include concept characters and similarly named occupations, including Daw Khin and Daw Nwe, with distinct appearances. The old life atlas contains Daw Mya, U Aung, Ma Thida and U Htun, with one illustrated walk pose per resident and isolated alternate poses. These sources do not count as animation coverage for NPC V2.
- The current roster matches all 18 Burmese display names. The English registry labels use **Grocer** for the grocery owner and **Snack seller** for the Myanmar snack seller. Ko Phone and Ko Ye now run the original workshop and teahouse under their established service IDs. The roster’s building association is null for U Myint, U Boe Aung and Ko Naing, while the economy assigns them Field Trade, Fisherman’s Trade and construction upgrades respectively. Designs, names and service metadata should be reviewed independently.
- All 18 runtime PNGs are 384 × 512 RGBA and decode successfully. Every outer border is fully transparent. Transparent pixels range from 55.98% to 73.36%. Fractional alpha ranges from 2.31% to 6.44%. The contact sheet shows no baked checkerboard or rectangle. U Myint and U Hla have visible contact tint baked into the cutout and more partial alpha. Some larger props are baked into their owners’ silhouettes. U Myint’s hoe handle ends abruptly within the imported artwork. Those are reference limitations for new cels.
- The registry trims one to three pixels of faint alpha fringe on most sides relative to the raw nonzero-alpha bounds. Runtime uses the registry crop. The default source foot is (192, 496). Daw Khin overrides x=137 for the feet beside her basket. U Hla overrides x=210 for the feet beside his paddle. These points are static-pose references. Review every new planted sole against the corresponding baseline.
- Safe reuse is the single front-quarter still as the home/service/idle portrait and original silhouette reference. Tool or tray poses can remain static when appropriate at a service spot. Neither the NPC V2 manifest nor the old atlases provide four-direction walk cycles for the approved identities. Player head, body and clothing layers are specific to Juju and Thihan. The existing Animation Pack provides six illustrated walk cels per heading for both players and lists Lucky separately.

## Registered asset inventory

The paths below are the exact runtime files. Transparency values are measured on the full 384 × 512 source because the imported and runtime PNGs are identical. The exported JSON lists exact import paths, source dimensions, raw and registry bounds, SHA-256 values, and each actor’s approved stand coordinates.

| Registered NPC | Registry ID and PNG | Appearance | Current still pose | Effective foot | Alpha clear / partial |
| --- | --- | --- | --- | --- | --- |
| မမြတ် · Mohinga seller | `village-final/npc/ma_myat` · [PNG](../assets/packs/village-final/npc/ma_myat.png) | Dark bun, cream floral blouse and violet longyi | Hands clasped | (192, 496) | 55.98% / 3.14% |
| ကိုဖုန်း · Carpenter | `village-final/npc/ko_phone` · [PNG](../assets/packs/village-final/npc/ko_phone.png) | Curly hair, cloth head wrap, cream shirt and brown checked longyi | Hands on hips | (192, 496) | 61.88% / 3.40% |
| ဦးဇင်းပိုင် · Monk | `village-final/npc/u_zin_paing` · [PNG](../assets/packs/village-final/npc/u_zin_paing.png) | Shaved head and saffron robe | Holding robe | (192, 496) | 64.72% / 3.06% |
| ကြီးကြီးမို့ · Grocer | `village-final/npc/gyi_gyi_moe` · [PNG](../assets/packs/village-final/npc/gyi_gyi_moe.png) | Flowered dark bun, cream blouse and warm floral longyi | Hands together | (192, 496) | 67.98% / 2.94% |
| ကိုရဲ · Tea shop owner | `village-final/npc/ko_ye` · [PNG](../assets/packs/village-final/npc/ko_ye.png) | Curly hair, cream shirt, checked shoulder towel and dark longyi | Hands behind back | (192, 496) | 64.79% / 3.09% |
| လပြည့် · Schoolboy | `village-final/npc/la_pyae` · [PNG](../assets/packs/village-final/npc/la_pyae.png) | Curly hair, light school shirt, green longyi and olive backpack | Standing with backpack | (192, 496) | 65.00% / 2.46% |
| ဥပျော့ · Playful child | `village-final/npc/u_pyaw` · [PNG](../assets/packs/village-final/npc/u_pyaw.png) | Curly hair, sleeveless top and red checked longyi | Open smiling stance | (192, 496) | 62.86% / 2.79% |
| ဖိုးပြည့် · Farm worker | `village-final/npc/phoe_pyae` · [PNG](../assets/packs/village-final/npc/phoe_pyae.png) | Woven hat, tan shirt, shoulder cloth and green checked longyi | Standing with cloth | (192, 496) | 67.35% / 2.97% |
| ရတနာ · Schoolgirl | `village-final/npc/yadana` · [PNG](../assets/packs/village-final/npc/yadana.png) | Tied-back hair, light blouse and green longyi | Standing with hands down | (192, 496) | 62.95% / 2.87% |
| ဒေါ်သန်း · Grandmother | `village-final/npc/daw_than` · [PNG](../assets/packs/village-final/npc/daw_than.png) | Grey bun with flower, patterned shawl and warm floral longyi | Standing at rest | (192, 496) | 60.82% / 2.31% |
| ဦးဘိုးအောင် · Fisherman | `village-final/npc/u_boe_aung` · [PNG](../assets/packs/village-final/npc/u_boe_aung.png) | Woven hat, grey moustache, shoulder towel and brown checked longyi | Standing with towel | (192, 496) | 57.88% / 2.50% |
| ဦးမြင့် · Farmer | `village-final/npc/u_myint` · [PNG](../assets/packs/village-final/npc/u_myint.png) | Woven hat, moustache, cream shirt, green longyi and hoe | Hoe on shoulder; baked contact tint | (192, 496) | 63.91% / 6.44% |
| ဒေါ်ခင် · Vegetable seller | `village-final/npc/daw_khin` · [PNG](../assets/packs/village-final/npc/daw_khin.png) | Flowered bun, bright floral blouse, checked longyi and vegetable basket | Standing with separate-looking but baked basket | (137, 496) | 56.86% / 4.13% |
| မနွယ် · Rice restaurant owner | `village-final/npc/ma_nwe` · [PNG](../assets/packs/village-final/npc/ma_nwe.png) | Flowered bun, apron, dark red longyi and bowl | Holding bowl | (192, 496) | 70.49% / 2.93% |
| မချို · Snack seller | `village-final/npc/ma_cho` · [PNG](../assets/packs/village-final/npc/ma_cho.png) | Flowered bun, pink blouse, patterned longyi and snack tray | Holding tray | (192, 496) | 70.51% / 2.88% |
| ဆရာမသီရိ · Teacher | `village-final/npc/teacher_thiri` · [PNG](../assets/packs/village-final/npc/teacher_thiri.png) | Flowered bun, green longyi, shoulder bag, book and pointer | Holding book and pointer | (192, 496) | 73.36% / 3.11% |
| ကိုနိုင် · Construction worker | `village-final/npc/ko_naing` · [PNG](../assets/packs/village-final/npc/ko_naing.png) | Yellow helmet, work shirt, dark longyi, belt and trowel | Holding trowel | (192, 496) | 72.07% / 3.30% |
| ဦးလှ · Boatman | `village-final/npc/u_hla` · [PNG](../assets/packs/village-final/npc/u_hla.png) | Woven hat, slate clothing, grey moustache and paddle | Holding paddle; baked contact tint | (210, 496) | 64.19% / 6.15% |

## Animation coverage matrix

P1 groups shop and workshop residents with busy player-facing service points. P2 groups specialist destinations. P3 groups schoolchildren and neighborhood residents. The proposed first pilot takes one P1 seller and one P3 schoolchild to cover both anchored and mobile use cases.

| NPC name | Approved sprite | Idle | SE | SW | NE | NW | Occupation art | Missing walk frames | Priority |
| --- | --- | --- | --- | --- | --- | --- | --- | ---: | --- |
| မမြတ် · Mohinga seller | `village-final/npc/ma_myat` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Hands clasped | 24 | P1 |
| ကိုဖုန်း · Carpenter | `village-final/npc/ko_phone` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Hands on hips | 24 | P1 |
| ဦးဇင်းပိုင် · Monk | `village-final/npc/u_zin_paing` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Holding robe | 24 | P2 |
| ကြီးကြီးမို့ · Grocer | `village-final/npc/gyi_gyi_moe` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Hands together | 24 | P1 |
| ကိုရဲ · Tea shop owner | `village-final/npc/ko_ye` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Hands behind back | 24 | P1 |
| လပြည့် · Schoolboy | `village-final/npc/la_pyae` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Standing with backpack | 24 | P3 |
| ဥပျော့ · Playful child | `village-final/npc/u_pyaw` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Open smiling stance | 24 | P3 |
| ဖိုးပြည့် · Farm worker | `village-final/npc/phoe_pyae` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Standing with cloth | 24 | P2 |
| ရတနာ · Schoolgirl | `village-final/npc/yadana` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Standing with hands down | 24 | P3 |
| ဒေါ်သန်း · Grandmother | `village-final/npc/daw_than` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Standing at rest | 24 | P3 |
| ဦးဘိုးအောင် · Fisherman | `village-final/npc/u_boe_aung` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Standing with towel | 24 | P2 |
| ဦးမြင့် · Farmer | `village-final/npc/u_myint` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Hoe on shoulder; baked contact tint | 24 | P2 |
| ဒေါ်ခင် · Vegetable seller | `village-final/npc/daw_khin` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Standing with separate-looking but baked basket | 24 | P1 |
| မနွယ် · Rice restaurant owner | `village-final/npc/ma_nwe` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Holding bowl | 24 | P1 |
| မချို · Snack seller | `village-final/npc/ma_cho` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Holding tray | 24 | P1 |
| ဆရာမသီရိ · Teacher | `village-final/npc/teacher_thiri` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Holding book and pointer | 24 | P2 |
| ကိုနိုင် · Construction worker | `village-final/npc/ko_naing` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Holding trowel | 24 | P2 |
| ဦးလှ · Boatman | `village-final/npc/u_hla` | 1 still | 0/6 | 0/6 | 0/6 | 0/6 | 0 clips · Holding paddle; baked contact tint | 24 | P2 |

**Minimum:** 18 × 4 × 6 = **432 missing NPC walking cels**. The 18 current stills cover the starting idle requirement. Optional artwork is scoped separately: 18 additional interaction-facing stills and 14 four-cel occupation loops, for 74 optional cels. Blink artwork is deferred pending face review. Player rear jog needs eight NE and eight NW cels for each player, **32 total**. Juju uses 320 × 443 at foot (157, 424), Thihan uses 320 × 443 at (151, 426). Both use uniform 0.145 runtime scale. See the exported checklist for the individual order and proposed occupation clips.

## Current runtime audit

| Area | Verified behavior and implementation implication |
| --- | --- |
| Rendering and gait | `VillageNPCs.place` creates one `artItem` per resident and one interaction item. `WorldScenes.createRoad` puts resident art into static furniture. `VillageArt.place` draws the same sprite each frame. `VillageLife.tick` now advances wildlife, so it does not supply resident movement, facing, action state or a gait clock. Older reports on four scripted residents describe the retired atlas system. Both the asset coverage and the current renderer explain the static appearance. |
| Nav, spawns and collision | Registered positions are fixed screen-space ground points converted through the shared world projection. Studio accepts a spawn, with explicit `at` or a linked building’s standing point able to determine initial placement. Resident art uses a 0.26 × 0.26 nonblocking footprint. The shared pathfinder uses spatial buckets, swept segments and radius 0.24. From the approved Farmyard arrival I verified 18/18 NPC interaction destinations reachable and 18/18 current stands valid. Approved map validation passed all 23 checks with zero warnings. This verifies the existing map, not candidate schedules. |
| Depth and occlusion | Residents enter the static depth graph and the existing road viewport culling. World Art already recognizes resident sprites in bridge deck/rail ordering and applies the shared bridge foot projection. A moving resident needs a dynamic depth entry, animated bounds and updated interaction projection, while preserving a stable sort tie-breaker. |
| Dialogue and services | The `npc-<id>` target leads through ordinary approach to resident dialogue. Two lines alternate by saved game day. Current trade checks accept either the associated site or the resident target. Retaining both means a moving actor can yield without moving the shop counter. The economy recognizes a morning Farmyard order customer, suppresses that resident on Village Road and draws their same still at the Farmyard gate. Uncle Ben’s cart and merchant renderer are independent. |
| Time and saves | Morning starts at 06:00, afternoon 12:00, evening 17:00 and night 21:00. Shops are open during morning, afternoon and evening, with the existing morning customer exception. Player saves include time and economy data. Resident positions are reconstructed from the effective map and are absent from save slots. Map edits live in the existing per-area Studio document and version store. |

Source references: [NPC roster and placement](../src/systems/village-npcs.js), [scenes](../src/systems/scenes.js), [wildlife tick](../src/systems/village-life.js), [navigation](../src/systems/world.js), [depth](../src/scenes/depth.js), [world renderer](../src/scenes/world-art.js), [trading](../src/systems/economy.js), [game coordination](../src/main.js), [clock](../src/systems/time.js), [save model](../src/systems/save.js).

## Proposed schedule and movement contract

Use the existing day and phase as the schedule key. Timed variations within a phase should use the existing saved clock. Resolve missed transitions to a valid stand on arrival/reload and preserve the morning Farmyard customer override. Keep existing service hours and access. Until the proper motion frames are available, a resident should stay at a safe static pose. Candidate zones below use existing map IDs and gathering spots. Exact new routes and endpoint offsets require Studio validation before publication.

| Resident | Morning | Afternoon | Evening and night | Allowed movement and service fallback |
| --- | --- | --- | --- | --- |
| မမြတ် | Prepare at `east-mohinga` | Serve at current spot | Serve until night, then rest at rear yard | Shop forecourt only; use current service stand |
| ကိုဖုန်း | Set out timber at `carpenter-workshop` | Workbench and counter | Tidy within workshop lot, then rest off lane | Workshop apron and yard; preserve order desk and delivery |
| ဦးဇင်းပိုင် | Monastery courtyard | Shaded forecourt and garden edge | Return to courtyard/rest spot | Within `west-monastery`; keep stairs and portal clear |
| ကြီးကြီးမို့ | Stock at `east-grocery` | Serve at current spot | Tend existing counter, then close at night | Grocery apron only; current service stand |
| ကိုရဲ | Open kettle at `tea-shop` | Serve, then use side seating if free | Serve until night, then rest behind counter | Tea shop forecourt and side benches; current service stand |
| လပြည့် | Walk from a validated nearby home to school | `schoolForecourt` or `schoolGarden` | Return by short school lane, then rest | School grounds and local lane; school-side stand |
| ဥပျော့ | Play near home garden | Use `southwestLane` verge | Return to garden; rest at night | Residential pocket; keep crossroads and routes clear |
| ဖိုးပြည့် | Head to field verge | `fieldWorkyard` and field margins | Shade beside a field house, then rest | Field-edge loop with no crops, fences or ramps as destinations |
| ရတနာ | Walk to school along the local lane | School garden or forecourt | Return to nearby home, then rest | Same school corridor with separately reserved endpoints |
| ဒေါ်သန်း | Sit near the central shaded lane | Short garden-edge walk | Return to porch-side stand | `centralLane` verge and nearby yard; avoid lane center |
| ဦးဘိုးအောင် | Pond bank or landward river approach | Prepare tackle near the dock approach | Return to shore stand; close at night | Land-only shore zones; preserve fish trade and dock access |
| ဦးမြင့် | Check rice field margins | Trade from current field stand | Return to nearby field house | Field margin and workyard; fixed Field Trade fallback |
| ဒေါ်ခင် | Set out baskets at `village-market` | Serve one step off aisle | Serve until night, then stock or rest behind stall | Market apron and courtyard; preserve current market service |
| မနွယ် | Prep at `east-restaurant` | Serve meals at current spot | Serve until night, then tidy back apron | Restaurant frontage only; current service stand |
| မချို | Wrap snacks at `east-snacks` | Serve at stall | Serve until night, then close | Stall apron only; current service stand |
| ဆရာမသီရိ | Welcome students at `west-school` | Class or school garden | Walk to a school-side yard; rest at night | School lot and short school-lane segment; current dialogue stand |
| ကိုနိုင် | Inspect fence near east lane | Work at a side-yard repair stand | Return to current lane-side stand | East-lane verges; preserve construction dialogue and upgrade access |
| ဦးလှ | Check the mooring from land | Stand near `dockApproach` | Watch river from bank, then rest | Shore apron; stairs, bridge mouths and dock walkway stay clear |

Reserve work/rest slots and a stand off every bridge, portal, door and shop approach. Route only within authored local bounds and through approved waypoints. Reject any proposed path through a protected choke point. The player takes priority. Use peer spacing only for NPC route choices, keeping NPCs passable to players. On conflict, yield to an approved pullout or wait, retry at most twice with staggered backoff, then hold the last valid pose or settle at the service/home fallback outside the camera. An active conversation or pending interaction should hold the actor and its hit target until the dialogue closes.

## World Studio plan

| Control | Existing state | Proposed addition |
| --- | --- | --- |
| Select and place | NPC identity in the asset library, Inspector object picker, click/drag, coordinates, spawn, lock | Keep stable NPC selection. Show evaluated spawn and current target separately. |
| Home and work | Home and associated building ID, service position, spawn | Validate stable home/workplace IDs and resolve local anchors when buildings move. Keep permanent service access markers distinct from the moving dialogue target. |
| Route authoring | Waypoints and allowed area JSON fields, navigation and collision layers, standing and occlusion warnings | Visual area and waypoint handles, computed path and retry overlay, restricted route validation and per-phase destination preview. |
| Pose and timing | Existing lighting/time selector and fixed sprite preview | Direction picker, walk speed, phase schedule, idle/walk/action preview through the shared renderer. Explicit missing-art warnings. |
| Depth and anchors | Existing selection foot cross, footprint, interaction, bridge and portal overlays | Show planted-foot baseline, current cel and source anchor, actor depth slice and bridge contact point. |
| Persistence | Draft history, undo/redo, reload, export/import, Play Draft, versioned local publication | Optional validated NPC settings in the same document, with legacy defaults. No change to publication confirmation or player save format. |

Source references: [Studio Inspector](../dev/world-studio/studio.js), [village document](../src/systems/village-document.js), [validation](../dev/world-studio/validation.cjs).

## Proposed implementation and performance

1. **Pilot.** Once the approved artwork arrives, start with Ko Ye and La Pyae. Add compact metadata for four explicit directions, clip FPS, source crop and per-cel ground anchor. Reuse the player’s movement-to-facing mapping, direction tolerance, distance-based gait phase and reduced-motion rule. Draw approved NPC cels with NPC-specific color and proportion. Keep the current still for stationary fallback.
2. **Routes and interaction.** Use the existing collision and bridge systems, advancing actors on the existing update loop. Keep scheduled coordinates in one lightweight state per resident. Register moving actors once in the dynamic depth input and update their interaction position along with their rendered feet. Preserve shop service checks, morning Farmyard customers, dialogue and placement metadata. Verify held dialogue, doorway clearance, day transitions, and version 31 saves.
3. **Studio and rollout.** Enable developer preview and schema validation, then add NPCs in batches by route density. Cover the market and school first, then field, monastery and shore. Verify loaded drafts and routes before each explicitly approved publication. Add separate occupation clips only after gait, silhouettes, clearance and services pass review.
4. **Performance.** An untrimmed 384 × 512 RGBA cel is 0.75 MiB decoded. Keeping all 432 walk cels and 18 idle cutouts resident would use about 337.5 MiB before GPU/JS overhead. Reuse the existing 33 MiB shared village canvas cache with lazy clip loading and eviction. Size trimmed atlases for the existing 3× close-up and keep mip/variant overhead in the budget. For scale, eight visible actors with seven 192 × 256 cels each would use about 10.5 MiB of decoded RGBA, excluding overhead. These are estimates, not measured memory use.
5. **CPU and accessibility.** Cull offscreen sprites before decoding or assembling draw state. Derive offscreen activity from day and phase, reconstruct the next stand when entering the area, and stagger bounded path replans against a per-frame budget. Preserve a stepped gait in reduced motion and limit decorative gestures. Profile downtown, school and bridge approaches at normal and 3× zoom on desktop and physical iPad, recording frame-time P95, decoded cache residency, path search work and first-animation latency. Treat desktop and tablet results separately.

The shipped files for this phase are audit and artwork handoff deliverables. Phase 5.7.0E.2 requires approval and the commissioned cels.

# Phase 5.7.0D · Player movement and animation

## Findings

- The previous controller used 3.88 logical tiles/s for ordinary movement in every scene and 6.208 tiles/s for an outdoor double-click run. It started and stopped at full speed. Animation depended on fixed speed constants, starting a run reset the gait phase, and short walks could show few poses.
- The previous visual resolver used eight procedural poses when rear run artwork was absent. Rear movement now uses the six-pose walking gait at walking speed. Outdoor ground movement jogs where approved artwork is available. Interaction approaches and carrying use the walk.
- Runtime idle and walk already shared a body rig. The audit found no width scaling change between those states. The imported Animation Pack walks have variable tight artwork bounds, baked-in bags and some flagged review frames. They remain reference artwork. Switching between the rig and drawn jog can still produce pose-dependent silhouette differences.
- The current new-day and save-load paths already recreated transient character motion state. The audit found no separate Day 2 frame or timer fault in the Phase 5.7.0C implementation. Velocity and gait phase now use those same reset paths and the existing render loop.

## Defaults

| Setting | Value |
| --- | ---: |
| Indoor walk | 2.25 tiles/s |
| Outdoor walk and rear fallback | 2.43 tiles/s |
| Outdoor front-quarter jog | 3.20 tiles/s |
| Walk playback at target speed | 9 FPS |
| Run playback at target speed | 11 FPS |
| Acceleration | 18 tiles/s² |
| Deceleration | 24 tiles/s² |

The jog is 1.42 times the indoor walk. Movement retains swept collision and brakes against the remaining route, including distance beyond intermediate waypoints. The gait uses distance plus configured cadence independently of camera zoom. A small directional tolerance avoids flicker near diagonals. An outdoor ground tap requests the jog. Interaction markers continue to approach at a walk. Reduced motion retains the gait.

## Directional coverage

| World direction | Juju idle / walk / run | Thihan idle / walk / run |
| --- | --- | --- |
| SE · front right · +x | Front idle / six articulated poses / eight authored cels | Front idle / six poses / eight mirrored cels |
| SW · front left · +y | Mirrored front idle / six poses / eight mirrored cels | Mirrored front idle / six poses / eight authored cels |
| NE · rear right · −y | Rear idle / six poses / walking fallback | Rear idle / six poses / walking fallback |
| NW · rear left · −x | Mirrored rear idle / six poses / walking fallback | Mirrored rear idle / six poses / walking fallback |

Assets inspected include the [approved character and running references](../assets/references/characters/), runtime idle cutouts and heads, and the imported six-cel walk sets [for Juju](../assets/packs/character/Juju/walk/) and [for Thihan](../assets/packs/character/Thihan/walk/). The four gameplay headings use isometric quarters. The world has no separate straight head-on, straight back or true profile locomotion states.

## Artwork still needed

- **Juju NE and NW outdoor jog.** Eight drawn cels per direction, transparent 320 × 443 PNG, anchor (157, 424), uniform runtime scale 0.145. Match the approved twin ponytails, thanaka, clothes and shoulder bag.
- **Thihan NE and NW outdoor jog.** Eight drawn cels per direction, transparent 320 × 443 PNG, anchor (151, 426), uniform runtime scale 0.145. Keep the approved rounded hair, shirt, waist knot, longyi and shoulder bag. Draw each direction if the bag layout is asymmetric.
- **Optional bag-free indoor walk.** Six drawn cels in each of SE, SW, NE and NW for each character, with matching idle reference. Existing source canvas and clip anchor references are 174 × 238 at (87, 232) for Juju and 165 × 245 at (82, 239) for Thihan. Match the head and hips to the corresponding idle pose. Place the planted sole at the declared ground plane. The current bag-free rig provides all four gameplay directions.
- Authored head-on, straight rear and true profile run sequences would be needed if future gameplay introduces those directions. The approved eight-frame sequences cover the two front quarters.

## World Studio

Open **Character Movement & Animation** in the Inspector. Select a character and direction, choose Idle, Walk or Run, and optionally enable the ground anchor. The preview uses the game renderer and shows frame index, playback rate and target movement pace. Indoor areas disable Run. Rear running requests show **Walking fallback**.

Edit the shared preset or an individual override, then **Save draft**. Room settings inherit My Home settings and apply room-specific values. **Play draft** uses the same tuning for real input and movement. The presets use the existing undo, redo, draft, version and local publication paths. Save slots contain no Studio movement fields.

## Gameplay verification

All 261 automated tests passed across the final runs. The combined run passed 260 and timed out on the cache-bypassing Studio startup test. That test passed when rerun by itself against the same release.

Chromium Play Draft exercised both characters in the four isometric headings, indoors and on Village Road, and inspected the animated gait and bag state. Juju also navigated the Farmyard. The browser completed eight bridge trips covering both characters, both decks and both directions. Travel succeeded between My Home and the Farmyard and between the Farmyard and Village Road in both directions. A second ground click replaced an in-progress destination, and the character reached the bedroom from the living room. Character switching worked in the playable home.

The game completed four Night sleep transitions from Day 1 through Day 5 using playable fixtures. Loads after each overnight restored the saved day, and subsequent keyboard movement rendered multiple walking frames. Touch checks used landscape iPad emulation with reduced motion. Indoor and Farmyard ground taps retained animated gait. Village Road one-finger pan and two-finger pinch reached maximum zoom without moving the character. Device coverage was limited to desktop Chromium and Chromium iPad emulation.

The desktop and emulated iPad samples used the same Village Road camera framing, zoom and 180-frame World Studio sample window, with the movement panel closed. Values are CPU-side draw and frame intervals from Chrome on this host.

| Profile | Before median / P95 draw | After median / P95 draw | Before → after median frame interval |
| --- | ---: | ---: | ---: |
| Desktop | 5.9 / 6.4 ms | 6.2 / 7.7 ms | 16.7 → 16.7 ms |
| Landscape iPad emulation | 9.7 / 15.8 ms | 8.6 / 11.3 ms | 16.7 → 16.7 ms |

These are short samples on the development host. The feature draws from the existing runtime texture cache and image registry.

## Changed files

- Game entry and controller: `index.html`, `src/main.js`, `src/entities/characters.js`, `src/entities/character-visuals.js`, `src/systems/movement-settings.js`.
- World and area documents: `src/systems/area-layout.js`, `src/systems/village-document.js`.
- Studio: `dev/world-studio/index.html`, `dev/world-studio/studio.js`, `dev/world-studio/studio.css`, `dev/world-studio/validation.cjs`.
- Verification: `tests/characters.cjs`, `tests/world-studio-areas.cjs`, `tests/world-studio-browser.cjs`.
- Project notes: `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `TEST_REPORT.md` and this report.

## Focused bridge visual verification

Close-up playback exposed a height mismatch on both bridges. Navigation used a straight line between the mouths, and the renderer used the same line for the feet. That put the player’s ground ring below parts of the painted arched decks even though the deck and foreground rail were drawn in the correct order.

The shared renderer now maps the original navigation point onto the painted deck surface. The profile rejoins the existing landing anchors, scales with the bridge, and maps lateral movement into the planks. The player, current-character ring, contact shadow, and resident sprite share that rendered foot position. A ground click on the visible deck maps back to the existing walkable route. The bridge art, rails, world coordinates, navigation and versions are reused.

The targeted regression covers both bridge surfaces, landing continuity, scale, lateral placement, deck click mapping, and continuous routes in both directions. The gameplay capture checks the deck, actor, foreground rail render order and the foot anchor while crossing. Testing used a disposable server and browser profile.

Recorded all eight character/bridge/direction combinations at 1× and about 1.95×. The 16 clips ran 12.0–15.1 seconds at gameplay speed. Across 2,107 sampled mid-deck frames, the actor used the calibrated anchor and the foreground rail followed the actor. Clicking the lower bridge’s visible midspan routed Juju to its existing walkable center.


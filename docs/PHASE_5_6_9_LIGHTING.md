# Phase 5.6.9 · Dynamic lighting and atmosphere

Village Road, the Farmyard, and My Home draw lighting through the same Canvas 2D camera and clock. The original daytime artwork provides the base palette. Dawn adds low sun and narrow mist banks. Golden hour warms ground and walls as shadows lengthen. At night, moonlit ambient color preserves silhouettes, and warm light marks the existing lanterns, windows, and rooms.

## Clock and rendering

`WorldLighting.sample` interpolates the palette, sunlight, mist, lamp, shadow and water parameters from in-game minutes. The live presentation blends a phase step over 1.45 seconds. A save or scene loads the current game time, and travel carries the same lighting with it. The existing clock, day phases, merchant hours, and bedtime keep their timing. The renderer handles lighting without persisting a separate time or lighting state.

| Anchor | Treatment |
| --- | --- |
| 05:00 · Dawn | Light mist around the pond, stream and horizon, softly warmed ground and longer shadows |
| 07:00 · Morning | Mist recedes, sunlight brightens and lamps fade |
| 10:00 · Daytime | Bright vegetation and water, short shadows, minimal tint |
| 16:00 · Late afternoon | Increasing warmth and directional shadows |
| 17:30 · Golden hour | Warm sunlight and stronger water highlights |
| 18:45 · Evening | Cooling terrain and gradually visible lamps |
| 20:00 · Night | Cool ambient outdoors, warm room lighting indoors, localized dock and market lighting |

Light pools and water accents draw with the camera transform before depth-sorted artwork. Thin facade masks illuminate only the authored window and lamp openings within the sprite. The final color pass uses Canvas multiply and localized screen blending on the world canvas. Gameplay feedback and the DOM HUD, menus, inventory, and dialogue sit outside that pass.

| Scene | Local sources and occlusion |
| --- | --- |
| Village Road | Four existing freestanding lanterns at the market, home gate, and dock. Six spill zones at existing shop lamps and market gate lanterns, with roughly 57–65 world-unit radii. Seven house sprite templates use masked openings. Available view bounds cull lights and cast shadows |
| Farmyard | The existing cottage window mask stays confined to visible openings. Pond highlights follow the current water outline. The installed coop can be viewed and used from outside |
| My Home | The existing living-room wall lamp, bedside lamp, and kitchen wall lamp provide amber illumination. Floor light is clipped to each room’s projected footprint. The bathroom and laundry receive warm ambient light from the same interior palette |

The pond, stream and river accents use the existing water clip. The dock uses a narrow broken reflection that remains in the river. The stylized player contact shadow stays at its original foot anchor. Lightweight directional and contact shading supplements NPCs and animals while preserving their approved poses. Buildings and vegetation retain their painted grounding, with a low-opacity directional accent at low sun. Reduced motion freezes ripples and other optional movement while preserving essential light, window brightness, and shadows.

## Developer preview

Open [dev/lighting.html](../dev/lighting.html) through the local game server. It loads the production renderer with a separate scene fixture and offers preset buttons, a time slider, a lighting toggle, a room selector, ambient motion, and a 12-second full-day cycle. The preview leaves saved games untouched and has no controls in the playable UI. A WebM recording captures the full preview cycle.

## Verification and performance

The complete suite passed **203/203 before** and **209/209 after** implementation. Final coverage adds clock interpolation, midnight wrapping, reduced motion, world-space culling, water clipping, UI isolation, and v28 save-backed time in Village Road, Farmyard, and My Home.

Playable desktop Chrome verified the actual phase controls, save reload in Morning and Night, real portal travel from Village Road through Farmyard into My Home, room views, overview, and 3× maximum zoom. The HUD style stayed unchanged. Chrome iPad emulation verified one-finger pan, two-finger pinch, fixed HUD and unchanging world coordinates for the same visible lantern. Chrome also verified reduced motion and recorded the isolated developer cycle. Physical iPad and Safari were outside this verification run.

Headless Chrome, 1440 × 900. Rendering CPU samples include the background, terrain and world objects. The lighting pass column measures the ground and final compositing portions.

| Metric | 5.6.8 normal | 5.6.9 normal day | 5.6.8 overview | 5.6.9 day overview | 5.6.9 night overview |
| --- | ---: | ---: | ---: | ---: | ---: |
| Median frame interval | 16.7 ms | 16.7 ms | 16.7 ms | 16.6 ms | 16.7 ms |
| 95th-percentile frame interval | 17.0 ms | 17.7 ms | 17.0 ms | 17.6 ms | 17.8 ms |
| Median scene draw | 1.1 ms | 1.4 ms | 1.5 ms | 2.1 ms | 1.7 ms |
| Median lighting pass | — | 0.1 ms | — | 0.1 ms | 0.1 ms |
| Lighting stamp memory | — | 48 KiB | — | 48 KiB | 64 KiB |

The four 64 × 64 procedural stamps allocate lazily. The phase adds no full-resolution render target. The shared sprite cache stayed at about 27.57 MiB under normal framing and 32.67 MiB at daytime overview. The overview terrain cache stayed at about 26.51 MiB, plus 4.43 MiB for the existing far-water margin.

## Artwork limits and changes

The approved master village composition and house reference guided the palette. No separate approved lighting reference image was identified. All 11 quarantined lighting assets and the held flowing-river sprite stayed out of runtime requests. Lantern art with baked amber panes still shows that base color in daytime. The scene has no playable chicken coop interior. Bathroom lighting uses the house’s ambient illumination.

Changed files include `src/scenes/world-lighting.js`, `src/scenes/world-art.js`, `src/scenes/village-art.js`, `src/scenes/outdoor-art.js`, `src/systems/village-life.js`, `src/main.js`, `index.html`, and `styles.css`. Developer tooling lives in `dev/lighting.html`, `dev/lighting.css`, and `dev/lighting.js`. Tests are in `tests/lighting.cjs` and `tests/day1.cjs`. The roadmap, tasks, changelog, and test report reflect the phase.

[Phase 5.6.9A](PHASE_5_6_9A_NIGHT_LIGHTING.md) revises the nighttime palette, residential windows, lanterns and reflections. Phase 5.7.0 awaits visual approval of the revision.

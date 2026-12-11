# Phase 5.6.9A · Night lighting and warm village atmosphere

The game uses the revised soft pass. The [developer comparison](../dev/lighting.html) offers A (previous 5.6.9), B (revised soft) and C (revised cinematic). All three use the same game renderer and clock values. Preview controls are isolated from saves and the playable HUD.

## House and lantern treatment

- Reviewed 21 village homes, two field houses and the My Home cottage against their approved sprite or projected geometry. Seven village house templates use individually positioned window and doorway masks. Eighteen village homes and the west field house show warm light with varied intensity. Four are dark by design. The field-house template has a usable opening and a landing, but its closed wall and small window limit the visible effect.
- The cottage retains its existing window mask, including shutter and eave occlusion. The porch landing receives a localized pool. The cottage door is painted closed. Lamp pools in the bedroom, living room and kitchen use the visible fixtures and clip to the projected rooms.
- The four existing freestanding lanterns and the painted fixtures at the market gate, selected shops and lower bridge have localized cores and nearby spill. The upper bridge has no lantern in its artwork and uses moonlight.
- A cool ambient palette and soft directional moonlight separate the ground, foliage, roofs and bridges. Characters retain their artwork and grounded contact shadows, with a short directional night shadow. The pond, stream and main river use broken cool accents. Warm streaks at the dock and lower crossing share the existing water clips.
- The existing clock still drives the 1.45-second phase blend. Lighting, actors and scenery share world coordinates. A bounded compositing layer draws warm masks after ambient shading and subtracts nearer sprite silhouettes in draw order. All art remains in its existing files. All 11 quarantined lighting assets stayed excluded.

## Verification

The full baseline passed **209/209** and the revision passed **213/213**. The four new cases cover the actual residential anchor catalogue, continuous night activation, pan and zoom alignment and scene isolation, and clipped reflections with reduced motion.

Desktop Chrome exercised the live phase controls and Night reload, Village Road to Farmyard to My Home travel, walk, pan, overview and 3× zoom. The HUD styles stayed fixed. Chrome iPad emulation exercised one-finger pan, two-finger pinch and stable light positions without an accidental world action. Physical iPad and Safari were outside this run. The developer comparisons produced distinct renderings with no save writes. The playable run recorded zero missing asset requests, quarantined asset requests or browser errors.

Village and room captures use the running game’s renderer with a fixed review framing. The gameplay recording shows the live canvas while the player walks, pans and zooms.

## Performance

Measured in headless desktop Chrome at 1440 × 900. Each same-session sample contains 103 frames after warmup. Draw time includes terrain, sprites and the full lighting pass. The published 5.6.9 median frame interval was 16.6–16.7 ms.

| Night view | Median frame | P95 frame | Median scene draw | P95 scene draw |
| --- | ---: | ---: | ---: | ---: |
| Previous pass, overview | 16.6 ms | 17.4 ms | 1.5 ms | 1.9 ms |
| Revised soft pass, overview | 16.7 ms | 17.3 ms | 4.4 ms | 4.7 ms |
| Revised soft pass, normal | 16.7 ms | 17.5 ms | 2.5 ms | 2.9 ms |

The revised pass adds 2.9 ms of median CPU draw work at overview in the same-session comparison. Lighting memory was about 2.14 MiB at overview, including a reusable 720 × 450 emissive layer, up to 40 cached alpha-masked moon highlights and the pooled stamps. Existing overview sprite memory was about 32.65 MiB in both passes.

## Changed files

- Runtime · `index.html`, `src/scenes/night-lighting.js`, `src/scenes/world-lighting.js`, `src/scenes/world-art.js`, `src/scenes/village-art.js`
- Developer preview · `dev/lighting.html`, `dev/lighting.js`
- Tests · `tests/lighting.cjs`, `tests/day1.cjs`
- Documentation · `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `TEST_REPORT.md`, `docs/PHASE_5_6_9_LIGHTING.md`, this report

Phase 5.7.0 awaits visual approval of Phase 5.6.9A.

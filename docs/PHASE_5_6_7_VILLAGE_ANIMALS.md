# Phase 5.6.7 · Animals, Wildlife and Living Village

The village now has 27 animals across its residential lanes, gardens, pond, fields, stream and river. Five cats and dogs have individual friendship records. Village wildlife uses the existing camera, navigation, depth ordering, water geometry and texture cache. The 104 × 94 tile layout, Lucky, the owned coop, and fishing still use their existing systems.

## Approved artwork

The manifest and registry agree on 20 distinct 384 × 384 RGBA PNGs with provisional source anchors at [192, 368]. Chrome decoded all 20. Fully transparent pixels covered 52.8–95.3% per image, with transparent corners throughout. The roster and gameplay review found clean cutouts with no checkerboard or obvious background glow. Runtime PNGs match the original files byte for byte.

| Classification | Assets |
| --- | --- |
| Validated static sprites | `cat_white`, `cat_orange`, `cat_calico`, `dog_tan`, `dog_spotted`, `rooster`, `hen`, `chick`, `duck_white`, `duck_brown`, `duckling`, `cow`, `buffalo`, `goat`, `bird_blue`, `bird_brown`, `butterfly_blue`, `butterfly_yellow`, `fish_gold`, `fish_silver` |
| Validated sequences | Zero |
| Reference only | `preview.jpg`. The README and manifest provide asset metadata |
| Defective source images | Zero observed among the 20 approved PNGs |
| Missing artwork | Directional walk and resting poses for ground species, feeding and reaction sequences for the cats and dogs, pecking for poultry, swimming for ducks and fish, flight frames for birds and butterflies, and a solid-white village dog variant |

Pip is the approved predominantly white dog with brown spots. Cats and dogs remain in their illustrated sitting poses. Livestock and perched birds hold their illustrated poses. Ground widths range from 10 units for chicks to 82 for the buffalo. Sampling the visible alpha crop and holding its aspect ratio preserves the source proportions. Butterflies drift around their habitat points by day, and fish drift beneath a clip of the actual water geometry. Reduced-motion settings hold those positions still. Birds and butterflies appear in the morning and afternoon. The supplied pack has no authentic animation sequences to record.

## Interactions and saves

Both players approach a reachable position before opening the panel. Each village pet allows Pet +2, Feed +5 and Play +3 once per in-game day. The 0–100 friendship meter persists without decay. Feeding spends one freshwater fish for a cat or one Dog Food for a dog, taken from the active character’s bag. The existing save transaction commits the food and friendship together. A missing item, repeated action or full friendship leaves the bag intact. Version-28 saves add an empty friendship record on load.

## Verification

- Automated tests passed **196/196 before** and **198/198 after**. New coverage includes the full roster, source mappings, approaches and hit bounds, fixed ground sprites, water habitats, reduced motion, food use, caps, daily limits and version-28 saves. Existing tests passed for both bridges, the market, school, monastery, My Home portal, river dock, resident routes, Lucky, fishing, the chicken coop and camera gestures.
- Playable desktop Chrome verified approach, disabled feeding without food, Pet and Play, fish and Dog Food consumption, a shared daily limit across Juju and Thihan, save and reload, and renewed eligibility the next day. Pearl reached 15/100 and Tamarind reached 5/100. Exactly two fish and one Dog Food were consumed across the successful feeds. The wallet remained 500 coins.
- Chrome iPad emulation verified that drag and pinch leave the pet panel closed and that a deliberate zoomed tap opens it. Physical iPad and Safari were outside this test run. Chrome reported zero JavaScript errors and zero failed asset requests.

## Performance

Headless Chrome, 1440 × 900, with 99 frame samples at each framing. Animal time is the mean measured CPU time for the shared wildlife tick plus visible wildlife selection. Texture sizes are estimated decoded canvas bytes.

| Metric | 5.6.6 normal | 5.6.7 normal | 5.6.6 overview | 5.6.7 overview |
| --- | ---: | ---: | ---: | ---: |
| Median frame interval | 16.6 ms | 16.7 ms | 16.6 ms | 16.7 ms |
| 95th-percentile frame interval | 17.6 ms | 17.3 ms | 18.2 ms | 17.5 ms |
| Median scene draw time | 1.1 ms | 0.8 ms | 0.9 ms | 1.0 ms |
| NPC texture memory | 0.80 MiB | 0.80 MiB | 1.06 MiB | 1.06 MiB |
| Approved animal textures | — | 17 / 0.67 MiB | — | 20 / 0.74 MiB |
| Animal tick and visible selection | — | 0.004 ms | — | 0.007 ms |
| Peak visible time-dependent animals | — | 8 | — | 9 |

The house requested zero village animal textures. In the village, the normal view requested 17 unique animal PNGs and the overview reached 20. Eighteen ground animals use static scenery culling. Nine time-dependent animals are eligible during daytime, and four fish remain eligible at night. The overview used 32.67 MiB in the shared sprite cache. The existing cache budget rose from 32 to 33 MiB to retain the approved animal textures at close-up resolution. Phase 5.6.6 did not report separate legacy wildlife memory.

## Files

- World and interactions: `src/systems/village-life.js`, `src/systems/village-layout.js`, `src/systems/scenes.js`, `src/systems/save.js`, `src/main.js`
- Rendering and panel presentation: `src/scenes/village-art.js`, `src/scenes/village-terrain.js`, `src/scenes/world-art.js`, `village.css`, `index.html`
- Tests and records: `tests/day1.cjs`, `tests/village-assets.cjs`, `ROADMAP.md`, `TASKS.md`, `CHANGELOG.md`, `TEST_REPORT.md`, and this report

Phase 5.6.8 is awaiting visual and gameplay approval.

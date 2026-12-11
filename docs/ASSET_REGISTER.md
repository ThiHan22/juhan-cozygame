# Asset register

## Phase 5.6.2A Asset Repair V3

The existing developer preview now compares the original, supplied V3 and reviewed sprite. The [repair report](PHASE_5_6_2A_ASSET_VALIDATION.md) records decisions, provisional bridge contacts and the approved layout reference.

## Phase 5.6.2 final village sprites

The staged sprites extend the existing registry via `assets/packs/village-final/catalog.js`. The [developer preview](../dev/village-assets.html) loads that extension and displays verified PNGs, references and quarantined source images by status. The [validation report](PHASE_5_6_2_ASSET_VALIDATION.md) records per-pack results, provisional anchors, pending artwork fixes and texture budgets.

## Phase 5.1 artwork packs

The four supplied Character, Animation, Environment and Farming packs are indexed by `assets/packs/catalog.js`. The catalog contains 695 artwork entries backed by 506 distinct original image files. The 184 animation-pack PNGs reuse their byte-identical Character-pack files. The original manifests, clip timings, pivot hints, source coordinates and review flags are available alongside the assets. Crop, equipment and recipe proposals are stored in `assets/packs/farming/gameplay_config.json` for their later phases.

Regenerate the catalog from a directory containing the four original ZIPs with `python3 dev/tools/import-visual-packs.py /path/to/packs` using Pillow. The importer verifies source dimensions and measures each image’s visible bounds. Renderer pivots are relative to the visible character or object. Legacy village resident art is indexed alongside the new categories because the four packs have no resident character sprites.

Browsers load sprites when they’re used. The renderer accepts transparent sprite entries. Concept sheets, catalogs and opaque panoramas are classified for reference or scenery use. Buildings, furniture, props, crop stages, production, food and icon artwork are indexed for later placement. Their collision footprints and installed dimensions require review in those phases.

| Asset | File path | Scene | Purpose | Interaction | Visual states | Animation | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Myanmar art references | `assets/references/myanmar/` | All | House exterior is the master reference, supported by eight detail sheets | Reference | Architecture, materials, rooms and landscapes | None | Archived |
| Stylized tropical atlas | `assets/environment/stylized-tropical-atlas.png` | Farmyard / road | Eight foliage mesh renders reused across both maps | Trunk collision with a separate harvest action on producing plants | Transparent 1024 × 512 PNG | Subtle wind and shared day-night tint | Implemented |
| Gathered fruit, flowers and bamboo | `src/scenes/plant-resource-art.js` | Farmyard / road / inventory | Seven separate cached Canvas sprites | Pick attached or fallen resources and see the same sprites in the shoulder bag or in hand | Fresh, harvested, fallen and expired | Canopy sway, collection pose and floating quantities | Implemented |
| Earlier photographic foliage | `assets/environment/tropical-atlas.png` | Art archive | Prior image comparison | Reference | Transparent sprite atlas | None | Archived |
| Material and architecture modules | `src/scenes/myanmar-materials.js`, `myanmar-village.js`, `myanmar-interior.js` | House / farmyard / road | Teak, bamboo, fabric, concrete, zinc roofs, veranda, rooms and props | Existing gameplay footprints | Lit and shaded surfaces, shutters and furniture | Existing lighting and room poses | Implemented |
| Character references | `assets/references/characters/01-original-character-design.png`, `02-emotion-and-activity-sheet.png`, `03-rendering-reference.png` | Design | Primary identity, activity guide, and comparison reference | Reference | Original PNGs | Archived | Supplied |
| Juju and Thihan | `assets/packs/character/`, `assets/characters/{juju,thihan}/` | House, farmyard and village | Playable actors and portraits | Existing activities | Transparent directional and activity sprites with shared world anchors | Authored outdoor walks and activity frames, still poses and compatible fallbacks | See [character design](CHARACTER_DESIGN.md) |
| Isometric interior and furniture | `src/scenes/world-art.js` | House | Four-room home, chores and storage | Mixed | Cluttered, partly clean and clean | Existing task effects | Existing |
| Animated Sweet Home cover | `src/scenes/cover.js`, `src/entities/characters.js` | Title screen | Existing cottage and couple | Main menu | Hand-holding, leaning and embrace | Procedural blink, breathing and flowers | Temporary affection poses |
| Opening illustrations | `src/scenes/cover.js` | Story | Wedding, road, arrival and shared dream | Next or Skip | Four scenes and a chapter card | Procedural arch, costumes and luggage | Dedicated cutscene illustrations pending |
| Day and night | `src/systems/time.js`, `src/scenes/cover.js`, `src/scenes/world-art.js` | World and overnight | Period icons, lamp, window lighting and dawn | Shared sleep | Four periods and three overnight cards | Palette blend, stars and clouds | Implemented prototype |
| Music and ambience | `src/systems/audio.js` | Title and world | Audio mixer | Settings | Separate music, effects and ambience | Synthesized arpeggio and outdoor cues | Temporary audio |
| Cottage and porch | `src/scenes/outdoor-art.js` | Farmyard | Home exterior, flowerpots and entrance | Door marker | Daylight, warm windows at night | Clock-based lighting | Implemented prototype |
| Dynamic farmland | `src/scenes/world-art.js`, `src/scenes/crop-art.js` | Three farmyard fields | Cultivation and Build Mode | Clear, till, plant, water, harvest or inspect | Meadow grass, cleared scuffs, furrows, watered soil, crop stages and harvested root marks | Subtle plant sway | Implemented |
| Field obstructions and clearing tools | `src/scenes/outdoor-art.js`, `src/entities/characters.js` | Farmyard | Clear land and collect materials | Hands, sickle, hammer and axe | Canvas grass, branches, stone and stump, with matching poses | Swing, gather and material feedback | Implemented |
| Expanded farm landscape | `src/scenes/outdoor-art.js`, `assets/environment/stylized-tropical-atlas.png` | Farmyard | Meadow, fields and supported outdoor routes | Pan, walk and explore | Textured grass, existing tropical sprites, timber houses, wildflowers and dirt paths with soft shadows | Water ripples and foliage sway | Implemented |
| Pond | `src/scenes/outdoor-art.js`, `src/systems/scenes.js` | Farmyard | Water, rocks, reeds, lotus and fishing deck | Clickable pond outline, labeled marker and two-action HUD | Day and night tints | Ripples, bobber, fish silhouette and splashes | Implemented prototype |
| Seed shed and Main Storage | `src/scenes/world-art.js` | Farmyard | Seed supplies and shared storage | Separate overlays | Seed stock shown in overlay | None | Implemented prototype |
| Damaged and repaired storage shed | `src/scenes/world-art.js` | Farmyard | Supplies and repair | Inspect, collect the starter kit, or mend | Cracked wood and worn roof, clean repaired state | Shared repair effect | Implemented |
| Repair supplies | `src/scenes/merchant-art.js`, `src/entities/characters.js` | Shop and farmyard | Hammer and nails | Buy or collect | Shared gear and illustrated parts | Looping hammer pose and wood chips | Implemented |
| Doghouse | `src/scenes/outdoor-art.js` | Farmyard | Repair milestone and Lucky’s future spot | Inspect or repair | Damaged and repaired | Repair effect | Implemented |
| Fence and open gates | `src/scenes/outdoor-art.js`, `src/scenes/world-art.js` | Farmyard / road | Property edge and exits | Travel and fence repair | Open gate, damaged and repaired rail | Repair effect | Implemented |
| Weeds, branches and stones | `src/scenes/outdoor-art.js` | Farmyard | Cleanup and repair resources | Pull or collect | Present or cleared | Pickup effect | Implemented prototype |
| Paths, foliage and wildlife | `src/scenes/outdoor-art.js`, `src/scenes/world-art.js` | Farmyard / road | Ambient countryside details | Decorative | Day and night tints | Leaves, butterflies and birds | Implemented prototype |
| Cart pullout and road signs | `src/scenes/outdoor-art.js` | Farmyard and Village Road | Farm trading stop and village approach | Visit or inspect | Parked cart area and route sign | None | Implemented |
| Day 1 cleaning objects | `src/scenes/world-art.js` | House | Rubbish, bin, dust, stains, furniture | Clean or dispose | Dirty, clean, disorganized, arranged | Fade, particles, sparkles | Implemented prototype |
| Fullscreen sink, reusable plates and tools | `index.html`, `styles.css`, `src/scenes/dishes.js` | Kitchen close-up | Interactive washing | Select, soap, scrub, rinse, rack | Plate colors, per-plate stain and soap layers | Bubbles, water, rack bounce | Implemented prototype |
| Fishing rod and fish | `src/entities/characters.js`, `src/scenes/world-art.js`, `src/ui/pond.js`, `src/ui/panels.js` | Farmyard and shoulder bags | Rod drawing, shed discovery icon and cast feedback | Discover, cast and reel | Undiscovered, casting, waiting, bite, catch or empty hook | Cast pose, line, bobber, splash and progress bar | Implemented prototype |
| Lucky, brown stray and pet props | `assets/packs/character/Lucky/poses/`, `assets/pets/` | Farmyard, rescue and pet profile | Original supplied pet art | Rescue, pet, feed, play, follow and repair | Eight new Lucky poses, existing stray and prop atlases | Ground-anchored poses with scene motion. The stray retains its authored clips | See [Lucky’s asset notes](LUCKY_CHARACTER.md) |
| Pet source sprites | `assets/references/pets/` | Art archive | Three original RGBA sheets preserved byte for byte | Reference | Lucky, stray and prop sheets | Atlas extraction via `dev/tools/extract-lucky-sprites.py` | Archived |
| Living village | `assets/environment/village/manifest.js` | Village Road | Ground-anchored building, scenery, resident and wildlife frames | Three landmark actions | Phase-based window and lantern light | Ambient route and pose changes | Supplied artwork integrated |
| Limestone horizon | `assets/environment/village/horizon.webp` | Home Farm | Hpa-An-inspired painted scenery | None | Existing world tint | Anchored in the shared world canvas | Supplied artwork integrated |
| Village rice-field panorama | `assets/environment/village/road-panorama.webp` | Village Road | Compressed from the supplied landscape under `assets/references/village/` | None | Existing world tint | World-anchored, with feathered edges and lazy loading | Supplied artwork integrated |
| Uncle Ben, cart and shop illustrations | `src/scenes/merchant-art.js`, `src/scenes/world-art.js` | Farmyard and shop | Daytime visitor and trade | Playable | Arriving, parked and departing | Procedural walking and rolling wheels | Canvas art implemented |
| Mr. Oliver | `src/scenes/chapter-art.js` | Farmyard | Landlord actor and portrait | Meet and pay rent | Visiting, absent | Temporary canvas artwork | Implemented |
| Chapter evening | `src/scenes/chapter-art.js` | Farmyard at night | Ending with Juju, Thihan and adopted Lucky | Story dialogue | Lit cottage and family seating | Warm windows and ambient animation | Existing world art with temporary poses |
| Shared poses | `src/entities/characters.js`, `src/main.js` | World | Approach, hold hands, hug, sit and play together | Relationship menu | Shared poses and heart feedback | Temporary coordinated animation | Dedicated illustrated keyframes pending |
| Rice Mill | `src/scenes/outdoor-art.js`, `src/systems/scenes.js` | Workyard | Installed production machine | Catalog and inspection | Roadside counter and installed mill with hopper and sack | Shared lighting | Implemented |
| Town assets | Pending | V2 Phase 3 | Town map and storefronts | Planned | To be designed | To be designed | Planned |

The household update adds procedural basin and garment art, cooking board and pot art, three color variations per protagonist, the enamel refrigerator, visible dishes on the dining table, the outdoor clothesline, and a roadside cart. Custom washing and wringing frames, ingredient handoffs and eating gestures remain art production work. Uncle Ben and the shop products use local canvas illustrations.

## Myanmar production artwork

Four original 1536 × 1024 RGBA sheets are archived under `assets/references/production/`. The generated `assets/production/manifest.js` references clean, grounded sprites in four runtime atlases. Rice, poultry, pressing and kitchen sheets furnish the shop, production stations, crops, livestock, storage and recipe book. Rebuild the atlases using `python3 dev/tools/extract-production.py` with Pillow.

The supplied transparent sheet at `assets/references/inventory/shoulder-bags-and-storage.png` provides the eight cropped PNGs in `assets/inventory/`. The same level artwork appears on the Inventory meters, Upgrade Center previews, compatible character poses and the garden storage box.

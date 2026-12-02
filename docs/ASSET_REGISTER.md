# Asset register

| Asset | File path | Scene | Purpose | Interaction | Visual states | Animation | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| House reference | `references/house-reference.webp` | House / all | Palette, furniture proportions and isometric composition | Reference | Original game composition | None | Existing |
| Character references | `assets/references/characters/01-original-character-design.png`, `02-emotion-and-activity-sheet.png`, `03-rendering-reference.png` | Design | Primary identity, activity guide, and comparison reference | Reference | Original PNGs | Archived | Supplied |
| Juju and Thihan | `assets/characters/{juju,thihan}/idle/`, `emotions/`, `activities/` | All | Standalone cutouts, raster heads and 12 portraits per character | Playable | Individual transparent PNGs | Existing canvas rig uses procedural motion | See [character design](CHARACTER_DESIGN.md) |
| Isometric interior and furniture | `src/scenes/world-art.js` | House | Four-room home, chores and storage | Mixed | Cluttered, partly clean and clean | Existing task effects | Existing |
| Animated Sweet Home cover | `src/scenes/cover.js`, `src/entities/characters.js` | Title screen | Existing cottage and couple | Main menu | Hand-holding, leaning and embrace | Procedural blink, breathing and flowers | Temporary affection poses |
| Opening illustrations | `src/scenes/cover.js` | Story | Wedding, road, arrival and shared dream | Next or Skip | Four scenes and a chapter card | Procedural arch, costumes and luggage | Dedicated cutscene illustrations pending |
| Day and night | `src/systems/time.js`, `src/scenes/cover.js`, `src/scenes/world-art.js` | World and overnight | Period icons, lamp, window lighting and dawn | Sleep or midnight | Four periods and three overnight cards | Palette blend, stars and clouds | Implemented prototype |
| Music and ambience | `src/systems/audio.js` | Title and world | Audio mixer | Settings | Separate music, effects and ambience | Synthesized arpeggio and outdoor cues | Temporary audio |
| Cottage and porch | `src/scenes/outdoor-art.js` | Farmyard | Home exterior, flowerpots and entrance | Door marker | Daylight, warm windows at night | Clock-based lighting | Implemented prototype |
| Eight raised plots | `src/scenes/crop-art.js`, `src/systems/farm.js` | Farmyard | Cultivation | Tend or inspect | Packed, tilled, dry, damp and five crop stages with crop-specific drawings | Subtle plant sway | Implemented |
| Pond | `src/scenes/outdoor-art.js`, `src/systems/scenes.js` | Farmyard | Water, rocks, reeds and lily pads | Clickable pond outline, labeled marker and two-action HUD | Day and night tints | Ripples, bobber, fish silhouette and splashes | Implemented prototype |
| Seed shed and harvest basket | `src/scenes/world-art.js` | Farmyard | Seed supplies and basket storage | Separate overlays | Seed stock shown in overlay | None | Implemented prototype |
| Damaged and repaired storage shed | `src/scenes/world-art.js` | Farmyard | Supplies and repair | Inspect, collect the starter kit, or mend | Cracked wood and worn roof, clean repaired state | Shared repair effect | Implemented |
| Repair supplies | `src/scenes/merchant-art.js`, `src/entities/characters.js` | Shop and farmyard | Hammer and nails | Buy or collect | Shared gear and illustrated parts | Looping hammer pose and wood chips | Implemented |
| Doghouse | `src/scenes/outdoor-art.js` | Farmyard | Repair milestone and Lucky’s future spot | Inspect or repair | Damaged and repaired | Repair effect | Implemented |
| Fence and open gates | `src/scenes/outdoor-art.js`, `src/scenes/world-art.js` | Farmyard / road | Property edge and exits | Travel and fence repair | Open gate, damaged and repaired rail | Repair effect | Implemented |
| Weeds, branches and stones | `src/scenes/outdoor-art.js` | Farmyard | Cleanup and repair resources | Pull or collect | Present or cleared | Pickup effect | Implemented prototype |
| Paths, foliage and wildlife | `src/scenes/outdoor-art.js`, `src/scenes/world-art.js` | Farmyard / road | Ambient countryside details | Decorative | Day and night tints | Leaves, butterflies and birds | Implemented prototype |
| Cart bay and road signs | `src/scenes/outdoor-art.js` | Merchant road | Merchant bay and town barrier | Visit or inspect | Cart stop and locked town road | None | Implemented |
| Day 1 cleaning objects | `src/scenes/world-art.js` | House | Rubbish, bin, dust, stains, furniture | Clean or dispose | Dirty, clean, disorganized, arranged | Fade, particles, sparkles | Implemented prototype |
| Fullscreen sink, six dishes and tools | `index.html`, `styles.css`, `src/scenes/dishes.js` | Kitchen close-up | Interactive washing | Select, soap, scrub, rinse, rack | Color and shape per dish, stain and soap layers | Bubbles, water, rack bounce | Implemented prototype |
| Fishing rod and fish | `src/entities/characters.js`, `src/scenes/world-art.js`, `src/ui/pond.js`, `src/ui/panels.js` | Farmyard and basket | Rod drawing, shed discovery icon and cast feedback | Discover, cast and reel | Undiscovered, casting, waiting, bite, catch or empty hook | Cast pose, line, bobber, splash and progress bar | Implemented prototype |
| Lucky and rescue stray | `src/scenes/lucky-art.js` | Farmyard and rescue | Original small terrier actor and warm story artwork | Rescue, pet, feed and follow | Independent dog and bowl art | Procedural motions | See [Lucky’s asset notes](LUCKY_CHARACTER.md) |
| Uncle Ben, cart and shop illustrations | `src/scenes/merchant-art.js`, `src/scenes/world-art.js` | Merchant road and shop | Evening visitor and trade | Playable | Arriving, parked and departing | Procedural walking and rolling wheels | Canvas art implemented |
| Lucky | Pending | Farmyard | Future companion | Planned | Idle, walk, rest and reactions | Pet interactions | Planned |
| Town assets | Pending | Chapter 2 | Town map and storefronts | Planned | To be designed | To be designed | Planned |

The household update adds procedural basin and garment art, cooking board and pot art, three color variations per protagonist, the enamel refrigerator, visible dishes on the dining table, the outdoor clothesline, and a roadside cart. Custom washing and wringing frames, ingredient handoffs and eating gestures remain art production work. Uncle Ben and the shop products use local canvas illustrations.

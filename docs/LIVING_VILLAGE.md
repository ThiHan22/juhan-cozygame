# Living Myanmar village

Follow **Road to Village** from the farmyard. The expanded Village Road uses the existing Canvas projection and collision surface. The walkable map is 44 × 30 tiles, twice the area of the former 30 × 22 lane. The original gate, dirt road and renewable plant IDs carry forward. Side paths connect 12 homes and small residential gardens. Open meadow parcels at the west and east edges reserve room for later village development.

| Place | What players can see |
| --- | --- |
| U Htun’s Workshop | A shaded workbench, timber, hand tools, and display models of the Rice Mill and Bean and Oil Machine |
| Ma Thida’s Tea Shop | A thatched counter, benches, kettle steam and Ma Thida’s tea routine |
| Village Market | A small covered produce stall beside the main road |
| Uncle Ben’s home | An unstaffed residence in the eastern village |

Visit the workshop, tea shop and market through the contextual markers or click their artwork. U Htun takes paid machine and livestock orders. The tea shop sells take-home tea and snacks. Uncle Ben’s Afternoon farm visit handles seeds, provisions and crop sales.

## Camera and atmosphere

Village Road and the Home Farm share camera controls. Mouse dragging, wheel or trackpad scrolling, and a two-finger touch drag pan. Trackpad or touch pinching and Ctrl+wheel zoom. A completed drag or pinch suppresses click-to-move. **Focus Character** centers the active character within the outdoor map bounds at the current scale. The one-second gate transition and independent character positions apply.

Village Road has its own Hpa-An-inspired panorama with limestone mountains, rice fields, tropical trees, bamboo and grass. Its grassy foreground blends into the terrain behind the existing buildings, and the panorama pans and zooms with the Village. The supplied buildings and scenery are separate ground-anchored sprites. The existing phase controller supplies sunrise warmth, afternoon light, amber evening lanterns and teal-blue Night tint with warm windows. Foliage, kettle steam, birds and insects animate locally and respect animation settings. Decorative sprites outside the camera view are skipped.

## Residents and wildlife

U Htun, Daw Mya, U Aung and Ma Thida have stable IDs and assigned residences. Their routes are recomputed with the existing pathfinder when the player advances the phase. Activity poses show woodworking, plant watering, sitting, carrying baskets, pouring tea and walking home. They are background residents with local routines.

Cats roam, rest and curl up at night. Hens peck around gardens, chicks follow nearby hens, and sparrows hop and sometimes fly. Butterflies circle flowers during daylight and fireflies appear near vegetation at night. Each animal stays decorative and uses no household inventory or livestock slot. The residents and wildlife retain no individual save records. Character locations, farming, workshop deliveries, production and other household progress continue to use save version 28.

## Supplied artwork

All six original references are archived in `assets/references/village/`. The village concept is layout guidance. Architecture and scenery are packed into `assets/environment/village/environment.webp`. Resident and wildlife frames use `life.webp`. The Home Farm uses `horizon.webp`. Village Road uses `road-panorama.webp`, compressed from `assets/references/village/road-panorama.png`. `manifest.js` maps individual rectangles, and `dev/tools/extract-village.py` reproduces the crops, foreground transparency and packing. The original portraits, farm assets and cream HUD stay in use.

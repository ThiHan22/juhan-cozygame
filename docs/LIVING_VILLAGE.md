# Living Myanmar village

Follow **Road to Village** from the farmyard. The expanded Village Road uses the existing Canvas projection and collision surface. The walkable map is 44 × 30 tiles, twice the area of the former 30 × 22 lane. The original gate, dirt road and renewable plant IDs carry forward. Side paths connect 12 homes and small residential gardens. Open meadow parcels at the west and east edges reserve room for later village development.

| Place | What players can see |
| --- | --- |
| U Htun’s Workshop | A shaded workbench, timber, hand tools, and display models of the Rice Mill and Bean and Oil Machine |
| Ma Thida’s Tea Shop | A thatched counter, benches, kettle steam and Ma Thida’s tea routine |
| Village Market | A small covered produce stall beside the main road |
| Uncle Ben’s home | An unstaffed residence in the eastern village |

Visit the workshop, tea shop and market through the contextual markers or click their artwork. Uncle Ben’s Afternoon farm visit handles the household’s purchases and sales. The village displays grant no equipment, produce, ownership or currency.

## Camera and atmosphere

On Village Road, mouse wheel zooms around the cursor. Mouse dragging and two-finger touch dragging pan. Pinching zooms on touch screens. A completed pan or pinch suppresses click-to-move. The **Focus Character** button centers the camera on the active character at the current scale, within the map bounds. It is available outdoors. The farm retains its wheel-to-pan controls. The same one-second gate transition and independent character positions apply.

Village Road uses green terrain. The Hpa-an-inspired limestone panorama belongs to the Home Farm. The supplied buildings and scenery are separate ground-anchored sprites. The existing phase controller supplies sunrise warmth, afternoon light, amber evening lanterns and teal-blue Night tint with warm windows. Foliage, kettle steam, birds and insects animate locally and respect animation settings. Decorative sprites outside the camera view are skipped.

## Residents and wildlife

U Htun, Daw Mya, U Aung and Ma Thida have stable IDs and assigned residences. Their routes are recomputed with the existing pathfinder when the player advances the phase. Activity poses show woodworking, plant watering, sitting, carrying baskets, pouring tea and walking home. They are background residents with local routines.

Cats roam, rest and curl up at night. Hens peck around gardens, chicks follow nearby hens, and sparrows hop and sometimes fly. Butterflies circle flowers during daylight and fireflies appear near vegetation at night. Each animal stays decorative and uses no household inventory or livestock slot. The residents and wildlife retain no individual save records. Character locations, farming, workshop deliveries, production and other household progress continue to use save version 28.

## Supplied artwork

All six original references are archived in `assets/references/village/`. The village concept is layout guidance. Architecture and scenery are packed into `assets/environment/village/environment.webp`. Resident and wildlife frames use `life.webp`. The Home Farm uses the supplied `horizon.webp` panorama. `manifest.js` maps individual rectangles, and `dev/tools/extract-village.py` reproduces the crops, foreground transparency and packing. The original portraits, farm assets and cream HUD stay in use.

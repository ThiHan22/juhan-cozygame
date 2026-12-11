# Living Myanmar village

Follow **Road to Village** from the farmyard. Village Road is one 132 × 30 tile scene. The original village uses its existing 0–44 coordinates. The monastery, school, and residential gardens occupy the west from −44 to 0. The Mohinga shop, restaurant, grocery, traditional snack stall, rice fields and pond occupy the east from 44 to 88. Both district seams are ordinary walking paths. The city road ends at a closed barrier.

| Place | What players can see |
| --- | --- |
| U Htun’s Workshop | A shaded workbench, timber, hand tools, and display models of the Rice Mill and Bean and Oil Machine |
| Ma Thida’s Tea Shop | A thatched counter, benches, kettle steam and Ma Thida’s tea routine |
| Village Market | A small covered produce stall beside the main road |
| Uncle Ben’s home | An unstaffed residence in the eastern village |

Visit the workshop, tea shop and market through the contextual markers or click their artwork. U Htun takes paid machine and livestock orders. The tea shop sells take-home tea and snacks. Uncle Ben’s Afternoon farm visit handles seeds, provisions and crop sales.

## Camera and atmosphere

Village Road and the Home Farm share camera controls. Mouse dragging, wheel or trackpad scrolling, and a one-finger touch drag pan. Trackpad or touch pinching and Ctrl+wheel zoom. A completed drag or pinch suppresses click-to-move. **Focus Character** centers the active character within the outdoor map bounds at the current scale. The Farmyard gate retains its existing transition.

Village Road has its own Hpa-An-inspired panorama with limestone mountains, rice fields, tropical trees, bamboo and grass. Its grassy foreground blends into the terrain behind the existing buildings, and the panorama pans and zooms with the Village. The supplied buildings and scenery are separate ground-anchored sprites. The existing phase controller supplies sunrise warmth, afternoon light, amber evening lanterns and teal-blue Night tint with warm windows. Foliage, kettle steam, birds and insects animate locally and respect animation settings. Decorative sprites outside the camera view are skipped. The camera retains the central district’s fit scale while framing adjoining districts. Terrain is cached in visible world-space tiles.

## Residents and wildlife

U Htun, Daw Mya, U Aung and Ma Thida have stable IDs and assigned residences. Their routes are recomputed with the existing pathfinder when the player advances the phase. Activity poses show woodworking, plant watering, sitting, carrying baskets, pouring tea and walking home. They are background residents with local routines.

Cats roam, rest and curl up at night. Hens peck around gardens, chicks follow nearby hens, and sparrows hop and sometimes fly. Butterflies circle flowers during daylight and fireflies appear near vegetation at night. Each animal stays decorative and uses no household inventory or livestock slot. The residents and wildlife retain no individual save records. Character locations, farming, workshop deliveries, production and other household progress continue to use the existing shared save format.

## Supplied artwork

All six original references are archived in `assets/references/village/`. The village concept is layout guidance. Architecture and scenery are packed into `assets/environment/village/environment.webp`. Resident and wildlife frames use `life.webp`. The Home Farm uses `horizon.webp`. Village Road uses `road-panorama.webp`, compressed from `assets/references/village/road-panorama.png`. `manifest.js` maps individual rectangles, and `dev/tools/extract-village.py` reproduces the crops, foreground transparency and packing. The original portraits, farm assets and cream HUD stay in use.

The village uses the supplied building sprites and Farming Pack paddy stages. The Environment Pack has no standalone pond or bridge sprite. The east pond and walkable deck reuse the farm’s water, bank and timber drawing primitives. The pond and new shops provide location anchors for later features.

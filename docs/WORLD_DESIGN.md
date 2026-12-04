# Chapter 1 world

## Implemented locations

| Scene | Layout | Connected exits |
| --- | --- | --- |
| House | Living room, bedroom, kitchen and restroom/laundry area on a 16 × 14 interior grid | Porch → farmyard |
| Farmyard | 46 × 38 yard with a raised teak house, three buildable fields, lotus pond and fishing deck, clothesline, seed shed, doghouse and farm gate pullout | Cottage door → house, garden gate → Village Road |
| Village Road | 44 × 30 village with twelve homes, a workshop, a tea shop, a market and a signed eastern road | Property gate → farmyard |

Scene coordinates, anchors, solid footprints, door and gate arrivals, and cart waypoints live in `src/systems/scenes.js`. The artwork and the walking surface use the same isometric axes. Shared navigation checks ground bounds, swept collision against obstacles, the other character when in the same scene, and clear access to interaction targets. Open gates provide a traversable channel between solid posts. The pond uses a conservative solid footprint.

The house, farmyard and road share Sweet Home’s clock. Night uses blue-purple light with warm cottage windows and four indoor light pools. The world tint sits below character energy, tools and other HUD elements. Only the traveling character changes scene. The active character chooses which scene is visible, and doors and gates show a one-second destination screen. An arrival tries several positions near each door or gate so a standing companion can leave room. The fullscreen camera fits the current scene and keeps markers anchored to world positions during zoom. Selecting a daily task from the road routes through the farmyard first.

## Story locations

- The pond refills the watering can and supports shore fishing. Plants, rocks and ripples mark its edge.
- The seed shed opens a stock overlay. It replenishes seeds after discovery, holds the old fishing rod and starter hammer kit, and shows the stock of repair materials carried by the household.
- Fallen branches and loose stones are collectible. The repaired fence, shed and doghouse are permanent visual changes.
- Uncle Ben trades at the farm gate pullout during Afternoon, from Day 1. The marker is available during his visit.
- The town marker marks the road’s open end. See [the Phase 3 town plan](TOWN_DESIGN.md).

## Reserved land

The Home, East and South fields have 94 viable cells. Dirt paths connect the homestead, orchard, flower beds and reserved construction areas. The farm placement grid is available through [Edit Farm](FARM_EDIT_MODE.md). See [farm layout](FARM_LAYOUT.md), [terrain](TERRAIN_SYSTEM.md), [camera](CAMERA_SYSTEM.md) and [reserved expansion](FARM_EXPANSION.md).

## Planned

Future village commerce, customer orders and expanded shed storage. See [the living village](LIVING_VILLAGE.md).

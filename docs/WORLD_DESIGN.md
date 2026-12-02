# Chapter 1 world

## Implemented locations

| Scene | Layout | Connected exits |
| --- | --- | --- |
| House | Living room, bedroom, kitchen and restroom/laundry area on a 16 × 14 interior grid | Porch → farmyard |
| Farmyard | Cottage with a 14 × 12 exterior footprint, eight numbered plots, pond, seed shed, harvest basket, doghouse and fenced front boundary | Cottage door → house, garden gate → merchant road |
| Merchant road | Dirt road with wheel tracks, a shaded cart bay, arrival and departure points, and a sign at the Chapter 2 barrier | Property gate → farmyard |

Scene coordinates, anchors, solid footprints, door and gate arrivals, and cart waypoints live in `src/systems/scenes.js`. The artwork and the walking surface use the same isometric axes. Shared navigation checks ground bounds, swept collision against obstacles, the other character when in the same scene, and clear access to interaction targets. Open gates provide a traversable channel between solid posts. The pond uses a conservative solid footprint.

The house, farmyard and road share Sweet Home’s clock. Night uses blue-purple light with warm cottage windows and four indoor light pools. The world tint sits below character energy, tools and other HUD elements. Only the traveling character changes scene. The active character chooses which scene is visible, and a short fade links transitions. An arrival tries several positions near each door or gate so a standing companion can leave room. The fullscreen camera fits the current scene and keeps markers anchored to world positions during zoom. Selecting a daily task from the road routes through the farmyard first.

## Story locations

- The pond refills the watering can and supports shore fishing. Plants, rocks and ripples mark its edge.
- The seed shed opens a stock overlay. It replenishes seeds after discovery, holds the old fishing rod and starter hammer kit, and shows the stock of repair materials carried by the household.
- Fallen branches and loose stones are collectible. The repaired fence, shed and doghouse are permanent visual changes.
- Uncle Ben and his cart travel between the town entrance and the trading bay. The marker shows hours when closed and opens the shop from 11 AM to 5 PM starting on Day 2.
- The town marker gives a Chapter 2 message. The barrier ends the playable road.

## Planned

Lucky’s adoption and routines, expanded shed storage and the Chapter 2 town.

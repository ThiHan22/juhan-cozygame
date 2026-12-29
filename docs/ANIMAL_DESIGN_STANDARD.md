# Animal Design Standard

Use this standard for new roaming animals, including future poultry and farm animals. Pearl, Ginger, Patch, Tamarind and Pip are the approved references for continuous land roaming. Lucky keeps his separate companion controller. Existing decorative wildlife and owned-coop production keep their current behavior until their own integration is approved.

## Artwork and movement

- An approved land roaming pack contains **24 walking cels**, with six each for SE, SW, NE and NW. Use the approved identity, proportions, coat or plumage, and markings. The current pet cels are 384 × 512 RGBA PNGs with a shared ground anchor at (192, 496). The names follow `<sprite>_walk_<direction>_<01–06>.png`. Match uniform scale and stable contact throughout each cycle.
- Load those walking cels once per active set. Use the same walking artwork on arrival, during a hold and in the care panel. Keep original sitting and standing art as references. Where a set has yet to be approved, keep the existing static animal until the complete set passes review.
- Advance animation from distance traveled. Start near eight frames per second at the species’ normal movement speed and preserve the current frame during stationary intervals. Use the actual direction of movement with stable facing through shallow turns. Keep the character’s body size independent of the pose and camera zoom.
- Enable continuous roaming for approved roamers. Use several connected destinations and avoid repeating recent destinations and headings. Reuse scene navigation, enforce territory bounds, and check terrain, buildings, water and spacing from other animals. When a segment is blocked, hold the frame and retry another safe route. Use the existing accessibility motion preference.
- Keep swimming approvals separate. A future swimmer needs a tested water route, approved swimming art and a documented waterline anchor. Use land navigation for the land portion of a route.

## Interactions and persistence

- Keep moving animals selectable and route the player to the chosen animal. Hold the selected animal during the approach and care interaction while other animals continue roaming.
- Pet, Feed and Play freeze the current walking cel, facing, position, scale and ground anchor. Close the interaction and resume from that point. Keep movement transient and preserve each animal’s stable save ID.
- Use the existing care transaction for friendship and food consumption. Validate stock before feeding and apply each daily reward and ingredient deduction once. Save progression with existing game saves. Keep owned flock production and Lucky’s care independent from village pet roaming.

## World Studio and verification

Use **Continuous roaming**, **Walking speed**, **Roaming radius**, **Destinations**, **Territory**, and the route and ground-anchor overlays. Destinations are two to sixteen distinct logical map coordinates or blank for automatic selection. An authored territory includes the home position and intersects the roaming radius.

| Approved animal | Stable ID | Speed (tiles/s) | Radius (tiles) | Base width (px) |
| --- | --- | ---: | ---: | ---: |
| Pearl | `veranda-cat` | 1.12 | 3.7 | 23 |
| Ginger | `orchard-cat` | 1.16 | 3.5 | 24 |
| Patch | `garden-cat` | 1.08 | 3.4 | 24 |
| Tamarind | `lane-dog` | 1.18 | 4.0 | 33 |
| Pip | `veranda-dog` | 1.15 | 3.5 | 32 |

Before integrating a new animal, review all frames and observe it in Play Draft for at least 60 seconds. Check four directions, varied routes, obstacles and spacing, stable appearance during interaction or blockage, resumption, and save/reload. Run regression tests before preparing a manual publication.

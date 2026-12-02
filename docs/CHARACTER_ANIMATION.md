# Character animation

`CharacterVisual.resolve` selects the pose, direction, expression, outfit ID, anchor and frame from the character’s existing state. `PeopleArt.draw` paints the head, clothes, limbs and small held props. Procedural motion uses the walk stride or action clock. Reduce Motion keeps the anchors and holds the movement. The main scene still owns the stop, route, collision and facility position rules.

The source standing cutouts use bottom-center pixel anchor `(256, 448)`. The 256-pixel head layers use chin anchor `(128, 224)`. Playable rigs use the projected foot origin `(0, 0)`. The same root holds the selection ring in each facing. A chair or daybed supplies its own seat height and draw order. The reclining character is drawn directly on the bed surface. Large props stay in the environment. Automatic cooking routes to the working side of the burners before drawing the stirring pose.

The four normal movement facings use the original front and rear art, with left/right reflections around the foot anchor. The development preview also has drawn side silhouettes and canonical front and back views. Full illustrated side and rear three-quarter turnarounds are still needed.

| Activity group | Available in this build |
| --- | --- |
| Movement | Standing, walking with an eight-step procedural cycle, sitting, recovery, napping and overnight sleep |
| Housekeeping | Broom, mop, picking up or organizing, wiping, carrying, dish scrub, handwash, folding and hanging gestures |
| Outdoors | Weeding, gathering, hoeing, planting, watering, harvesting, repair, cast, wait and reel |
| Kitchen | Ingredient runs, close-up preparation, cooking or stirring and seated eating |
| Couple | Two seated eating poses, talking preview, and linked or embracing poses used by the opening presentation |

The source activity sheet often combines actors with bowls, beds and other facilities. Those panels are visual references. In-game poses keep their props and clothing as separate layers. The preview shows which poses have procedural frames and lists the remaining illustrated assets.

## Artwork still needed

Provide transparent, character-only keyframes at the same anchor for each body direction. Walking needs contact, passing and lift frames. Chair and bed interactions need approach, settle, hold and exit frames. Chores and fishing need tool grip and motion keyframes with their corresponding hand and prop registration. Shared talking, sitting together and relaxing need matched pairs. Holding hands and hugging can replace the current opening poses when matching paired art is available. Keep palettes configurable and provide garment masks if replacing the shared clothing rig with flat raster sequences.

Open `/dev/characters.html` on the local static server to preview all poses, the original standing cutouts, 12 portraits, the four cardinal views, the four in-game views and the outfit palettes. The normal game has no link to this page and Vercel excludes the developer folder.

## Supporting characters

Uncle Ben uses front, back and side procedural canvas poses, including waving, talking, walking, trading and pushing the cart. Lucky uses an independent ground anchor with walking, running, idle, sitting, eating, drinking, playing, sleeping, barking, greeting and petting poses. See [Uncle Ben](MERCHANT_CHARACTER.md) and [Lucky](LUCKY_CHARACTER.md) for the remaining illustrated frames.

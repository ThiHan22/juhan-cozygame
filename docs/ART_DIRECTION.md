# Sweet Home art direction

The master reference is the [Myanmar house exterior](../assets/references/myanmar/01-house-exterior.jpg). The other eight sheets in [the Myanmar reference collection](../assets/references/myanmar/) guide vegetation, world layout, room interiors, architecture, furniture, props and materials. The original character references still define Juju and Thihan’s faces, hairstyles, proportions and longyi.

## Outdoor construction

The exterior combines raised teak framing, masonry footings, woven bamboo infill, shutters, zinc roof sheets and a lower veranda awning. Build the main house and neighboring houses from the same projected surfaces. Vary roof colors, dimensions and finishes. Keep the front stair and nearby portal on gameplay coordinates. Draw fences in short bamboo runs so characters pass in front of or behind the appropriate section. The earth paths, wheel ruts, jars, bicycle and waterfront deck all use separate world positions.

The landscape uses a single transparent atlas for banana, coconut palm, mango, bamboo, padauk, hibiscus, shrubs and wildflowers. Rounded leaf meshes, olive and sage foliage and warm brown bark follow the [stylized vegetation reference](../assets/references/myanmar/10-stylized-vegetation.jpg). Use the same warm upper-left light direction across handmade objects, shadows and planting. The pond uses blue-green water, lotus, stones and short moving reflections. Keep the paths, beds and central yard free of large obstructing canopies.

## Rooms and props

The living room uses a slatted bench, woven mat, tea tray, tiffin and jasmine. The bedroom pairs a raised teak bed with a tied-back mosquito net, woven sleeping surface and checked fabric. The kitchen has warm wooden storage, an aluminum pot, a masonry hearth face and floral-rimmed reusable plates. The bathroom and laundry area use concrete, bamboo privacy screens, a washstand, blue bucket and pink scoop. The whole-house view and individual room framing use the same playable floor plan.

Reusable Canvas tiles provide teak grain, bamboo weave, straw mat, fabric and concrete. Individual furniture, tasks, shutters, crop sprites and props draw independently with their existing depth and interaction anchors. Keep stains, scrub marks, cooking state and clutter readable against the richer surfaces.

## Performance and production

Bake terrain, shadows and roofs to bounded canvases along the existing renderer path. Cache repeated material tiles and their fill patterns. Repeat vegetation from the local atlas and move it only with a small, optional wind skew. The UI uses the cream, teak and foliage palette over the existing full-viewport controls. The original PNG references and older house render are art references. The running game loads the local foliage atlas and procedural assets.

The running game uses [the stylized foliage atlas](../assets/environment/stylized-tropical-atlas.png), baked from original procedural meshes with the existing orthographic projection. Run `node dev/tools/bake-vegetation.cjs` to regenerate its eight transparent cells. The world applies the same time-of-day tint to the plants, ground and buildings. Existing scene positions, trunk collision footprints, resources and crop interactions stay in the map configuration. The photographic atlas is retained for comparison. The stylized reference arrived as an image. The requested GLB source files are pending.

Window lighting is baked from the completed house render, restricted to the glass, and clipped away from both zinc roof slopes, the gable and the veranda awning. Draw the resulting light mask with the same depth and projection as its building. This keeps the windows behind shutters and eaves as the camera scales or pans.
